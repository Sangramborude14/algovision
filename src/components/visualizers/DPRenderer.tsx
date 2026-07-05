import React from 'react';
import type { ExecutionStep } from '../../core/execution/types';

interface DPRendererProps {
  step: ExecutionStep | null;
}

export const DPRenderer: React.FC<DPRendererProps> = ({ step }) => {
  if (!step) {
    return (
      <div style={{ height: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', color: 'var(--text-muted)' }}>
        No execution data. Press Run to begin.
      </div>
    );
  }

  // Find DP state variables
  let dpTable: any[] | any[][] | null = null;
  let dpVarName = '';

  Object.entries(step.variables).forEach(([name, val]) => {
    if (name.toLowerCase() === 'dp' && Array.isArray(val)) {
      dpTable = val;
      dpVarName = name;
    }
  });

  if (!dpTable) {
    return (
      <div style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', color: 'var(--text-muted)', gap: '10px' }}>
        <span>No Dynamic Programming state (dp array/matrix) detected.</span>
        <span style={{ fontSize: '12px' }}>Try running Climbing Stairs!</span>
      </div>
    );
  }

  const is2D = Array.isArray(dpTable[0]);
  const table2D = dpTable as any[][];
  const table1D = dpTable as any[];
  
  // Extract active memoization coordinates from trace event
  let memoizedRow = -1;
  let memoizedCol = -1;

  if (step.event?.type === 'MEMOIZE') {
    const key = step.event.details.key;
    if (key.includes(',')) {
      const [r, c] = key.split(',').map(Number);
      memoizedRow = r;
      memoizedCol = c;
    } else {
      memoizedRow = Number(key);
    }
  }

  return (
    <div style={{ height: '100%', padding: '24px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '20px', justifyContent: 'center', background: '#0e0f17' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h4 style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: 600 }}>
          DP Table: <span style={{ color: 'var(--accent-cyan)' }}>{dpVarName}</span>
        </h4>
        {step.event?.type === 'MEMOIZE' && (
          <span style={{ fontSize: '12px', color: 'var(--accent-green)', fontWeight: 600 }} className="flash-success">
            Memoized key: {step.event.details.key} = {step.event.details.val}
          </span>
        )}
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', width: '100%' }}>
        <div style={{ overflowX: 'auto', maxWidth: '100%' }}>
          {is2D ? (
            // Render 2D DP Table
            <table style={{ borderCollapse: 'collapse', border: '1px solid var(--glass-border)', color: 'var(--text-primary)' }}>
              <thead>
                <tr>
                  <th style={{ border: '1px solid var(--glass-border)', padding: '8px 12px', background: 'var(--bg-secondary)', fontSize: '12px', color: 'var(--text-muted)' }}>r \ c</th>
                  {table2D[0].map((_, colIdx) => (
                    <th key={colIdx} style={{ border: '1px solid var(--glass-border)', padding: '8px 12px', background: 'var(--bg-secondary)', fontSize: '12px', color: 'var(--text-muted)' }}>{colIdx}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table2D.map((row, rowIdx) => (
                  <tr key={rowIdx}>
                    <td style={{ border: '1px solid var(--glass-border)', padding: '8px 12px', background: 'var(--bg-secondary)', fontSize: '12px', color: 'var(--text-muted)', fontWeight: 'bold', textAlign: 'center' }}>{rowIdx}</td>
                    {row.map((cell, colIdx) => {
                      const isMemoized = rowIdx === memoizedRow && colIdx === memoizedCol;
                      const hasVal = cell !== null && cell !== undefined && cell !== 0;

                      return (
                        <td
                          key={colIdx}
                          style={{
                            border: '1px solid var(--glass-border)',
                            width: '56px',
                            height: '48px',
                            textAlign: 'center',
                            fontWeight: 'bold',
                            fontSize: '14px',
                            background: isMemoized
                              ? 'rgba(16, 185, 129, 0.2)'
                              : hasVal
                              ? 'rgba(255, 255, 255, 0.02)'
                              : 'transparent',
                            color: isMemoized
                              ? 'var(--accent-green)'
                              : hasVal
                              ? 'var(--text-primary)'
                              : 'var(--text-muted)',
                            borderBottom: isMemoized ? '2px solid var(--accent-green)' : undefined,
                            transition: 'all 0.3s ease'
                          }}
                        >
                          {cell !== null && cell !== undefined ? cell : '-'}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            // Render 1D DP Table
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', border: '1px solid var(--glass-border)', borderRadius: '8px', overflow: 'hidden' }}>
                {table1D.map((cell: any, idx: number) => {
                  const isMemoized = idx === memoizedRow;
                  const hasVal = cell !== null && cell !== undefined && cell !== 0;

                  return (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        width: '56px',
                        height: '60px',
                        borderRight: idx < table1D.length - 1 ? '1px solid var(--glass-border)' : 'none',
                        background: isMemoized
                          ? 'rgba(16, 185, 129, 0.2)'
                          : hasVal
                          ? 'rgba(255, 255, 255, 0.02)'
                          : 'transparent',
                        transition: 'all 0.3s ease'
                      }}
                    >
                      {/* Index header */}
                      <span style={{ fontSize: '10px', color: 'var(--text-muted)', padding: '2px 4px', textAlign: 'center', borderBottom: '1px solid var(--glass-border)', background: 'var(--bg-secondary)' }}>
                        {idx}
                      </span>
                      {/* Value cell */}
                      <span
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexGrow: 1,
                          fontWeight: 'bold',
                          fontSize: '14px',
                          color: isMemoized
                            ? 'var(--accent-green)'
                            : hasVal
                            ? 'var(--text-primary)'
                            : 'var(--text-muted)'
                        }}
                      >
                        {cell !== null && cell !== undefined ? cell : '-'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
export default DPRenderer;
