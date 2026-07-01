import * as Babel from '@babel/standalone';

/**
 * Instruments user code by adding tracer hooks using Babel.
 * Supported hooks:
 * - tracer.step(line)
 * - tracer.writeVar(name, value, line)
 * - tracer.readIndex(name, obj, idx, line)
 * - tracer.writeIndex(name, obj, idx, val, line)
 * - tracer.readProperty(obj, prop, line)
 * - tracer.writeProperty(obj, prop, val, line)
 * - tracer.compare(a, b, op, line)
 * - tracer.enterFunction(name, args, line)
 * - tracer.exitFunction(line)
 */
export function instrumentCode(code: string): string {
  const tracePlugin = (babel: any) => {
    const { types: t } = babel;

    // Helper to get line number from node
    const getLine = (path: any) => {
      return path.node.loc ? path.node.loc.start.line : 0;
    };

    return {
      visitor: {
        // Instrument function declarations for call stack tracking
        Function(path: any) {
          // Avoid instrumenting helper functions or internal trace functions
          if (path.node.id && path.node.id.name.startsWith('_tracer')) {
            return;
          }

          const funcName = path.node.id ? path.node.id.name : 'anonymous';
          const line = getLine(path);

          // Get function arguments
          const argNames: string[] = [];
          path.node.params.forEach((param: any) => {
            if (t.isIdentifier(param)) {
              argNames.push(param.name);
            }
          });

          // Build args object to pass to enterFunction
          const argsProps = argNames.map(name =>
            t.objectProperty(t.identifier(name), t.identifier(name))
          );
          const argsObj = t.objectExpression(argsProps);

          const enterCall = t.expressionStatement(
            t.callExpression(
              t.memberExpression(t.identifier('tracer'), t.identifier('enterFunction')),
              [t.stringLiteral(funcName), argsObj, t.numericLiteral(line)]
            )
          );

          // Wrap body in try-finally to ensure we pop the call stack
          const body = path.get('body');
          if (t.isBlockStatement(body.node)) {
            const exitCall = t.expressionStatement(
              t.callExpression(
                t.memberExpression(t.identifier('tracer'), t.identifier('exitFunction')),
                [t.numericLiteral(line)]
              )
            );

            const tryStatement = t.tryStatement(
              body.node,
              null,
              t.blockStatement([exitCall])
            );

            body.replaceWith(t.blockStatement([enterCall, tryStatement]));
          }
        },

        // Instrument statements to track line progression
        Statement(path: any) {
          // Ignore if it's already a tracer call or a block, empty, or function declaration itself
          if (
            path.isBlockStatement() ||
            path.isEmptyStatement() ||
            path.isFunctionDeclaration() ||
            path.isTryStatement() ||
            path.isCatchClause() ||
            path.isVariableDeclaration() && path.parentPath.isForStatement()
          ) {
            return;
          }

          // Check if parent is a block or program to avoid syntax issues
          if (!path.parentPath.isBlockStatement() && !path.parentPath.isProgram()) {
            return;
          }

          const line = getLine(path);
          if (line === 0) return;

          // Check if statement contains a tracer call to avoid infinite recursion
          let isTracerCall = false;
          path.traverse({
            Identifier(idPath: any) {
              if (idPath.node.name === 'tracer') {
                isTracerCall = true;
              }
            }
          });

          if (isTracerCall) return;

          const stepCall = t.expressionStatement(
            t.callExpression(
              t.memberExpression(t.identifier('tracer'), t.identifier('step')),
              [t.numericLiteral(line)]
            )
          );

          path.insertBefore(stepCall);
        },

        // Guard loops to prevent infinite freezes
        Loop(path: any) {
          const line = getLine(path);
          const loopGuard = t.expressionStatement(
            t.callExpression(
              t.memberExpression(t.identifier('tracer'), t.identifier('guard')),
              [t.numericLiteral(line)]
            )
          );

          const body = path.get('body');
          if (t.isBlockStatement(body.node)) {
            body.node.body.unshift(loopGuard);
          } else {
            // Convert single statement loop body to block
            body.replaceWith(t.blockStatement([loopGuard, body.node]));
          }
        },

        // Instrument comparisons (BinaryExpression)
        BinaryExpression(path: any) {
          const op = path.node.operator;
          // Only instrument comparison operators
          const comparisonOps = ['==', '===', '!=', '!==', '<', '<=', '>', '>='];
          if (!comparisonOps.includes(op)) return;

          // Skip if parent is already a tracer call
          if (path.parentPath.isCallExpression() && 
              t.isMemberExpression(path.parentPath.node.callee) && 
              t.isIdentifier(path.parentPath.node.callee.object) && 
              path.parentPath.node.callee.object.name === 'tracer') {
            return;
          }

          const line = getLine(path);
          
          path.replaceWith(
            t.callExpression(
              t.memberExpression(t.identifier('tracer'), t.identifier('compare')),
              [
                path.node.left,
                path.node.right,
                t.stringLiteral(op),
                t.numericLiteral(line)
              ]
            )
          );
        },

        // Instrument variable write operations (Declarations and Assignments)
        VariableDeclarator(path: any) {
          const id = path.node.id;
          const init = path.node.init;
          if (!init) return;

          // Skip loop iterator initializations
          if (path.parentPath.parentPath?.isForStatement()) return;

          // Skip if it's an array initializer or object (we trace values inside them later)
          if (t.isArrayExpression(init) || t.isObjectExpression(init)) {
            return;
          }

          if (t.isIdentifier(id)) {
            const line = getLine(path);
            path.node.init = t.callExpression(
              t.memberExpression(t.identifier('tracer'), t.identifier('writeVar')),
              [
                t.stringLiteral(id.name),
                init,
                t.numericLiteral(line)
              ]
            );
          }
        },

        AssignmentExpression(path: any) {
          const left = path.node.left;
          const right = path.node.right;
          const line = getLine(path);

          // Handle array writes (e.g. arr[i] = val)
          if (t.isMemberExpression(left)) {
            const obj = left.object;
            const prop = left.property;

            if (left.computed) {
              // Computed index (e.g., arr[idx] = val)
              const objName = t.isIdentifier(obj) ? obj.name : 'temp';
              path.replaceWith(
                t.callExpression(
                  t.memberExpression(t.identifier('tracer'), t.identifier('writeIndex')),
                  [
                    t.stringLiteral(objName),
                    obj,
                    prop,
                    right,
                    t.numericLiteral(line)
                  ]
                )
              );
            } else if (t.isIdentifier(prop) && ['val', 'next', 'left', 'right', 'value'].includes(prop.name)) {
              // Node property write (e.g., node.next = val)
              path.replaceWith(
                t.callExpression(
                  t.memberExpression(t.identifier('tracer'), t.identifier('writeProperty')),
                  [
                    obj,
                    t.stringLiteral(prop.name),
                    right,
                    t.numericLiteral(line)
                  ]
                )
              );
            }
          } else if (t.isIdentifier(left)) {
            // Variable update (e.g., x = val or x += val)
            const operator = path.node.operator;
            let valExpression = right;

            if (operator !== '=') {
              // Convert +=, -=, etc. to x + val
              const baseOp = operator.slice(0, -1);
              valExpression = t.binaryExpression(baseOp as any, left, right);
            }

            path.replaceWith(
              t.callExpression(
                t.memberExpression(t.identifier('tracer'), t.identifier('writeVar')),
                [
                  t.stringLiteral(left.name),
                  valExpression,
                  t.numericLiteral(line)
                ]
              )
            );
          }
        },

        UpdateExpression(path: any) {
          const argument = path.node.argument;
          const operator = path.node.operator;
          const line = getLine(path);

          if (t.isIdentifier(argument)) {
            // Rewrite i++ or ++i to i = i + 1 or i = i - 1
            const opSymbol = operator === '++' ? '+' : '-';
            const valExpr = t.binaryExpression(
              opSymbol as any,
              argument,
              t.numericLiteral(1)
            );

            path.replaceWith(
              t.callExpression(
                t.memberExpression(t.identifier('tracer'), t.identifier('writeVar')),
                [
                  t.stringLiteral(argument.name),
                  valExpr,
                  t.numericLiteral(line)
                ]
              )
            );
          }
        },

        // Instrument MemberExpression reads (e.g., arr[i] or node.next)
        MemberExpression(path: any) {
          // Avoid transforming it if it is the left side of an assignment (handled above)
          if (path.parentPath.isAssignmentExpression() && path.parentPath.node.left === path.node) {
            return;
          }

          // Skip if parent is already a tracer call
          if (path.parentPath.isCallExpression() && 
              t.isMemberExpression(path.parentPath.node.callee) && 
              t.isIdentifier(path.parentPath.node.callee.object) && 
              path.parentPath.node.callee.object.name === 'tracer') {
            return;
          }

          const obj = path.node.object;
          const prop = path.node.property;
          const line = getLine(path);

          if (path.node.computed) {
            // Computed index (e.g. arr[i])
            const objName = t.isIdentifier(obj) ? obj.name : 'temp';
            path.replaceWith(
              t.callExpression(
                t.memberExpression(t.identifier('tracer'), t.identifier('readIndex')),
                [
                  t.stringLiteral(objName),
                  obj,
                  prop,
                  t.numericLiteral(line)
                ]
              )
            );
          } else if (t.isIdentifier(prop) && ['val', 'next', 'left', 'right', 'value'].includes(prop.name)) {
            // Linked list / tree property read (e.g. node.next)
            path.replaceWith(
              t.callExpression(
                t.memberExpression(t.identifier('tracer'), t.identifier('readProperty')),
                [
                  obj,
                  t.stringLiteral(prop.name),
                  t.numericLiteral(line)
                ]
              )
            );
          }
        }
      }
    };
  };

  try {
    const result = Babel.transform(code, {
      plugins: [tracePlugin],
      presets: []
    });
    return result.code || code;
  } catch (error) {
    console.error('AST Instrumentation Error:', error);
    throw error;
  }
}
