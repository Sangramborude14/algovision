import { create } from 'zustand';
import { ExecutionStep } from '../core/execution/types';
import { Problem } from '../../server/src/db';

export type ActivePage = 'home' | 'visualizer' | 'playground' | 'whiteboard' | 'bookmarks' | 'history';

interface StoreState {
  // Theme & UI Pages
  theme: 'dark' | 'light';
  activePage: ActivePage;
  sidebarOpen: boolean;
  setTheme: (theme: 'dark' | 'light') => void;
  setActivePage: (page: ActivePage) => void;
  setSidebarOpen: (open: boolean) => void;

  // Problem & Editor State
  problems: Problem[];
  activeProblem: Problem | null;
  editorLanguage: string;
  editorCode: string;
  customInput: string; // JSON input parameter string
  setProblems: (problems: Problem[]) => void;
  setActiveProblem: (problem: Problem | null) => void;
  setEditorLanguage: (lang: string) => void;
  setEditorCode: (code: string) => void;
  setCustomInput: (input: string) => void;

  // Execution Engine & Debugger Timeline
  timelineSteps: ExecutionStep[];
  currentStepIndex: number;
  isPlaying: boolean;
  playbackSpeed: number; // Interval in ms
  returnValue: any;
  executionError: string | null;
  
  setTimeline: (steps: ExecutionStep[], returnValue: any, error: string | null) => void;
  setCurrentStepIndex: (index: number) => void;
  setIsPlaying: (playing: boolean) => void;
  setPlaybackSpeed: (speed: number) => void;
  resetTimeline: () => void;
  stepForward: () => void;
  stepBackward: () => void;

  // Playgrounds
  playgroundDS: 'array' | 'stack' | 'queue' | 'heap' | 'bst' | 'trie' | 'graph' | 'linkedlist';
  playgroundData: any;
  setPlaygroundDS: (ds: 'array' | 'stack' | 'queue' | 'heap' | 'bst' | 'trie' | 'graph' | 'linkedlist') => void;
  setPlaygroundData: (data: any) => void;

  // Whiteboard shapes
  whiteboardElements: any[];
  whiteboardTool: 'select' | 'pencil' | 'rectangle' | 'circle' | 'arrow' | 'text';
  selectedElementId: string | null;
  setWhiteboardElements: (elements: any[]) => void;
  setWhiteboardTool: (tool: 'select' | 'pencil' | 'rectangle' | 'circle' | 'arrow' | 'text') => void;
  setSelectedElementId: (id: string | null) => void;
}

export const useStore = create<StoreState>((set, get) => ({
  // Theme & UI Pages
  theme: 'dark',
  activePage: 'home',
  sidebarOpen: true,
  setTheme: (theme) => {
    set({ theme });
    const root = document.documentElement;
    if (theme === 'light') {
      root.classList.add('light-theme');
    } else {
      root.classList.remove('light-theme');
    }
  },
  setActivePage: (activePage) => set({ activePage }),
  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),

  // Problem & Editor State
  problems: [],
  activeProblem: null,
  editorLanguage: 'javascript',
  editorCode: '',
  customInput: '',
  setProblems: (problems) => set({ problems }),
  setActiveProblem: (problem) => {
    if (problem) {
      const code = problem.starterCode[get().editorLanguage] || problem.starterCode['javascript'] || '';
      // Setup default custom inputs
      let defaultInput = '[]';
      if (problem.id === 'binary-search') {
        defaultInput = '[[-1, 0, 3, 5, 9, 12], 9]';
      } else if (problem.id === 'two-sum') {
        defaultInput = '[[2, 7, 11, 15], 9]';
      } else if (problem.id === 'climbing-stairs') {
        defaultInput = '[5]';
      } else if (problem.id === 'invert-tree') {
        defaultInput = '[{"val":4,"left":{"val":2,"left":{"val":1},"right":{"val":3}},"right":{"val":7,"left":{"val":6},"right":{"val":9}}}]';
      }
      set({
        activeProblem: problem,
        editorCode: code,
        customInput: defaultInput,
        timelineSteps: [],
        currentStepIndex: 0,
        isPlaying: false,
        returnValue: null,
        executionError: null
      });
    } else {
      set({ activeProblem: null });
    }
  },
  setEditorLanguage: (editorLanguage) => {
    set({ editorLanguage });
    const problem = get().activeProblem;
    if (problem) {
      const code = problem.starterCode[editorLanguage] || '';
      set({ editorCode: code });
    }
  },
  setEditorCode: (editorCode) => set({ editorCode }),
  setCustomInput: (customInput) => set({ customInput }),

  // Execution Engine & Debugger Timeline
  timelineSteps: [],
  currentStepIndex: 0,
  isPlaying: false,
  playbackSpeed: 500,
  returnValue: null,
  executionError: null,

  setTimeline: (timelineSteps, returnValue, executionError) => set({
    timelineSteps,
    returnValue,
    executionError,
    currentStepIndex: 0,
    isPlaying: false
  }),
  setCurrentStepIndex: (currentStepIndex) => {
    const steps = get().timelineSteps;
    if (currentStepIndex >= 0 && currentStepIndex < steps.length) {
      set({ currentStepIndex });
    }
  },
  setIsPlaying: (isPlaying) => set({ isPlaying }),
  setPlaybackSpeed: (playbackSpeed) => set({ playbackSpeed }),
  resetTimeline: () => set({ currentStepIndex: 0, isPlaying: false }),
  stepForward: () => {
    const { currentStepIndex, timelineSteps } = get();
    if (currentStepIndex < timelineSteps.length - 1) {
      set({ currentStepIndex: currentStepIndex + 1 });
    } else {
      set({ isPlaying: false }); // Stop playing when reaching the end
    }
  },
  stepBackward: () => {
    const { currentStepIndex } = get();
    if (currentStepIndex > 0) {
      set({ currentStepIndex: currentStepIndex - 1 });
    }
  },

  // Playgrounds
  playgroundDS: 'array',
  playgroundData: null,
  setPlaygroundDS: (playgroundDS) => set({ playgroundDS, playgroundData: null }),
  setPlaygroundData: (playgroundData) => set({ playgroundData }),

  // Whiteboard shapes
  whiteboardElements: [],
  whiteboardTool: 'pencil',
  selectedElementId: null,
  setWhiteboardElements: (whiteboardElements) => set({ whiteboardElements }),
  setWhiteboardTool: (whiteboardTool) => set({ whiteboardTool }),
  setSelectedElementId: (selectedElementId) => set({ selectedElementId })
}));
