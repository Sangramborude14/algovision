import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { ExecutionStep } from '../../core/execution/types';

interface ArrayRendererProps {
  step: ExecutionStep | null;
}

export const ArrayRenderer: React.FC<ArrayRendererProps> = ({ step }) => {
  if (!step) {
    return (
      <div style={{ height: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', color: 'var(--text-muted)' }}>
        No execution data. Press Run to begin.
      </div>
    );
  }

  // Find array variables in step state
  const arrayVars = Object.entries(step.variables).filter(
    ([_, val]) => Array.isArray(val) && val.every(item => typeof item === 'number' || typeof item === 'string')
  );

  const pointers = step.highlights?.pointers || {};
  const highlightedIndices = step.highlights?.indices || {};

  if (arrayVars.length === 0) {
    return (
      <div style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', color: 'var(--text-muted)', gap: '10px' }}>
        <span>No arrays detected in current local variables.</span>
        <span style={{ fontSize: '12px' }}>Try running Binary Search or Two Sum!</span>
      </div>
    );
  }

  return (
    <div style={{ height: '100%', padding: '24px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '40px', justifyContent: 'center' }}>
      {arrayVars.map(([arrName, arrVal]) => {
        const activeReads = highlightedIndices[arrName] || [];
        const isWriting = step.event?.type === 'WRITE_INDEX' && step.event?.details?.name === arrName;
        const writeIdx = isWriting ? step.event?.details?.idx : -1;

        // Calculate sliding window bounds if variables exist
        const windowStart = step.variables['start'] ?? step.variables['left'] ?? -1;
        const windowEnd = step.variables['end'] ?? step.variables['right'] ?? -1;
        const hasSlidingWindow = typeof windowStart === 'number' && typeof windowEnd === 'number' && windowStart >= 0 && windowEnd >= windowStart && windowEnd < arrVal.length && (step.explanation.toLowerCase().includes('window') || step.explanation.toLowerCase().includes('substring'));

        return (
          <div key={arrName} style={{ display: 'flex', flexDirection: 'column', gap: '16px', position: 'relative' }}>
            <h3 style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: 600 }}>
              Array: <span style={{ color: 'var(--accent-cyan)' }}>{arrName}</span> (length: {arrVal.length})
            </h3>

            {/* Array Box Layout */}
            <div style={{ display: 'flex', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', padding: '20px 10px', position: 'relative' }}>
              
              {/* Sliding Window Highlight Frame */}
              {hasSlidingWindow && (
                <div
                  style={{
                    position: 'absolute',
                    top: '8px',
                    bottom: '8px',
                    // Rough calculation based on gap and item widths
                    left: `${windowStart * (64 + 12) + 6}px`, 
                    width: `${(windowEnd - windowStart + 1) * (64 + 12) - 12}px`,
                    background: 'rgba(0, 242, 254, 0.08)',
                    border: '2px dashed var(--accent-cyan)',
                    borderRadius: '8px',
                    pointerEvents: 'none',
                    zIndex: 0,
                    transition: 'all 0.3s ease'
                  }}
                />
              )}

              <AnimatePresence mode="popLayout">
                {arrVal.map((val: any, idx: number) => {
                  const isRead = activeReads.includes(idx);
                  const isWrite = writeIdx === idx;

                  // Find pointer names pointing to this index
                  const pointingPointers = Object.entries(pointers)
                    .filter(([_, ptrIdx]) => ptrIdx === idx)
                    .map(([name, _]) => name);

                  let bgClass = 'var(--bg-secondary)';
                  let borderStyle = '1px solid var(--glass-border)';
                  let glowColor = 'transparent';

                  if (isRead) {
                    bgClass = 'rgba(168, 85, 247, 0.15)'; // purple
                    borderStyle = '2px solid var(--accent-purple)';
                    glowColor = 'var(--accent-purple-glow)';
                  } else if (isWrite) {
                    bgClass = 'rgba(0, 242, 254, 0.15)'; // cyan
                    borderStyle = '2px solid var(--accent-cyan)';
                    glowColor = 'var(--accent-cyan-glow)';
                  } else if (hasSlidingWindow && idx >= windowStart && idx <= windowEnd) {
                    borderStyle = '1px dashed var(--accent-cyan)';
                  }

                  return (
                    <motion.div
                      layout
                      key={`${idx}-${val}`}
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.8, opacity: 0 }}
                      style={{
                        position: 'relative',
                        width: '64px',
                        height: '64px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'center',
                        alignItems: 'center',
                        borderRadius: '8px',
                        background: bgClass,
                        border: borderStyle,
                        boxShadow: `0 0 15px ${glowColor}`,
                        zIndex: 1,
                        transition: 'background-color 0.2s, border 0.2s'
                      }}
                    >
                      {/* Value display */}
                      <span style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)' }}>
                        {val}
                      </span>
                      {/* Index display */}
                      <span style={{ position: 'absolute', bottom: '4px', fontSize: '10px', color: 'var(--text-muted)' }}>
                        i: {idx}
                      </span>

                      {/* Pointer Labels Below Element */}
                      {pointingPointers.length > 0 && (
                        <div
                          style={{
                            position: 'absolute',
                            top: '72px',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: '4px',
                            zIndex: 10,
                            width: '100px'
                          }}
                        >
                          {/* Arrow pointing up */}
                          <div style={{ width: 0, height: 0, borderLeft: '6px solid transparent', borderRight: '6px solid transparent', borderBottom: '6px solid var(--accent-cyan)' }} />
                          {pointingPointers.map(ptrName => (
                            <span
                              key={ptrName}
                              style={{
                                fontSize: '11px',
                                background: 'var(--accent-cyan)',
                                color: '#000000',
                                padding: '2px 6px',
                                borderRadius: '4px',
                                fontWeight: 700,
                                whiteSpace: 'nowrap',
                                boxShadow: '0 2px 10px rgba(0,242,254,0.4)'
                              }}
                            >
                              {ptrName}
                            </span>
                          ))}
                        </div>
                      )}
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          </div>
        );
      })}
    </div>
  );
};
export default ArrayRenderer;
