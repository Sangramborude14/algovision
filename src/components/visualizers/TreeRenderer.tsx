import React, { useState, useRef, useEffect } from 'react';
import { ExecutionStep } from '../../core/execution/types';

interface TreeRendererProps {
  step: ExecutionStep | null;
}

interface TreeNodeData {
  _id: string;
  val: any;
  left?: TreeNodeData | null;
  right?: TreeNodeData | null;
}

interface LayoutNode {
  id: string;
  val: any;
  x: number;
  y: number;
  parentId: string | null;
  childType: 'left' | 'right' | null;
}

export const TreeRenderer: React.FC<TreeRendererProps> = ({ step }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  
  // Pan and Zoom State
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });

  // Custom node position offsets (for dragging)
  const [nodeOffsets, setNodeOffsets] = useState<Record<string, { x: number; y: number }>>({});
  const [draggedNode, setDraggedNode] = useState<string | null>(null);

  if (!step) {
    return (
      <div style={{ height: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', color: 'var(--text-muted)' }}>
        No execution data. Press Run to begin.
      </div>
    );
  }

  // Find tree variables
  let rootNode: TreeNodeData | null = null;
  let rootVarName = '';

  Object.entries(step.variables).forEach(([name, val]) => {
    if (val && typeof val === 'object' && val._id && (val.left !== undefined || val.right !== undefined)) {
      rootNode = val as TreeNodeData;
      rootVarName = name;
    }
  });

  if (!rootNode) {
    return (
      <div style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', color: 'var(--text-muted)', gap: '10px' }}>
        <span>No tree structures detected.</span>
        <span style={{ fontSize: '12px' }}>Try running Invert Binary Tree or Binary Tree search!</span>
      </div>
    );
  }

  // Recursively layout tree nodes
  const layoutNodes: LayoutNode[] = [];
  const spacingX = 140;
  const spacingY = 70;

  const computeLayout = (
    node: TreeNodeData | null | undefined,
    x: number,
    y: number,
    offset: number,
    parentId: string | null,
    childType: 'left' | 'right' | null
  ) => {
    if (!node) return;

    layoutNodes.push({
      id: node._id,
      val: node.val,
      x,
      y,
      parentId,
      childType
    });

    if (node.left) {
      computeLayout(node.left, x - offset, y + spacingY, offset / 1.7, node._id, 'left');
    }
    if (node.right) {
      computeLayout(node.right, x + offset, y + spacingY, offset / 1.7, node._id, 'right');
    }
  };

  // Start root layout at x=400, y=50
  computeLayout(rootNode, 400, 50, spacingX, null, null);

  // SVG Pan and Zoom mouse handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.target === svgRef.current) {
      setIsPanning(true);
      setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isPanning) {
      setPan({
        x: e.clientX - panStart.x,
        y: e.clientY - panStart.y
      });
    } else if (draggedNode) {
      // Handle node dragging
      const rect = svgRef.current?.getBoundingClientRect();
      if (rect) {
        // Convert screen delta to SVG delta
        const dx = (e.movementX) / zoom;
        const dy = (e.movementY) / zoom;

        setNodeOffsets(prev => {
          const current = prev[draggedNode] || { x: 0, y: 0 };
          return {
            ...prev,
            [draggedNode]: {
              x: current.x + dx,
              y: current.y + dy
            }
          };
        });
      }
    }
  };

  const handleMouseUp = () => {
    setIsPanning(false);
    setDraggedNode(null);
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const zoomFactor = 1.1;
    if (e.deltaY < 0) {
      setZoom(prev => Math.min(prev * zoomFactor, 3));
    } else {
      setZoom(prev => Math.max(prev / zoomFactor, 0.4));
    }
  };

  const startNodeDrag = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDraggedNode(id);
  };

  const resetView = () => {
    setPan({ x: 0, y: 0 });
    setZoom(1);
    setNodeOffsets({});
  };

  const activeNodes = step.highlights?.nodes || [];
  const activeEdges = step.highlights?.edges || [];

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: '#0e0f17' }}>
      {/* Title / Reset overlay */}
      <div style={{ position: 'absolute', top: '16px', left: '16px', zIndex: 10, display: 'flex', flexDirection: 'column', gap: '4px' }}>
        <h4 style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
          Tree: <span style={{ color: 'var(--accent-cyan)' }}>{rootVarName}</span>
        </h4>
        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Scroll to Zoom. Drag nodes to adjust.</span>
      </div>

      <button
        className="btn-secondary"
        style={{ position: 'absolute', top: '16px', right: '16px', zIndex: 10, padding: '4px 10px', fontSize: '11px' }}
        onClick={resetView}
      >
        Reset View
      </button>

      {/* SVG Canvas */}
      <svg
        ref={svgRef}
        width="100%"
        height="100%"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onWheel={handleWheel}
        style={{ cursor: isPanning ? 'grabbing' : 'grab' }}
      >
        <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
          {/* Render connecting edges */}
          {layoutNodes.map(node => {
            if (!node.parentId) return null;
            const parent = layoutNodes.find(n => n.id === node.parentId);
            if (!parent) return null;

            // Apply offsets if dragged
            const parentOffset = nodeOffsets[parent.id] || { x: 0, y: 0 };
            const nodeOffset = nodeOffsets[node.id] || { x: 0, y: 0 };

            const x1 = parent.x + parentOffset.x;
            const y1 = parent.y + parentOffset.y;
            const x2 = node.x + nodeOffset.x;
            const y2 = node.y + nodeOffset.y;

            const isEdgeHighlighted = activeEdges.includes(`${parent.id}-${node.id}`) || activeEdges.includes(`${node.id}-${parent.id}`) || (activeNodes.includes(parent.id) && activeNodes.includes(node.id));

            return (
              <line
                key={`edge-${parent.id}-${node.id}`}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={isEdgeHighlighted ? 'var(--accent-cyan)' : 'var(--glass-border)'}
                strokeWidth={isEdgeHighlighted ? '3' : '1.5'}
                style={{ transition: 'stroke 0.2s, stroke-width 0.2s' }}
              />
            );
          })}

          {/* Render Nodes */}
          {layoutNodes.map(node => {
            const offset = nodeOffsets[node.id] || { x: 0, y: 0 };
            const x = node.x + offset.x;
            const y = node.y + offset.y;

            const isNodeActive = activeNodes.includes(node.id);
            const isDFSVisited = step.explanation.toLowerCase().includes('visit') && isNodeActive;

            let circleFill = '#1a1c29';
            let strokeColor = 'var(--glass-border)';
            let glow = 'none';

            if (isNodeActive) {
              circleFill = 'rgba(0, 242, 254, 0.15)';
              strokeColor = 'var(--accent-cyan)';
              glow = 'drop-shadow(0px 0px 8px rgba(0, 242, 254, 0.6))';
            } else if (isDFSVisited) {
              circleFill = 'rgba(16, 185, 129, 0.15)';
              strokeColor = 'var(--accent-green)';
            }

            return (
              <g
                key={node.id}
                transform={`translate(${x}, ${y})`}
                onMouseDown={(e) => startNodeDrag(node.id, e)}
                style={{ cursor: 'pointer' }}
              >
                <circle
                  r="22"
                  fill={circleFill}
                  stroke={strokeColor}
                  strokeWidth="2"
                  style={{ filter: glow, transition: 'fill 0.2s, stroke 0.2s' }}
                />
                <text
                  textAnchor="middle"
                  dy=".3em"
                  fill="var(--text-primary)"
                  fontSize="14"
                  fontWeight="bold"
                  style={{ userSelect: 'none' }}
                >
                  {node.val}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
};
export default TreeRenderer;
