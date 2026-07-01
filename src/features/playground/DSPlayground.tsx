import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, ChevronRight, ChevronLeft, RotateCcw, Undo, Redo, Download, Upload, Plus, Trash2, Search, Sliders } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { motion, AnimatePresence } from 'framer-motion';

// Types of DS supported
type DSType = 'array' | 'linkedlist' | 'bst' | 'hashmap' | 'graph';

interface PlaygroundStep {
  explanation: string;
  activeNodes: string[]; // node IDs
  activeEdges: string[]; // edge IDs "u-v"
  highlightedIndices: number[];
  stateSnapshot: any; // Cloned data structure state
}

export const DSPlayground: React.FC = () => {
  const { theme } = useStore();
  const [dsType, setDsType] = useState<DSType>('bst');
  
  // Data Structure States
  const [arrayData, setArrayData] = useState<number[]>([15, 23, 8, 42, 4, 16]);
  const [listData, setListData] = useState<{ id: string; val: number; nextId: string | null }[]>([
    { id: '1', val: 10, nextId: '2' },
    { id: '2', val: 20, nextId: '3' },
    { id: '3', val: 30, nextId: null }
  ]);
  const [bstRoot, setBstRoot] = useState<any>({
    id: 'n1',
    val: 20,
    left: { id: 'n2', val: 10, left: null, right: null },
    right: { id: 'n3', val: 30, left: null, right: null }
  });
  const [hashData, setHashData] = useState<Record<number, { key: string; val: number }[]>>({
    0: [{ key: 'apple', val: 5 }],
    1: [{ key: 'banana', val: 3 }],
    2: [],
    3: [{ key: 'cherry', val: 8 }, { key: 'date', val: 12 }] // Collision bucket
  });
  const [graphNodes, setGraphNodes] = useState<{ id: string; x: number; y: number }[]>([
    { id: 'A', x: 200, y: 150 },
    { id: 'B', x: 400, y: 150 },
    { id: 'C', x: 300, y: 300 }
  ]);
  const [graphEdges, setGraphEdges] = useState<{ from: string; to: string }[]>([
    { from: 'A', to: 'B' },
    { from: 'B', to: 'C' },
    { from: 'C', to: 'A' }
  ]);

  // Operations Timeline State
  const [steps, setSteps] = useState<PlaygroundStep[]>([]);
  const [stepIdx, setStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(500);

  // Undo/Redo Snapshot Stacks
  const [undoStack, setUndoStack] = useState<any[]>([]);
  const [redoStack, setRedoStack] = useState<any[]>([]);

  // Input states
  const [inputValue, setInputValue] = useState<string>('');
  const [inputKey, setInputKey] = useState<string>('');
  const [searchTarget, setSearchTarget] = useState<string>('');

  // SVG Pan/Zoom state
  const svgRef = useRef<SVGSVGElement>(null);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [draggedNodeId, setDraggedNodeId] = useState<string | null>(null);

  // Auto-play timeline loop
  useEffect(() => {
    let interval: any = null;
    if (isPlaying) {
      interval = setInterval(() => {
        setStepIdx(prev => {
          if (prev < steps.length - 1) {
            return prev + 1;
          } else {
            setIsPlaying(false);
            return prev;
          }
        });
      }, playbackSpeed);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isPlaying, steps.length, playbackSpeed]);

  // Save current DS State to Undo Stack
  const saveStateForUndo = () => {
    let stateToSave: any = {};
    if (dsType === 'array') stateToSave = [...arrayData];
    else if (dsType === 'linkedlist') stateToSave = JSON.parse(JSON.stringify(listData));
    else if (dsType === 'bst') stateToSave = JSON.parse(JSON.stringify(bstRoot));
    else if (dsType === 'hashmap') stateToSave = JSON.parse(JSON.stringify(hashData));
    else if (dsType === 'graph') stateToSave = {
      nodes: JSON.parse(JSON.stringify(graphNodes)),
      edges: JSON.parse(JSON.stringify(graphEdges))
    };

    setUndoStack(prev => [...prev, { dsType, state: stateToSave }]);
    setRedoStack([]); // Clear redo stack on new action
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack(prevStack => prevStack.slice(0, -1));

    // Save current to redo
    let currentDSState: any = {};
    if (dsType === 'array') currentDSState = [...arrayData];
    else if (dsType === 'linkedlist') currentDSState = JSON.parse(JSON.stringify(listData));
    else if (dsType === 'bst') currentDSState = JSON.parse(JSON.stringify(bstRoot));
    else if (dsType === 'hashmap') currentDSState = JSON.parse(JSON.stringify(hashData));
    else if (dsType === 'graph') currentDSState = { nodes: graphNodes, edges: graphEdges };

    setRedoStack(prevRedo => [...prevRedo, { dsType, state: currentDSState }]);

    // Restore state
    restoreState(prev.state, prev.dsType);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack(prevStack => prevStack.slice(0, -1));

    // Save current to undo
    let currentDSState: any = {};
    if (dsType === 'array') currentDSState = [...arrayData];
    else if (dsType === 'linkedlist') currentDSState = JSON.parse(JSON.stringify(listData));
    else if (dsType === 'bst') currentDSState = JSON.parse(JSON.stringify(bstRoot));
    else if (dsType === 'hashmap') currentDSState = JSON.parse(JSON.stringify(hashData));
    else if (dsType === 'graph') currentDSState = { nodes: graphNodes, edges: graphEdges };

    setUndoStack(prevUndo => [...prevUndo, { dsType, state: currentDSState }]);

    restoreState(next.state, next.dsType);
  };

  const restoreState = (state: any, type: DSType) => {
    if (type === 'array') setArrayData(state);
    else if (type === 'linkedlist') setListData(state);
    else if (type === 'bst') setBstRoot(state);
    else if (type === 'hashmap') setHashData(state);
    else if (type === 'graph') {
      setGraphNodes(state.nodes);
      setGraphEdges(state.edges);
    }
    setSteps([]);
    setStepIdx(0);
  };

  // BST Operations
  const handleBSTInsert = () => {
    const val = parseInt(inputValue, 10);
    if (isNaN(val)) return;
    saveStateForUndo();
    setInputValue('');

    const newSteps: PlaygroundStep[] = [];
    const cloneRoot = bstRoot ? JSON.parse(JSON.stringify(bstRoot)) : null;

    const insertNode = (node: any, v: number): any => {
      const nodeId = node ? node.id : Math.random().toString(36).substr(2, 9);
      if (!node) {
        newSteps.push({
          explanation: `Created new leaf node with value ${v}`,
          activeNodes: [nodeId],
          activeEdges: [],
          highlightedIndices: [],
          stateSnapshot: { id: nodeId, val: v, left: null, right: null }
        });
        return { id: nodeId, val: v, left: null, right: null };
      }

      newSteps.push({
        explanation: `Comparing ${v} with node ${node.val}`,
        activeNodes: [node.id],
        activeEdges: [],
        highlightedIndices: [],
        stateSnapshot: JSON.parse(JSON.stringify(cloneRoot))
      });

      if (v < node.val) {
        newSteps.push({
          explanation: `${v} is less than ${node.val}, traversing left`,
          activeNodes: [node.id],
          activeEdges: node.left ? [`${node.id}-${node.left.id}`] : [],
          highlightedIndices: [],
          stateSnapshot: JSON.parse(JSON.stringify(cloneRoot))
        });
        node.left = insertNode(node.left, v);
      } else {
        newSteps.push({
          explanation: `${v} is greater or equal to ${node.val}, traversing right`,
          activeNodes: [node.id],
          activeEdges: node.right ? [`${node.id}-${node.right.id}`] : [],
          highlightedIndices: [],
          stateSnapshot: JSON.parse(JSON.stringify(cloneRoot))
        });
        node.right = insertNode(node.right, v);
      }
      return node;
    };

    const updatedRoot = insertNode(cloneRoot, val);
    setBstRoot(updatedRoot);
    setSteps(newSteps);
    setStepIdx(0);
    setIsPlaying(true);
  };

  // Array Operations
  const handleArrayInsert = () => {
    const val = parseInt(inputValue, 10);
    if (isNaN(val)) return;
    saveStateForUndo();
    setInputValue('');

    const newArr = [...arrayData, val];
    setArrayData(newArr);

    setSteps([
      {
        explanation: `Inserted value ${val} at index ${newArr.length - 1}`,
        activeNodes: [],
        activeEdges: [],
        highlightedIndices: [newArr.length - 1],
        stateSnapshot: newArr
      }
    ]);
    setStepIdx(0);
  };

  // LinkedList Operations
  const handleListInsert = () => {
    const val = parseInt(inputValue, 10);
    if (isNaN(val)) return;
    saveStateForUndo();
    setInputValue('');

    const nodeId = Math.random().toString(36).substr(2, 9);
    const newCell = { id: nodeId, val, nextId: null };

    if (listData.length === 0) {
      setListData([newCell]);
      return;
    }

    // Append to tail
    const updated = [...listData];
    const tailIdx = updated.findIndex(c => c.nextId === null);
    if (tailIdx >= 0) {
      updated[tailIdx].nextId = nodeId;
    }
    updated.push(newCell);
    setListData(updated);

    setSteps([
      {
        explanation: `Created new node ${val} and appended to the tail of the list`,
        activeNodes: [nodeId],
        activeEdges: tailIdx >= 0 ? [`${updated[tailIdx].id}-${nodeId}`] : [],
        highlightedIndices: [],
        stateSnapshot: updated
      }
    ]);
    setStepIdx(0);
  };

  // HashMap Operations
  const handleHashInsert = () => {
    const key = inputKey.trim();
    const val = parseInt(inputValue, 10);
    if (!key || isNaN(val)) return;
    saveStateForUndo();
    setInputKey('');
    setInputValue('');

    // Compute simple hash key % 4
    let hash = 0;
    for (let i = 0; i < key.length; i++) hash += key.charCodeAt(i);
    const bucketIdx = hash % 4;

    const cloneHash = JSON.parse(JSON.stringify(hashData));
    const newSteps: PlaygroundStep[] = [];

    newSteps.push({
      explanation: `Hashing key "${key}": char sum mod 4 = ${bucketIdx}. Checking bucket ${bucketIdx}`,
      activeNodes: [`bucket-${bucketIdx}`],
      activeEdges: [],
      highlightedIndices: [],
      stateSnapshot: JSON.parse(JSON.stringify(cloneHash))
    });

    const bucket = cloneHash[bucketIdx] || [];
    bucket.push({ key, val });
    cloneHash[bucketIdx] = bucket;

    newSteps.push({
      explanation: `Added key-value pair {"${key}": ${val}} to bucket ${bucketIdx}`,
      activeNodes: [`bucket-${bucketIdx}`, `cell-${bucketIdx}-${bucket.length - 1}`],
      activeEdges: [],
      highlightedIndices: [],
      stateSnapshot: cloneHash
    });

    setHashData(cloneHash);
    setSteps(newSteps);
    setStepIdx(0);
    setIsPlaying(true);
  };

  // Graph Operations
  const handleGraphAddNode = () => {
    const id = inputValue.trim().toUpperCase();
    if (!id || graphNodes.some(n => n.id === id)) return;
    saveStateForUndo();
    setInputValue('');

    const newNode = {
      id,
      x: 150 + Math.random() * 300,
      y: 100 + Math.random() * 200
    };
    setGraphNodes(prev => [...prev, newNode]);
    setSteps([
      {
        explanation: `Created new node ${id}`,
        activeNodes: [id],
        activeEdges: [],
        highlightedIndices: [],
        stateSnapshot: { nodes: [...graphNodes, newNode], edges: graphEdges }
      }
    ]);
    setStepIdx(0);
  };

  const handleGraphAddEdge = () => {
    const from = inputKey.trim().toUpperCase();
    const to = inputValue.trim().toUpperCase();
    if (!from || !to || from === to) return;
    if (!graphNodes.some(n => n.id === from) || !graphNodes.some(n => n.id === to)) return;
    if (graphEdges.some(e => (e.from === from && e.to === to) || (e.from === to && e.to === from))) return;

    saveStateForUndo();
    setInputKey('');
    setInputValue('');

    const newEdge = { from, to };
    setGraphEdges(prev => [...prev, newEdge]);
    setSteps([
      {
        explanation: `Connected node ${from} and node ${to}`,
        activeNodes: [from, to],
        activeEdges: [`${from}-${to}`],
        highlightedIndices: [],
        stateSnapshot: { nodes: graphNodes, edges: [...graphEdges, newEdge] }
      }
    ]);
    setStepIdx(0);
  };

  // Zoom / Pan handlers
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
    } else if (draggedNodeId) {
      const dx = e.movementX / zoom;
      const dy = e.movementY / zoom;

      if (dsType === 'graph') {
        setGraphNodes(prev =>
          prev.map(n =>
            n.id === draggedNodeId
              ? { ...n, x: n.x + dx, y: n.y + dy }
              : n
          )
        );
      }
    }
  };

  const handleMouseUp = () => {
    setIsPanning(false);
    setDraggedNodeId(null);
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const factor = 1.1;
    if (e.deltaY < 0) {
      setZoom(prev => Math.min(prev * factor, 3));
    } else {
      setZoom(prev => Math.max(prev / factor, 0.4));
    }
  };

  // Export state as JSON file
  const handleExportJSON = () => {
    let dataToExport: any = {};
    if (dsType === 'array') dataToExport = arrayData;
    else if (dsType === 'linkedlist') dataToExport = listData;
    else if (dsType === 'bst') dataToExport = bstRoot;
    else if (dsType === 'hashmap') dataToExport = hashData;
    else if (dsType === 'graph') dataToExport = { nodes: graphNodes, edges: graphEdges };

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(dataToExport, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `algovision_${dsType}_state.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    if (e.target.files && e.target.files[0]) {
      fileReader.readAsText(e.target.files[0], "UTF-8");
      fileReader.onload = (event) => {
        try {
          const parsed = JSON.parse(event.target?.result as string);
          saveStateForUndo();
          restoreState(parsed, dsType);
        } catch (err) {
          alert('Failed to parse JSON file.');
        }
      };
    }
  };

  // Render tree layout helpers for BST
  const layoutBSTNodes: any[] = [];
  const computeBSTLayout = (node: any, x: number, y: number, offset: number, parentId: string | null) => {
    if (!node) return;
    layoutBSTNodes.push({ id: node.id, val: node.val, x, y, parentId });
    if (node.left) computeBSTLayout(node.left, x - offset, y + 60, offset / 1.7, node.id);
    if (node.right) computeBSTLayout(node.right, x + offset, y + 60, offset / 1.7, node.id);
  };

  const activeStep = steps[stepIdx] || null;
  const currentBst = activeStep && dsType === 'bst' ? activeStep.stateSnapshot : bstRoot;
  computeBSTLayout(currentBst, 400, 50, 140, null);

  return (
    <div style={{ display: 'flex', width: '100%', height: 'calc(100vh - 56px)', overflow: 'hidden' }}>
      
      {/* Playgrounds Panel Controls Sidebar */}
      <div className="glass-panel" style={{ width: '320px', flexShrink: 0, borderRight: '1px solid var(--glass-border)', display: 'flex', flexDirection: 'column', gap: '20px', padding: '20px', zIndex: 10 }}>
        
        {/* Selector Header */}
        <div>
          <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '8px' }}>DATA STRUCTURE</label>
          <select
            value={dsType}
            onChange={(e) => {
              setDsType(e.target.value as DSType);
              setSteps([]);
              setStepIdx(0);
              setUndoStack([]);
              setRedoStack([]);
            }}
            style={{
              width: '100%',
              background: 'var(--bg-tertiary)',
              border: '1px solid var(--glass-border)',
              borderRadius: '6px',
              color: 'var(--text-primary)',
              padding: '10px',
              outline: 'none',
              fontSize: '14px'
            }}
          >
            <option value="bst">Binary Search Tree (BST)</option>
            <option value="array">Array / Stack / Queue</option>
            <option value="linkedlist">Linked List</option>
            <option value="hashmap">Hash Map</option>
            <option value="graph">Network Graph</option>
          </select>
        </div>

        <hr style={{ borderColor: 'var(--glass-border)' }} />

        {/* Dynamic operation forms */}
        <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h4 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)' }}>OPERATIONS</h4>
          
          {/* BST Form */}
          {dsType === 'bst' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="number"
                  placeholder="Value"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  style={{ flexGrow: 1, background: 'var(--bg-tertiary)', border: '1px solid var(--glass-border)', color: 'var(--text-primary)', borderRadius: '6px', padding: '8px', outline: 'none' }}
                />
                <button className="btn-primary" onClick={handleBSTInsert} style={{ padding: '8px 12px' }}>
                  <Plus size={16} /> Insert
                </button>
              </div>
            </div>
          )}

          {/* Array Form */}
          {dsType === 'array' && (
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                type="number"
                placeholder="Value"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                style={{ flexGrow: 1, background: 'var(--bg-tertiary)', border: '1px solid var(--glass-border)', color: 'var(--text-primary)', borderRadius: '6px', padding: '8px', outline: 'none' }}
              />
              <button className="btn-primary" onClick={handleArrayInsert}>
                <Plus size={16} /> Push
              </button>
            </div>
          )}

          {/* Linked List Form */}
          {dsType === 'linkedlist' && (
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                type="number"
                placeholder="Value"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                style={{ flexGrow: 1, background: 'var(--bg-tertiary)', border: '1px solid var(--glass-border)', color: 'var(--text-primary)', borderRadius: '6px', padding: '8px', outline: 'none' }}
              />
              <button className="btn-primary" onClick={handleListInsert}>
                <Plus size={16} /> Append
              </button>
            </div>
          )}

          {/* Hash Map Form */}
          {dsType === 'hashmap' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <input
                type="text"
                placeholder="Key (e.g. apple)"
                value={inputKey}
                onChange={(e) => setInputKey(e.target.value)}
                style={{ background: 'var(--bg-tertiary)', border: '1px solid var(--glass-border)', color: 'var(--text-primary)', borderRadius: '6px', padding: '8px', outline: 'none' }}
              />
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="number"
                  placeholder="Value"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  style={{ flexGrow: 1, background: 'var(--bg-tertiary)', border: '1px solid var(--glass-border)', color: 'var(--text-primary)', borderRadius: '6px', padding: '8px', outline: 'none' }}
                />
                <button className="btn-primary" onClick={handleHashInsert} style={{ padding: '8px 12px' }}>
                  <Plus size={16} /> Set
                </button>
              </div>
            </div>
          )}

          {/* Graph Form */}
          {dsType === 'graph' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="text"
                  placeholder="Node (e.g. D)"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  style={{ flexGrow: 1, background: 'var(--bg-tertiary)', border: '1px solid var(--glass-border)', color: 'var(--text-primary)', borderRadius: '6px', padding: '8px', outline: 'none' }}
                />
                <button className="btn-secondary" onClick={handleGraphAddNode}>
                  + Node
                </button>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="text"
                  placeholder="From"
                  value={inputKey}
                  onChange={(e) => setInputKey(e.target.value)}
                  style={{ width: '45%', background: 'var(--bg-tertiary)', border: '1px solid var(--glass-border)', color: 'var(--text-primary)', borderRadius: '6px', padding: '8px', outline: 'none' }}
                />
                <input
                  type="text"
                  placeholder="To"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  style={{ width: '45%', background: 'var(--bg-tertiary)', border: '1px solid var(--glass-border)', color: 'var(--text-primary)', borderRadius: '6px', padding: '8px', outline: 'none' }}
                />
                <button className="btn-primary" onClick={handleGraphAddEdge} style={{ padding: '8px 12px' }}>
                  Link
                </button>
              </div>
            </div>
          )}
        </div>

        {/* State snapshot undo-redo / JSON exports */}
        <hr style={{ borderColor: 'var(--glass-border)' }} />
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <button className="btn-secondary" style={{ padding: '6px 12px', flexGrow: 1, marginRight: '4px' }} onClick={handleUndo} disabled={undoStack.length === 0}>
              <Undo size={14} /> Undo
            </button>
            <button className="btn-secondary" style={{ padding: '6px 12px', flexGrow: 1, marginLeft: '4px' }} onClick={handleRedo} disabled={redoStack.length === 0}>
              <Redo size={14} /> Redo
            </button>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
            <button className="btn-secondary" style={{ padding: '6px 10px', flexGrow: 1, fontSize: '12px' }} onClick={handleExportJSON}>
              <Download size={12} /> Export JSON
            </button>
            <label className="btn-secondary" style={{ padding: '6px 10px', flexGrow: 1, fontSize: '12px', display: 'inline-flex', justifyContent: 'center', cursor: 'pointer' }}>
              <Upload size={12} /> Import JSON
              <input type="file" accept=".json" onChange={handleImportJSON} style={{ display: 'none' }} />
            </label>
          </div>
        </div>
      </div>

      {/* Playgrounds Display Area */}
      <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', background: '#0a0b10', position: 'relative' }}>
        
        {/* Playback debug controls (if steps exist) */}
        {steps.length > 0 && (
          <div className="glass-panel" style={{ position: 'absolute', bottom: '24px', left: '24px', right: '24px', padding: '12px 16px', zIndex: 10, display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '12px', color: 'var(--accent-cyan)', fontWeight: 600 }}>
                Step {stepIdx + 1} of {steps.length}
              </span>
              <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                {activeStep?.explanation}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <button className="btn-secondary" style={{ padding: '4px 8px' }} onClick={() => setStepIdx(0)}>
                <RotateCcw size={12} />
              </button>
              <button className="btn-secondary" style={{ padding: '4px 8px' }} onClick={() => setStepIdx(p => Math.max(0, p - 1))}>
                <ChevronLeft size={12} />
              </button>
              <button className="btn-primary" style={{ padding: '4px 12px' }} onClick={() => setIsPlaying(!isPlaying)}>
                {isPlaying ? <Pause size={12} /> : <Play size={12} />}
              </button>
              <button className="btn-secondary" style={{ padding: '4px 8px' }} onClick={() => setStepIdx(p => Math.min(steps.length - 1, p + 1))}>
                <ChevronRight size={12} />
              </button>
              <input
                type="range"
                min={0}
                max={steps.length - 1}
                value={stepIdx}
                onChange={(e) => setStepIdx(Number(e.target.value))}
                style={{ flexGrow: 1, height: '4px', background: 'var(--bg-tertiary)', outline: 'none' }}
              />
            </div>
          </div>
        )}

        {/* Custom graphics rendering */}
        <div style={{ width: '100%', height: '100%', overflow: 'hidden' }}>
          
          {/* Array View */}
          {dsType === 'array' && (
            <div style={{ height: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '12px', flexWrap: 'wrap', padding: '40px' }}>
              {arrayData.map((val, idx) => {
                const isHighlight = activeStep?.highlightedIndices.includes(idx);
                return (
                  <motion.div
                    layout
                    key={idx}
                    style={{
                      width: '60px',
                      height: '60px',
                      borderRadius: '8px',
                      background: isHighlight ? 'rgba(0, 242, 254, 0.15)' : 'var(--bg-secondary)',
                      border: isHighlight ? '2px solid var(--accent-cyan)' : '1px solid var(--glass-border)',
                      color: 'var(--text-primary)',
                      display: 'flex',
                      justifyContent: 'center',
                      alignItems: 'center',
                      fontWeight: 'bold',
                      fontSize: '16px',
                      boxShadow: isHighlight ? '0 0 10px var(--accent-cyan-glow)' : 'none'
                    }}
                  >
                    {val}
                  </motion.div>
                );
              })}
            </div>
          )}

          {/* Linked List View */}
          {dsType === 'linkedlist' && (
            <div style={{ height: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '30px', padding: '40px', overflowX: 'auto' }}>
              {listData.map((node, idx) => {
                const isNodeActive = activeStep?.activeNodes.includes(node.id);
                return (
                  <React.Fragment key={node.id}>
                    <div
                      style={{
                        width: '70px',
                        height: '50px',
                        borderRadius: '6px',
                        background: isNodeActive ? 'rgba(0,242,254,0.15)' : 'var(--bg-secondary)',
                        border: isNodeActive ? '2px solid var(--accent-cyan)' : '1px solid var(--glass-border)',
                        display: 'flex',
                        flexDirection: 'column',
                        overflow: 'hidden'
                      }}
                    >
                      <div style={{ flexGrow: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', fontWeight: 'bold', borderBottom: '1px solid var(--glass-border)' }}>
                        {node.val}
                      </div>
                      <div style={{ height: '15px', background: 'var(--bg-tertiary)', fontSize: '9px', textAlign: 'center', color: 'var(--text-muted)' }}>
                        next: {node.nextId ? '*' : 'null'}
                      </div>
                    </div>
                    {node.nextId && (
                      <div style={{ color: 'var(--accent-cyan)', fontWeight: 'bold', fontSize: '18px' }}>
                        &rarr;
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          )}

          {/* BST Visualizer SVG */}
          {dsType === 'bst' && (
            <svg
              ref={svgRef}
              width="100%"
              height="100%"
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onWheel={handleWheel}
            >
              <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
                {layoutBSTNodes.map(node => {
                  if (!node.parentId) return null;
                  const parent = layoutBSTNodes.find(n => n.id === node.parentId);
                  if (!parent) return null;
                  return (
                    <line
                      key={`edge-${parent.id}-${node.id}`}
                      x1={parent.x}
                      y1={parent.y}
                      x2={node.x}
                      y2={node.y}
                      stroke="var(--glass-border)"
                      strokeWidth="1.5"
                    />
                  );
                })}
                {layoutBSTNodes.map(node => {
                  const isNodeActive = activeStep?.activeNodes.includes(node.id);
                  return (
                    <g key={node.id} transform={`translate(${node.x}, ${node.y})`}>
                      <circle
                        r="18"
                        fill={isNodeActive ? 'rgba(0,242,254,0.15)' : '#1a1c29'}
                        stroke={isNodeActive ? 'var(--accent-cyan)' : 'var(--glass-border)'}
                        strokeWidth="2"
                      />
                      <text textAnchor="middle" dy=".3em" fill="var(--text-primary)" fontSize="12" fontWeight="bold">
                        {node.val}
                      </text>
                    </g>
                  );
                })}
              </g>
            </svg>
          )}

          {/* HashMap Buckets View */}
          {dsType === 'hashmap' && (
            <div style={{ height: '100%', padding: '40px', display: 'flex', flexDirection: 'column', gap: '16px', justifyContent: 'center' }}>
              {Object.entries(hashData).map(([bucketIdx, bucketList]) => {
                const isBucketActive = activeStep?.activeNodes.includes(`bucket-${bucketIdx}`);
                return (
                  <div key={bucketIdx} style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                    {/* Bucket Slot */}
                    <div
                      style={{
                        width: '100px',
                        height: '45px',
                        background: isBucketActive ? 'rgba(0,242,254,0.15)' : 'var(--bg-secondary)',
                        border: isBucketActive ? '2px solid var(--accent-cyan)' : '1px solid var(--glass-border)',
                        borderRadius: '6px',
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                        fontSize: '13px',
                        fontWeight: 'bold',
                        color: 'var(--text-secondary)'
                      }}
                    >
                      Bucket {bucketIdx}
                    </div>

                    <div style={{ color: 'var(--text-muted)' }}>&rarr;</div>

                    {/* Nodes in Collision Chain */}
                    <div style={{ display: 'flex', gap: '12px' }}>
                      {bucketList.length === 0 ? (
                        <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontStyle: 'italic' }}>null</span>
                      ) : (
                        bucketList.map((pair, pIdx) => {
                          const isPairActive = activeStep?.activeNodes.includes(`cell-${bucketIdx}-${pIdx}`);
                          return (
                            <div
                              key={pIdx}
                              style={{
                                padding: '8px 12px',
                                background: isPairActive ? 'rgba(16,185,129,0.15)' : 'var(--bg-tertiary)',
                                border: isPairActive ? '1px solid var(--accent-green)' : '1px solid var(--glass-border)',
                                borderRadius: '4px',
                                display: 'flex',
                                gap: '8px',
                                fontSize: '13px'
                              }}
                            >
                              <span style={{ color: 'var(--accent-cyan)', fontWeight: 'bold' }}>{pair.key}:</span>
                              <span style={{ color: 'var(--text-primary)' }}>{pair.val}</span>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Graph View */}
          {dsType === 'graph' && (
            <svg
              ref={svgRef}
              width="100%"
              height="100%"
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onWheel={handleWheel}
            >
              <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
                {graphEdges.map((edge, idx) => {
                  const fromNode = graphNodes.find(n => n.id === edge.from);
                  const toNode = graphNodes.find(n => n.id === edge.to);
                  if (!fromNode || !toNode) return null;
                  return (
                    <line
                      key={idx}
                      x1={fromNode.x}
                      y1={fromNode.y}
                      x2={toNode.x}
                      y2={toNode.y}
                      stroke="var(--glass-border)"
                      strokeWidth="2"
                    />
                  );
                })}
                {graphNodes.map(node => (
                  <g
                    key={node.id}
                    transform={`translate(${node.x}, ${node.y})`}
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      setDraggedNodeId(node.id);
                    }}
                    style={{ cursor: 'pointer' }}
                  >
                    <circle r="18" fill="#1a1c29" stroke="var(--accent-cyan)" strokeWidth="2" />
                    <text textAnchor="middle" dy=".3em" fill="var(--text-primary)" fontSize="11" fontWeight="bold">
                      {node.id}
                    </text>
                  </g>
                ))}
              </g>
            </svg>
          )}
        </div>
      </div>
    </div>
  );
};
export default DSPlayground;
