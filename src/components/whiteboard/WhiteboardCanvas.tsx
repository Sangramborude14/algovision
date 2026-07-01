import React, { useState, useRef, useEffect } from 'react';
import { Pencil, Square, Circle as CircleIcon, ArrowRight, Type, Move, Download, Save, Trash2, RotateCcw } from 'lucide-react';
import { useStore } from '../../store/useStore';

interface WhiteboardElement {
  id: string;
  type: 'pencil' | 'rectangle' | 'circle' | 'arrow' | 'text';
  points?: { x: number; y: number }[];
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  cx?: number;
  cy?: number;
  r?: number;
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
  text?: string;
  color: string;
}

export const WhiteboardCanvas: React.FC = () => {
  const { whiteboardElements, setWhiteboardElements, whiteboardTool, setWhiteboardTool } = useStore();
  const [elements, setElements] = useState<WhiteboardElement[]>(whiteboardElements);
  
  // Drawing state
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentElement, setCurrentElement] = useState<WhiteboardElement | null>(null);
  const [color, setColor] = useState('#00f2fe'); // Neon cyan default
  const [textInput, setTextInput] = useState({ show: false, x: 0, y: 0, val: '' });
  const [whiteboardTitle, setWhiteboardTitle] = useState('Untitled Diagram');
  const [savedWhiteboards, setSavedWhiteboards] = useState<any[]>([]);

  // Dragging state
  const [draggedElementId, setDraggedElementId] = useState<string | null>(null);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  const svgRef = useRef<SVGSVGElement>(null);

  // Sync local elements to store
  useEffect(() => {
    setElements(whiteboardElements);
  }, [whiteboardElements]);

  const updateStoreAndLocal = (newElems: WhiteboardElement[]) => {
    setElements(newElems);
    setWhiteboardElements(newElems);
  };

  // Fetch saved whiteboards from server on mount
  useEffect(() => {
    fetchWhiteboards();
  }, []);

  const fetchWhiteboards = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/whiteboards');
      if (res.ok) {
        const list = await res.json();
        setSavedWhiteboards(list);
      }
    } catch (e) {
      console.error('Failed to fetch whiteboards', e);
    }
  };

  const saveWhiteboardToServer = async () => {
    const id = whiteboardTitle.replace(/\s+/g, '-').toLowerCase() + '-' + Math.random().toString(36).substr(2, 5);
    try {
      const res = await fetch('http://localhost:5000/api/whiteboards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          title: whiteboardTitle,
          elements
        })
      });
      if (res.ok) {
        alert('Whiteboard diagram saved successfully!');
        fetchWhiteboards();
      }
    } catch (e) {
      alert('Failed to connect to server backend.');
    }
  };

  const loadWhiteboard = (wb: any) => {
    setWhiteboardTitle(wb.title);
    updateStoreAndLocal(wb.elements);
  };

  const getCoordinates = (e: React.MouseEvent): { x: number; y: number } => {
    if (!svgRef.current) return { x: 0, y: 0 };
    const rect = svgRef.current.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    const coords = getCoordinates(e);
    
    if (whiteboardTool === 'select') {
      // Find element clicked on
      const clicked = [...elements].reverse().find(el => {
        if (el.type === 'rectangle' && el.x !== undefined && el.width !== undefined && el.y !== undefined && el.height !== undefined) {
          return coords.x >= el.x && coords.x <= el.x + el.width && coords.y >= el.y && coords.y <= el.y + el.height;
        }
        if (el.type === 'circle' && el.cx !== undefined && el.cy !== undefined && el.r !== undefined) {
          const dist = Math.sqrt(Math.pow(coords.x - el.cx, 2) + Math.pow(coords.y - el.cy, 2));
          return dist <= el.r;
        }
        return false;
      });

      if (clicked) {
        setDraggedElementId(clicked.id);
        setDragStart({ x: coords.x, y: coords.y });
      }
      return;
    }

    setIsDrawing(true);
    const id = Math.random().toString(36).substr(2, 9);

    if (whiteboardTool === 'pencil') {
      setCurrentElement({
        id,
        type: 'pencil',
        points: [coords],
        color
      });
    } else if (whiteboardTool === 'rectangle') {
      setCurrentElement({
        id,
        type: 'rectangle',
        x: coords.x,
        y: coords.y,
        width: 0,
        height: 0,
        color
      });
    } else if (whiteboardTool === 'circle') {
      setCurrentElement({
        id,
        type: 'circle',
        cx: coords.x,
        cy: coords.y,
        r: 0,
        color
      });
    } else if (whiteboardTool === 'arrow') {
      setCurrentElement({
        id,
        type: 'arrow',
        x1: coords.x,
        y1: coords.y,
        x2: coords.x,
        y2: coords.y,
        color
      });
    } else if (whiteboardTool === 'text') {
      setTextInput({ show: true, x: coords.x, y: coords.y - 12, val: '' });
      setIsDrawing(false);
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    const coords = getCoordinates(e);

    // Draggable movements
    if (whiteboardTool === 'select' && draggedElementId) {
      const dx = coords.x - dragStart.x;
      const dy = coords.y - dragStart.y;
      setDragStart({ x: coords.x, y: coords.y });

      const updated = elements.map(el => {
        if (el.id !== draggedElementId) return el;
        if (el.type === 'rectangle' && el.x !== undefined && el.y !== undefined) {
          return { ...el, x: el.x + dx, y: el.y + dy };
        }
        if (el.type === 'circle' && el.cx !== undefined && el.cy !== undefined) {
          return { ...el, cx: el.cx + dx, cy: el.cy + dy };
        }
        return el;
      });
      setElements(updated);
      return;
    }

    if (!isDrawing || !currentElement) return;

    if (currentElement.type === 'pencil' && currentElement.points) {
      setCurrentElement({
        ...currentElement,
        points: [...currentElement.points, coords]
      });
    } else if (currentElement.type === 'rectangle' && currentElement.x !== undefined && currentElement.y !== undefined) {
      setCurrentElement({
        ...currentElement,
        width: coords.x - currentElement.x,
        height: coords.y - currentElement.y
      });
    } else if (currentElement.type === 'circle' && currentElement.cx !== undefined && currentElement.cy !== undefined) {
      const radius = Math.sqrt(
        Math.pow(coords.x - currentElement.cx, 2) + Math.pow(coords.y - currentElement.cy, 2)
      );
      setCurrentElement({
        ...currentElement,
        r: radius
      });
    } else if (currentElement.type === 'arrow' && currentElement.x1 !== undefined && currentElement.y1 !== undefined) {
      setCurrentElement({
        ...currentElement,
        x2: coords.x,
        y2: coords.y
      });
    }
  };

  const handleMouseUp = () => {
    if (whiteboardTool === 'select') {
      setDraggedElementId(null);
      setWhiteboardElements(elements); // sync back
      return;
    }

    if (!isDrawing || !currentElement) return;
    setIsDrawing(false);
    updateStoreAndLocal([...elements, currentElement]);
    setCurrentElement(null);
  };

  const addTextElement = () => {
    if (!textInput.val.trim()) {
      setTextInput({ show: false, x: 0, y: 0, val: '' });
      return;
    }
    const newText: WhiteboardElement = {
      id: Math.random().toString(36).substr(2, 9),
      type: 'text',
      x: textInput.x,
      y: textInput.y + 16,
      text: textInput.val,
      color
    };
    updateStoreAndLocal([...elements, newText]);
    setTextInput({ show: false, x: 0, y: 0, val: '' });
  };

  const clearCanvas = () => {
    updateStoreAndLocal([]);
  };

  // Convert SVG to PNG and download
  const exportPNG = () => {
    if (!svgRef.current) return;
    const svgEl = svgRef.current;
    const xml = new XMLSerializer().serializeToString(svgEl);
    const svg64 = btoa(unescape(encodeURIComponent(xml)));
    const b64Start = 'data:image/svg+xml;base64,';
    const image64 = b64Start + svg64;

    const img = new Image();
    img.src = image64;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = svgEl.clientWidth || 800;
      canvas.height = svgEl.clientHeight || 500;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#0a0b10'; // Match background
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        
        const url = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.download = `${whiteboardTitle.replace(/\s+/g, '_')}.png`;
        link.href = url;
        link.click();
      }
    };
  };

  return (
    <div style={{ display: 'flex', width: '100%', height: 'calc(100vh - 56px)', overflow: 'hidden' }}>
      
      {/* Sidebar saved diagrams */}
      <div className="glass-panel" style={{ width: '280px', borderRight: '1px solid var(--glass-border)', display: 'flex', flexDirection: 'column', padding: '16px', gap: '20px', zIndex: 10, flexShrink: 0 }}>
        <div>
          <label style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>DIAGRAM NAME</label>
          <input
            type="text"
            value={whiteboardTitle}
            onChange={(e) => setWhiteboardTitle(e.target.value)}
            style={{ width: '100%', background: 'var(--bg-tertiary)', border: '1px solid var(--glass-border)', borderRadius: '6px', padding: '8px', color: 'var(--text-primary)', outline: 'none', marginTop: '6px' }}
          />
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn-primary" style={{ flexGrow: 1, padding: '8px' }} onClick={saveWhiteboardToServer}>
            <Save size={14} /> Save
          </button>
          <button className="btn-secondary" style={{ padding: '8px' }} onClick={exportPNG} title="Export PNG">
            <Download size={14} />
          </button>
          <button className="btn-secondary" style={{ padding: '8px' }} onClick={clearCanvas} title="Clear Canvas">
            <RotateCcw size={14} />
          </button>
        </div>

        <hr style={{ borderColor: 'var(--glass-border)' }} />

        <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: '10px', overflowY: 'auto' }}>
          <label style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>SAVED BOARDS</label>
          {savedWhiteboards.length === 0 ? (
            <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontStyle: 'italic' }}>No saved diagrams</span>
          ) : (
            savedWhiteboards.map(wb => (
              <button
                key={wb.id}
                onClick={() => loadWhiteboard(wb)}
                style={{
                  background: 'rgba(255,255,255,0.02)',
                  border: '1px solid var(--glass-border)',
                  borderRadius: '6px',
                  padding: '8px 12px',
                  color: 'var(--text-primary)',
                  textAlign: 'left',
                  fontSize: '13px',
                  cursor: 'pointer',
                  width: '100%',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap'
                }}
              >
                {wb.title}
              </button>
            ))
          )}
        </div>
      </div>

      {/* Main whiteboard canvas workspace */}
      <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', background: '#0a0b10', position: 'relative' }}>
        
        {/* Whiteboard Toolbar Floating Panel */}
        <div className="glass-panel" style={{ position: 'absolute', top: '16px', left: '50%', transform: 'translateX(-50%)', display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 12px', zIndex: 10 }}>
          
          <button onClick={() => setWhiteboardTool('select')} style={{ padding: '6px', background: whiteboardTool === 'select' ? 'var(--accent-cyan-glow)' : 'transparent', border: 'none', color: whiteboardTool === 'select' ? 'var(--accent-cyan)' : 'var(--text-secondary)', borderRadius: '4px', cursor: 'pointer' }}>
            <Move size={18} />
          </button>
          <button onClick={() => setWhiteboardTool('pencil')} style={{ padding: '6px', background: whiteboardTool === 'pencil' ? 'var(--accent-cyan-glow)' : 'transparent', border: 'none', color: whiteboardTool === 'pencil' ? 'var(--accent-cyan)' : 'var(--text-secondary)', borderRadius: '4px', cursor: 'pointer' }}>
            <Pencil size={18} />
          </button>
          <button onClick={() => setWhiteboardTool('rectangle')} style={{ padding: '6px', background: whiteboardTool === 'rectangle' ? 'var(--accent-cyan-glow)' : 'transparent', border: 'none', color: whiteboardTool === 'rectangle' ? 'var(--accent-cyan)' : 'var(--text-secondary)', borderRadius: '4px', cursor: 'pointer' }}>
            <Square size={18} />
          </button>
          <button onClick={() => setWhiteboardTool('circle')} style={{ padding: '6px', background: whiteboardTool === 'circle' ? 'var(--accent-cyan-glow)' : 'transparent', border: 'none', color: whiteboardTool === 'circle' ? 'var(--accent-cyan)' : 'var(--text-secondary)', borderRadius: '4px', cursor: 'pointer' }}>
            <CircleIcon size={18} />
          </button>
          <button onClick={() => setWhiteboardTool('arrow')} style={{ padding: '6px', background: whiteboardTool === 'arrow' ? 'var(--accent-cyan-glow)' : 'transparent', border: 'none', color: whiteboardTool === 'arrow' ? 'var(--accent-cyan)' : 'var(--text-secondary)', borderRadius: '4px', cursor: 'pointer' }}>
            <ArrowRight size={18} />
          </button>
          <button onClick={() => setWhiteboardTool('text')} style={{ padding: '6px', background: whiteboardTool === 'text' ? 'var(--accent-cyan-glow)' : 'transparent', border: 'none', color: whiteboardTool === 'text' ? 'var(--accent-cyan)' : 'var(--text-secondary)', borderRadius: '4px', cursor: 'pointer' }}>
            <Type size={18} />
          </button>
          
          <div style={{ width: '1px', height: '20px', background: 'var(--glass-border)', margin: '0 8px' }} />

          {/* Color pickers */}
          {['#00f2fe', '#a855f7', '#10b981', '#ef4444', '#f59e0b', '#ffffff'].map(c => (
            <button
              key={c}
              onClick={() => setColor(c)}
              style={{
                width: '18px',
                height: '18px',
                borderRadius: '50%',
                background: c,
                border: color === c ? '2px solid var(--text-primary)' : '1px solid var(--glass-border)',
                cursor: 'pointer',
                padding: 0
              }}
            />
          ))}
        </div>

        {/* SVG Drawing Layer */}
        <svg
          ref={svgRef}
          width="100%"
          height="100%"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          style={{ cursor: whiteboardTool === 'select' ? 'default' : 'crosshair' }}
        >
          {/* Render Elements */}
          {elements.map(el => {
            if (el.type === 'pencil' && el.points) {
              const d = el.points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
              return <path key={el.id} d={d} fill="none" stroke={el.color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />;
            }
            if (el.type === 'rectangle' && el.x !== undefined && el.y !== undefined && el.width !== undefined && el.height !== undefined) {
              return (
                <rect
                  key={el.id}
                  x={el.width < 0 ? el.x + el.width : el.x}
                  y={el.height < 0 ? el.y + el.height : el.y}
                  width={Math.abs(el.width)}
                  height={Math.abs(el.height)}
                  fill="none"
                  stroke={el.color}
                  strokeWidth="3"
                />
              );
            }
            if (el.type === 'circle' && el.cx !== undefined && el.cy !== undefined && el.r !== undefined) {
              return <circle key={el.id} cx={el.cx} cy={el.cy} r={el.r} fill="none" stroke={el.color} strokeWidth="3" />;
            }
            if (el.type === 'arrow' && el.x1 !== undefined && el.y1 !== undefined && el.x2 !== undefined && el.y2 !== undefined) {
              // Arrow with pointer head markers
              const arrowHeadId = `marker-${el.id}`;
              return (
                <g key={el.id}>
                  <defs>
                    <marker id={arrowHeadId} markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto" markerUnits="strokeWidth">
                      <path d="M0,0 L0,6 L9,3 z" fill={el.color} />
                    </marker>
                  </defs>
                  <line x1={el.x1} y1={el.y1} x2={el.x2} y2={el.y2} stroke={el.color} strokeWidth="3" markerEnd={`url(#${arrowHeadId})`} />
                </g>
              );
            }
            if (el.type === 'text' && el.x !== undefined && el.y !== undefined && el.text) {
              return (
                <text key={el.id} x={el.x} y={el.y} fill={el.color} fontSize="18" fontWeight="bold">
                  {el.text}
                </text>
              );
            }
            return null;
          })}

          {/* Render Active Drawing Element */}
          {currentElement && (
            <>
              {currentElement.type === 'pencil' && currentElement.points && (
                <path d={currentElement.points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')} fill="none" stroke={currentElement.color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              )}
              {currentElement.type === 'rectangle' && currentElement.x !== undefined && currentElement.y !== undefined && currentElement.width !== undefined && currentElement.height !== undefined && (
                <rect
                  x={currentElement.width < 0 ? currentElement.x + currentElement.width : currentElement.x}
                  y={currentElement.height < 0 ? currentElement.y + currentElement.height : currentElement.y}
                  width={Math.abs(currentElement.width)}
                  height={Math.abs(currentElement.height)}
                  fill="none"
                  stroke={currentElement.color}
                  strokeWidth="3"
                />
              )}
              {currentElement.type === 'circle' && currentElement.cx !== undefined && currentElement.cy !== undefined && currentElement.r !== undefined && (
                <circle cx={currentElement.cx} cy={currentElement.cy} r={currentElement.r} fill="none" stroke={currentElement.color} strokeWidth="3" />
              )}
              {currentElement.type === 'arrow' && currentElement.x1 !== undefined && currentElement.y1 !== undefined && currentElement.x2 !== undefined && currentElement.y2 !== undefined && (
                <line x1={currentElement.x1} y1={currentElement.y1} x2={currentElement.x2} y2={currentElement.y2} stroke={currentElement.color} strokeWidth="3" />
              )}
            </>
          )}
        </svg>

        {/* Text Input overlay */}
        {textInput.show && (
          <div style={{ position: 'absolute', top: `${textInput.y}px`, left: `${textInput.x}px`, zIndex: 20 }}>
            <input
              type="text"
              value={textInput.val}
              onChange={(e) => setTextInput({ ...textInput, val: e.target.value })}
              onBlur={addTextElement}
              onKeyDown={(e) => {
                if (e.key === 'Enter') addTextElement();
                if (e.key === 'Escape') setTextInput({ show: false, x: 0, y: 0, val: '' });
              }}
              autoFocus
              style={{
                background: 'var(--bg-secondary)',
                border: '1px solid var(--accent-cyan)',
                color: color,
                fontSize: '18px',
                fontWeight: 'bold',
                padding: '4px 8px',
                borderRadius: '4px',
                outline: 'none',
                boxShadow: '0 0 10px var(--accent-cyan-glow)'
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
};
export default WhiteboardCanvas;
