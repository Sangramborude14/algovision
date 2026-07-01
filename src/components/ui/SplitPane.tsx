import React, { useRef, useState, useEffect } from 'react';

interface SplitPaneProps {
  direction: 'horizontal' | 'vertical';
  initialSizes: number[]; // Percentages e.g., [30, 70] or [33, 33, 33]
  children: React.ReactNode[];
  minSizes?: number[]; // Min pixel size per pane
}

export const SplitPane: React.FC<SplitPaneProps> = ({
  direction,
  initialSizes,
  children,
  minSizes = []
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [sizes, setSizes] = useState<number[]>(initialSizes);
  const [isDragging, setIsDragging] = useState<number | null>(null);

  const startDrag = (index: number, e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(index);
  };

  useEffect(() => {
    if (isDragging === null) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const newSizes = [...sizes];

      if (direction === 'horizontal') {
        const relativeX = e.clientX - rect.left;
        const totalWidth = rect.width;
        const index = isDragging;
        
        // Calculate new percentage split between index and index + 1
        const combinedPercentage = sizes[index] + sizes[index + 1];
        const newIdxSize = (relativeX / totalWidth) * 100 - sizes.slice(0, index).reduce((a, b) => a + b, 0);
        const newNextIdxSize = combinedPercentage - newIdxSize;

        // Apply minimum size boundary constraints
        const minIdxPixels = minSizes[index] || 150;
        const minNextIdxPixels = minSizes[index + 1] || 150;
        const minIdxPct = (minIdxPixels / totalWidth) * 100;
        const minNextIdxPct = (minNextIdxPixels / totalWidth) * 100;

        if (newIdxSize >= minIdxPct && newNextIdxSize >= minNextIdxPct) {
          newSizes[index] = newIdxSize;
          newSizes[index + 1] = newNextIdxSize;
          setSizes(newSizes);
        }
      } else {
        const relativeY = e.clientY - rect.top;
        const totalHeight = rect.height;
        const index = isDragging;
        
        const combinedPercentage = sizes[index] + sizes[index + 1];
        const newIdxSize = (relativeY / totalHeight) * 100 - sizes.slice(0, index).reduce((a, b) => a + b, 0);
        const newNextIdxSize = combinedPercentage - newIdxSize;

        const minIdxPixels = minSizes[index] || 100;
        const minNextIdxPixels = minSizes[index + 1] || 100;
        const minIdxPct = (minIdxPixels / totalHeight) * 100;
        const minNextIdxPct = (minNextIdxPixels / totalHeight) * 100;

        if (newIdxSize >= minIdxPct && newNextIdxSize >= minNextIdxPct) {
          newSizes[index] = newIdxSize;
          newSizes[index + 1] = newNextIdxSize;
          setSizes(newSizes);
        }
      }
    };

    const handleMouseUp = () => {
      setIsDragging(null);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, sizes, direction, minSizes]);

  return (
    <div
      ref={containerRef}
      style={{
        display: 'flex',
        flexDirection: direction === 'horizontal' ? 'row' : 'column',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        position: 'relative',
        userSelect: isDragging !== null ? 'none' : 'auto'
      }}
    >
      {children.map((child, idx) => {
        const isLast = idx === children.length - 1;
        return (
          <React.Fragment key={idx}>
            <div
              style={{
                width: direction === 'horizontal' ? `${sizes[idx]}%` : '100%',
                height: direction === 'vertical' ? `${sizes[idx]}%` : '100%',
                overflow: 'hidden',
                position: 'relative'
              }}
            >
              {child}
            </div>
            {!isLast && (
              <div
                onMouseDown={(e) => startDrag(idx, e)}
                style={{
                  width: direction === 'horizontal' ? '4px' : '100%',
                  height: direction === 'vertical' ? '4px' : '100%',
                  cursor: direction === 'horizontal' ? 'col-resize' : 'row-resize',
                  backgroundColor: isDragging === idx ? 'var(--accent-cyan)' : 'var(--glass-border)',
                  zIndex: 10,
                  transition: 'background-color 0.15s ease',
                  flexShrink: 0
                }}
                className="split-handle"
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};
