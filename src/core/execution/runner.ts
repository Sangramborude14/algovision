import type { ExecutionStep, TraceEvent, CallStackFrame } from './types';

class Tracer {
  public steps: ExecutionStep[] = [];
  public callStack: CallStackFrame[] = [];
  public variables: Record<string, any> = {};
  private loopCounter = 0;
  private maxSteps = 2000; // safety ceiling

  constructor() {}

  // Safe deep clone helper
  private clone(val: any): any {
    if (val === null || val === undefined) return val;
    if (typeof val !== 'object') return val;
    
    // Handle Node structures (Linked Lists, Trees) without circular reference blowups
    if (val._id) {
      return {
        _id: val._id,
        val: val.val,
        next: val.next ? { _id: val.next._id, val: val.next.val } : null,
        left: val.left ? { _id: val.left._id, val: val.left.val } : null,
        right: val.right ? { _id: val.right._id, val: val.right.val } : null,
      };
    }

    try {
      return JSON.parse(JSON.stringify(val));
    } catch (e) {
      return String(val);
    }
  }

  private addStep(line: number, event: TraceEvent | null, explanation: string, customHighlights?: any) {
    const highlights = {
      indices: {} as Record<string, number[]>,
      pointers: {} as Record<string, number>,
      nodes: [] as string[],
      edges: [] as string[],
      matrixCells: [] as { row: number; col: number; state: 'read' | 'write' | 'active' }[],
      ...customHighlights
    };

    // Auto extract pointers (number variables representing array indices)
    Object.entries(this.variables).forEach(([name, val]) => {
      if (typeof val === 'number' && ['i', 'j', 'k', 'left', 'right', 'mid', 'low', 'high', 'start', 'end'].includes(name)) {
        highlights.pointers[name] = val;
      }
    });

    this.steps.push({
      index: this.steps.length,
      line,
      event,
      variables: this.clone(this.variables),
      callStack: this.clone(this.callStack),
      explanation,
      highlights
    });
  }

  // Infinite loop protection
  guard(line: number) {
    this.loopCounter++;
    if (this.loopCounter > this.maxSteps) {
      throw new Error(`Execution stopped: Safe step limit of ${this.maxSteps} exceeded. Potential infinite loop on line ${line}.`);
    }
  }

  step(line: number) {
    this.addStep(line, null, `Executing line ${line}`);
  }

  writeVar(name: string, value: any, line: number) {
    this.variables[name] = value;
    const strVal = typeof value === 'object' ? JSON.stringify(value) : String(value);
    
    this.addStep(
      line,
      { type: 'WRITE_INDEX', line, explanation: `Assigned ${strVal} to variable ${name}`, details: { name, value } },
      `Assigned ${strVal} to variable ${name}`
    );
    return value;
  }

  readIndex(name: string, obj: any, idx: any, line: number) {
    const value = obj[idx];
    this.variables[name] = obj; // Sync outer array tracking
    
    const highlights = {
      indices: { [name]: [Number(idx)] }
    };

    this.addStep(
      line,
      { type: 'READ_INDEX', line, explanation: `Read ${name}[${idx}] which is ${value}`, details: { name, idx, value } },
      `Read index ${idx} of array ${name} (${value})`,
      highlights
    );
    return value;
  }

  writeIndex(name: string, obj: any, idx: any, val: any, line: number) {
    obj[idx] = val;
    this.variables[name] = obj; // Sync array state
    
    const highlights = {
      indices: { [name]: [Number(idx)] }
    };

    this.addStep(
      line,
      { type: 'WRITE_INDEX', line, explanation: `Wrote ${val} to ${name}[${idx}]`, details: { name, idx, value: val } },
      `Updated ${name}[${idx}] to ${val}`,
      highlights
    );
    return val;
  }

  readProperty(obj: any, prop: string, line: number) {
    if (obj && !obj._id) {
      obj._id = Math.random().toString(36).substr(2, 9);
    }
    const value = obj ? obj[prop] : undefined;
    const nodeName = obj ? (obj.val !== undefined ? `Node(${obj.val})` : 'Node') : 'null';
    
    const highlights = {
      nodes: obj && obj._id ? [obj._id] : []
    };

    this.addStep(
      line,
      { type: 'READ_INDEX', line, explanation: `Read property '${prop}' of ${nodeName}`, details: { obj, prop, value } },
      `Read property '${prop}' of ${nodeName}`,
      highlights
    );
    return value;
  }

  writeProperty(obj: any, prop: string, val: any, line: number) {
    if (obj && !obj._id) {
      obj._id = Math.random().toString(36).substr(2, 9);
    }
    if (val && !val._id && typeof val === 'object') {
      val._id = Math.random().toString(36).substr(2, 9);
    }
    
    if (obj) {
      obj[prop] = val;
    }

    const nodeName = obj ? (obj.val !== undefined ? `Node(${obj.val})` : 'Node') : 'null';
    const valName = val ? (val.val !== undefined ? `Node(${val.val})` : String(val)) : 'null';

    const highlights: any = {
      nodes: obj && obj._id ? [obj._id] : []
    };

    if (val && val._id && obj && obj._id) {
      highlights.nodes.push(val._id);
      highlights.edges = [`${obj._id}-${val._id}`];
    }

    this.addStep(
      line,
      { type: 'WRITE_INDEX', line, explanation: `Set ${nodeName}.${prop} to ${valName}`, details: { obj, prop, val } },
      `Set ${nodeName}.${prop} to ${valName}`,
      highlights
    );
    return val;
  }

  compare(a: any, b: any, op: string, line: number) {
    let result = false;
    switch (op) {
      case '==': result = a == b; break;
      case '===': result = a === b; break;
      case '!=': result = a != b; break;
      case '!==': result = a !== b; break;
      case '<': result = a < b; break;
      case '<=': result = a <= b; break;
      case '>': result = a > b; break;
      case '>=': result = a >= b; break;
    }

    this.addStep(
      line,
      { type: 'COMPARE', line, explanation: `Compared ${a} ${op} ${b} (Result: ${result})`, details: { a, b, op, result } },
      `Comparison: ${a} ${op} ${b} is ${result}`
    );
    return result;
  }

  enterFunction(name: string, args: Record<string, any>, line: number) {
    this.callStack.push({ name, args, line });
    // Localize parameters
    Object.entries(args).forEach(([k, v]) => {
      this.variables[k] = v;
    });

    this.addStep(
      line,
      { type: 'CALL', line, explanation: `Entered function ${name} with arguments ${JSON.stringify(args)}`, details: { name, args } },
      `Function Call: ${name}(${Object.values(args).join(', ')})`
    );
  }

  exitFunction(line: number) {
    const frame = this.callStack.pop();
    const funcName = frame ? frame.name : 'unknown';
    
    this.addStep(
      line,
      { type: 'RETURN', line, explanation: `Exited function ${funcName}`, details: { name: funcName } },
      `Function Return from ${funcName}`
    );
  }

  // Visual helper methods available to code
  colorNode(nodeId: string, color: string, line: number) {
    this.addStep(
      line,
      { type: 'COLOR_NODE', line, explanation: `Highlighted node ${nodeId}`, details: { nodeId, color } },
      `Highlighting node ${nodeId}`,
      { nodes: [nodeId] }
    );
  }

  visit(nodeId: string, line: number) {
    this.addStep(
      line,
      { type: 'VISIT', line, explanation: `Visited node ${nodeId}`, details: { nodeId } },
      `Visiting node ${nodeId}`,
      { nodes: [nodeId] }
    );
  }

  memoize(key: string, val: any, line: number) {
    this.addStep(
      line,
      { type: 'MEMOIZE', line, explanation: `Memoized key ${key} with value ${val}`, details: { key, val } },
      `DP Cache: Saved state [${key}] = ${val}`
    );
  }
}

export interface RunnerResult {
  steps: ExecutionStep[];
  returnValue: any;
  error: string | null;
}

export function executeCode(instrumentedCode: string, args: any[] = []): RunnerResult {
  const tracer = new Tracer();

  // Expose node constructors inside execution sandbox
  const ListNode = function(this: any, val: any, next: any = null) {
    this.val = val;
    this.next = next;
    this._id = Math.random().toString(36).substr(2, 9);
  };

  const TreeNode = function(this: any, val: any, left: any = null, right: any = null) {
    this.val = val;
    this.left = left;
    this.right = right;
    this._id = Math.random().toString(36).substr(2, 9);
  };

  try {
    // Compile instrumented code into a function block
    // Syntax is (tracer, ListNode, TreeNode, args...)
    const executionFn = new Function('tracer', 'ListNode', 'TreeNode', ...args.map((_, i) => `arg${i}`), `
      try {
        ${instrumentedCode}
      } catch (err) {
        throw err;
      }
    `);

    const resultVal = executionFn(tracer, ListNode, TreeNode, ...args);

    return {
      steps: tracer.steps,
      returnValue: resultVal,
      error: null
    };
  } catch (err: any) {
    console.error('Sandboxed Execution Error:', err);
    return {
      steps: tracer.steps,
      returnValue: undefined,
      error: err.message || String(err)
    };
  }
}
