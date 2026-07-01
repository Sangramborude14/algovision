export type TraceEventType =
  | 'READ_INDEX'
  | 'WRITE_INDEX'
  | 'COMPARE'
  | 'SWAP'
  | 'MOVE_POINTER'
  | 'CREATE_NODE'
  | 'DELETE_NODE'
  | 'PUSH_STACK'
  | 'POP_STACK'
  | 'ENQUEUE'
  | 'DEQUEUE'
  | 'ROTATE'
  | 'COLOR_NODE'
  | 'VISIT'
  | 'RETURN'
  | 'CALL'
  | 'MEMOIZE'
  | 'CACHE_HIT'
  | 'CACHE_MISS'
  | 'EXPLAIN';

export interface TraceEvent {
  type: TraceEventType;
  line: number;
  explanation: string;
  details: Record<string, any>;
}

export interface CallStackFrame {
  name: string;
  args: Record<string, any>;
  line: number;
}

export interface ExecutionStep {
  index: number;
  line: number;
  event: TraceEvent | null;
  variables: Record<string, any>;
  callStack: CallStackFrame[];
  explanation: string;
  // Metadata for rendering updates
  highlights: {
    indices: Record<string, number[]>; // arrayName -> indices
    pointers: Record<string, number>;  // pointerName -> index
    nodes: string[];                    // Node IDs visited/selected
    edges: string[];                    // Edge IDs visited/selected
    matrixCells: { row: number; col: number; state: 'read' | 'write' | 'active' }[];
  };
}
