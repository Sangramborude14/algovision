import React, { useRef, useEffect } from 'react';
import Editor, { type Monaco } from '@monaco-editor/react';
import { useStore } from '../../store/useStore';

interface MonacoEditorProps {
  activeLine?: number;
}

export const MonacoEditor: React.FC<MonacoEditorProps> = ({ activeLine }) => {
  const { editorLanguage, editorCode, setEditorCode, theme } = useStore();
  const editorRef = useRef<any>(null);
  const monacoRef = useRef<Monaco | null>(null);
  const decorationsRef = useRef<string[]>([]);

  const handleEditorDidMount = (editor: any, monaco: Monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;

    // Define custom editor theme aligning with obsidian styles
    monaco.editor.defineTheme('obsidian-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '6272a4', fontStyle: 'italic' },
        { token: 'keyword', foreground: 'ff79c6' },
        { token: 'number', foreground: 'bd93f9' },
        { token: 'string', foreground: 'f1fa8c' },
        { token: 'type', foreground: '8be9fd', fontStyle: 'italic' },
        { token: 'function', foreground: '50fa7b' },
      ],
      colors: {
        'editor.background': '#12131e',
        'editor.lineHighlightBackground': '#1a1c29',
        'editor.lineHighlightBorder': '#00000000',
        'editorLineNumber.foreground': '#64748b',
        'editorLineNumber.activeForeground': '#00f2fe',
        'editor.selectionBackground': '#3b82f644',
      }
    });

    monaco.editor.setTheme('obsidian-dark');
  };

  useEffect(() => {
    if (monacoRef.current) {
      monacoRef.current.editor.setTheme(
        theme === 'dark' ? 'obsidian-dark' : 'vs'
      );
    }
  }, [theme]);

  // Apply line decorations for debugging
  useEffect(() => {
    if (!editorRef.current || !monacoRef.current) return;
    const monaco = monacoRef.current;
    const editor = editorRef.current;

    let newDecorations: any[] = [];
    if (activeLine && activeLine > 0) {
      newDecorations = [
        {
          range: new monaco.Range(activeLine, 1, activeLine, 1),
          options: {
            isWholeLine: true,
            className: 'active-execution-line',
            glyphMarginClassName: 'active-execution-glyph'
          }
        }
      ];
      editor.revealLineInCenterIfOutsideViewport(activeLine);
    }

    decorationsRef.current = editor.deltaDecorations(
      decorationsRef.current,
      newDecorations
    );
  }, [activeLine]);

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column' }}>
      <style>{`
        .active-execution-line {
          background: rgba(0, 242, 254, 0.12) !important;
          border-left: 3px solid var(--accent-cyan);
        }
        .active-execution-glyph {
          background: var(--accent-cyan);
          border-radius: 50%;
        }
      `}</style>
      <div style={{ flexGrow: 1, position: 'relative' }}>
        <Editor
          height="100%"
          language={editorLanguage}
          value={editorCode}
          onChange={(val) => setEditorCode(val || '')}
          onMount={handleEditorDidMount}
          options={{
            minimap: { enabled: false },
            fontSize: 14,
            lineHeight: 20,
            fontFamily: "'Fira Code', 'Courier New', monospace",
            automaticLayout: true,
            padding: { top: 12, bottom: 12 },
            cursorBlinking: 'smooth',
            scrollbar: {
              verticalScrollbarSize: 8,
              horizontalScrollbarSize: 8,
            }
          }}
        />
      </div>
    </div>
  );
};
export default MonacoEditor;
