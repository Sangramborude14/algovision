import React, { useState, useRef } from 'react';
import type { ExecutionStep } from '../../core/execution/types';

interface GraphRendererProps {
  step: ExecutionStep | null;
}

interface GraphNode {
  id: string;
  val: any;
  x: number;
  y: number;
}

interface GraphEdge {
  from: string;
  to: string;
}

export const GraphRenderer: React.FC<GraphRendererProps> = ({ step }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  
  // Pan, Zoom, and Drag States
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [draggedNode, setDraggedNode] = useState<string | null>(null);
  const [nodePositions, setNodePositions] = useState<Record<string, { x: number; y: number }>>({});

  if (!step) {
    return (
      <div style={{ height: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', color: 'var(--text-muted)' }}>
        No execution data. Press Run to begin.
      </div>
    );
  }

  // Helper to check if value is a 2D grid matrix
  const is2DGrid = (val: any) => {
    return Array.isArray(val) && val.length > 0 && Array.isArray(val[0]);
  };

  // Find graph or grid variables
  let gridVar: any[][] | null = null;
  let gridVarName = '';
  let graphVar: Record<string, any[]> | null = null;
  let graphVarName = '';

  Object.entries(step.variables).forEach(([name, val]) => {
    if (val && is2DGrid(val)) {
      gridVar = val as any[][];
      gridVarName = name;
    } else if (val && typeof val === 'object' && !Array.isArray(val) && !val._id) {
      // Adjacency list check: e.g. { "0": ["1", "2"], "1": ["0"] }
      const keys = Object.keys(val);
      if (keys.length > 0 && Array.isArray((val as any)[keys[0]])) {
        graphVar = val as Record<string, any[]>;
        graphVarName = name;
      }
    }
  });

  // Render 2D Grid Visualizer
  if (gridVar) {
    const activeCells = step.highlights?.matrixCells || [];
    const activeNodes = step.highlights?.nodes || []; // IDs of nodes or coordinates like "r,c"
    const activeGrid = gridVar as any[][];

    return (
      <div style={{ height: '100%', padding: '24px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#0e0f17', gap: '16px' }}>
        <h4 style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
          Grid Graph: <span style={{ color: 'var(--accent-cyan)' }}>{gridVarName}</span>
        </h4>
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${activeGrid[0].length}, 48px)`, gap: '6px', padding: '16px', background: 'rgba(255,255,255,0.02)', borderRadius: '12px', border: '1px solid var(--glass-border)' }}>
          {activeGrid.map((row: any[], rIdx: number) =>
            row.map((cell: any, cIdx: number) => {
              const cellStr = String(cell);
              const cellCoordId = `${rIdx},${cIdx}`;
              
              // Determine if cell is land/water/active
              const isActive = activeCells.some(c => c.row === rIdx && c.col === cIdx) || activeNodes.includes(cellCoordId);
              
              let bg = '#12131e';
              let border = '1px solid var(--glass-border)';
              let color = 'var(--text-primary)';

              if (cellStr === '1' || cellStr === 'L' || cellStr.toLowerCase() === 'land') {
                bg = '#1e293b'; // land
                border = '1px solid #475569';
              } else if (cellStr === '0' || cellStr === 'W' || cellStr.toLowerCase() === 'water') {
                bg = 'rgba(59, 130, 246, 0.15)'; // water
                border = '1px dashed rgba(59, 130, 246, 0.4)';
              }

              if (isActive) {
                bg = 'rgba(0, 242, 254, 0.25)'; // active traversal cell
                border = '2px solid var(--accent-cyan)';
                color = 'var(--accent-cyan)';
              }

              return (
                <div
                  key={`${rIdx}-${cIdx}`}
                  style={{
                    width: '48px',
                    height: '48px',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    borderRadius: '6px',
                    background: bg,
                    border: border,
                    color: color,
                    fontSize: '14px',
                    fontWeight: 'bold',
                    transition: 'all 0.2s ease',
                    boxShadow: isActive ? '0 0 10px var(--accent-cyan-glow)' : 'none'
                  }}
                >
                  {cellStr}
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  }

  // Render Adjacency List Network Graph
  let nodes: GraphNode[] = [];
  let edges: GraphEdge[] = [];

  if (graphVar) {
    const keys = Object.keys(graphVar);
    const radius = 160;
    const centerX = 300;
    const centerY = 200;

    keys.forEach((key, idx) => {
      // Calculate circular positions
      const angle = (idx / keys.length) * 2 * Math.PI;
      const x = nodePositions[key]?.x ?? (centerX + radius * Math.cos(angle));
      const y = nodePositions[key]?.y ?? (centerY + radius * Math.sin(angle));

      nodes.push({ id: key, val: key, x, y });

      const neighbors = graphVar![key] || [];
      neighbors.forEach(neighbor => {
        // Prevent duplicate undirected edges in rendering
        const edgeExists = edges.some(
          e => (e.from === key && e.to === String(neighbor)) || (e.from === String(neighbor) && e.to === key)
        );
        if (!edgeExists) {
          edges.push({ from: key, to: String(neighbor) });
        }
      });
    });
  }

  if (nodes.length === 0) {
    // Return empty placeholder if no graph detected
    return (
      <div style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', color: 'var(--text-muted)', gap: '10px' }}>
        <span>No graphs detected.</span>
        <span style={{ fontSize: '12px' }}>Try running BFS/DFS on adjacency networks!</span>
      </div>
    );
  }

  // SVG Pan and Zoom handlers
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
      setNodePositions(prev => ({
        ...prev,
        [draggedNode]: {
          x: e.clientX - pan.x,
          y: e.clientY - pan.y
        }
      }));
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

  const activeNodes = step.highlights?.nodes || [];
  const activeEdges = step.highlights?.edges || [];

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: '#0e0f17' }}>
      <div style={{ position: 'absolute', top: '16px', left: '16px', zIndex: 10 }}>
        <h4 style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
          Graph: <span style={{ color: 'var(--accent-cyan)' }}>{graphVarName}</span>
        </h4>
        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Drag nodes to rearrange. Scroll to Zoom.</span>
      </div>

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
          {edges.map(edge => {
            const fromNode = nodes.find(n => n.id === edge.from);
            const toNode = nodes.find(n => n.id === edge.to);
            if (!fromNode || !toNode) return null;

            const isEdgeActive = activeEdges.includes(`${edge.from}-${edge.to}`) || activeEdges.includes(`${edge.to}-${edge.from}`) || (activeNodes.includes(edge.from) && activeNodes.includes(edge.to));

            return (
              <line
                key={`edge-${edge.from}-${edge.to}`}
                x1={fromNode.x}
                y1={fromNode.y}
                x2={toNode.x}
                y2={toNode.y}
                stroke={isEdgeActive ? 'var(--accent-cyan)' : 'var(--glass-border)'}
                strokeWidth={isEdgeActive ? '3' : '1.5'}
                style={{ transition: 'stroke 0.2s, stroke-width 0.2s' }}
              />
            );
          })}

          {/* Render Nodes */}
          {nodes.map(node => {
            const isNodeActive = activeNodes.includes(node.id);
            let circleFill = '#1a1c29';
            let strokeColor = 'var(--glass-border)';
            let glow = 'none';

            if (isNodeActive) {
              circleFill = 'rgba(0, 242, 254, 0.15)';
              strokeColor = 'var(--accent-cyan)';
              glow = 'drop-shadow(0px 0px 8px rgba(0, 242, 254, 0.6))';
            }

            return (
              <g
                key={node.id}
                transform={`translate(${node.x}, ${node.y})`}
                onMouseDown={(e) => {
                  e.stopPropagation();
                  setDraggedNode(node.id);
                }}
                style={{ cursor: 'pointer' }}
              >
                <circle
                  r="20"
                  fill={circleFill}
                  stroke={strokeColor}
                  strokeWidth="2"
                  style={{ filter: glow, transition: 'fill 0.2s, stroke 0.2s' }}
                />
                <text
                  textAnchor="middle"
                  dy=".3em"
                  fill="var(--text-primary)"
                  fontSize="12"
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
export default GraphRenderer;
