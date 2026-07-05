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

export interface Problem {
  id: string;
  title: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  category: string;
  description: string;
  constraints: string[];
  inputExample: string;
  outputExample: string;
  timeComplexity: string;
  spaceComplexity: string;
  hints: string[];
  starterCode: Record<string, string>;
  solutionCode: string; // The instrumentable JS solution
}

export interface Note {
  problemId: string;
  content: string;
  updatedAt: string;
}

export interface Whiteboard {
  id: string;
  title: string;
  elements: any[];
  updatedAt: string;
}

export interface Submission {
  id: string;
  problemId: string;
  code: string;
  language: string;
  status: 'Accepted' | 'Failed';
  timestamp: string;
}
