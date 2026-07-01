import React, { useState, useEffect } from 'react';
import { useStore } from '../../store/useStore';
import { SplitPane } from '../../components/ui/SplitPane';
import { MonacoEditor } from '../../components/editor/MonacoEditor';
import { TimelineControls } from '../../components/timeline/TimelineControls';
import { ArrayRenderer } from '../../components/visualizers/ArrayRenderer';
import { TreeRenderer } from '../../components/visualizers/TreeRenderer';
import { GraphRenderer } from '../../components/visualizers/GraphRenderer';
import { DPRenderer } from '../../components/visualizers/DPRenderer';
import { instrumentCode } from '../../core/execution/instrumenter';
import { executeCode } from '../../core/execution/runner';
import { Play, BookOpen, FileText, ChevronRight, Bookmark, Check } from 'lucide-react';

export const ProblemWorkspace: React.FC = () => {
  const {
    activeProblem,
    editorCode,
    customInput,
    setCustomInput,
    timelineSteps,
    currentStepIndex,
    setTimeline,
    setActiveProblem
  } = useStore();

  const [activeTab, setActiveTab] = useState<'description' | 'notes' | 'hints'>('description');
  const [noteContent, setNoteContent] = useState('');
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [consoleLogs, setConsoleLogs] = useState<string[]>([]);
  const [isSavingNote, setIsSavingNote] = useState(false);

  // Load problem note and bookmark status on mount
  useEffect(() => {
    if (!activeProblem) return;
    
    // Notes fetch
    fetch(`http://localhost:5000/api/notes/${activeProblem.id}`)
      .then(res => res.json())
      .then(data => setNoteContent(data.content || ''));

    // Bookmarks fetch
    fetch('http://localhost:5000/api/bookmarks')
      .then(res => res.json())
      .then((list: string[]) => setIsBookmarked(list.includes(activeProblem.id)));
  }, [activeProblem]);

  // Autosave notes on blur or change with debounce
  const handleNoteBlur = async () => {
    if (!activeProblem) return;
    setIsSavingNote(true);
    try {
      await fetch(`http://localhost:5000/api/notes/${activeProblem.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: noteContent })
      });
    } catch (e) {
      console.error(e);
    } finally {
      setIsSavingNote(false);
    }
  };

  const toggleBookmark = async () => {
    if (!activeProblem) return;
    try {
      const res = await fetch(`http://localhost:5000/api/bookmarks/${activeProblem.id}`, {
        method: 'POST'
      });
      if (res.ok) {
        const list = await res.json();
        setIsBookmarked(list.includes(activeProblem.id));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleRunExecution = async () => {
    if (!activeProblem) return;
    setConsoleLogs(['Compiling and instrumenting code...', 'Generating execution timeline...']);

    try {
      // 1. Instrument user code
      const instrumented = instrumentCode(editorCode);

      // 2. Parse arguments from custom input box
      let parsedArgs: any[] = [];
      try {
        parsedArgs = JSON.parse(customInput);
        if (!Array.isArray(parsedArgs)) {
          parsedArgs = [parsedArgs];
        }
      } catch (err) {
        throw new Error('Test Input parameters must be a valid JSON array matching the function arguments (e.g. [[1, 2, 3], 5])');
      }

      // 3. Execute instrumented sandbox
      const result = executeCode(instrumented, parsedArgs);

      // 4. Save timeline state
      setTimeline(result.steps, result.returnValue, result.error);

      if (result.error) {
        setConsoleLogs(prev => [
          ...prev,
          `❌ Execution failed: ${result.error}`,
          `Recorded ${result.steps.length} steps before crash.`
        ]);
        // Submit failed run history
        await submitHistory('Failed');
      } else {
        setConsoleLogs(prev => [
          ...prev,
          `✅ Execution finished successfully!`,
          `Recorded ${result.steps.length} execution timeline steps.`,
          `Return value: ${JSON.stringify(result.returnValue)}`
        ]);
        await submitHistory('Accepted');
      }
    } catch (err: any) {
      setConsoleLogs(prev => [...prev, `❌ Compilation error: ${err.message || String(err)}`]);
      setTimeline([], null, err.message || String(err));
    }
  };

  const submitHistory = async (status: 'Accepted' | 'Failed') => {
    if (!activeProblem) return;
    try {
      await fetch('http://localhost:5000/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          problemId: activeProblem.id,
          code: editorCode,
          language: 'javascript',
          status
        })
      });
    } catch (e) {
      console.error(e);
    }
  };

  if (!activeProblem) return null;

  const currentStep = timelineSteps[currentStepIndex] || null;
  const activeLine = currentStep ? currentStep.line : 0;

  // Determine appropriate renderer based on problem category
  const renderVisualizer = () => {
    const cat = activeProblem.category.toLowerCase();
    if (cat.includes('binary search') || cat.includes('pointer') || cat.includes('window')) {
      return <ArrayRenderer step={currentStep} />;
    }
    if (cat.includes('tree')) {
      return <TreeRenderer step={currentStep} />;
    }
    if (cat.includes('graph')) {
      return <GraphRenderer step={currentStep} />;
    }
    if (cat.includes('dp') || cat.includes('programming')) {
      return <DPRenderer step={currentStep} />;
    }
    return <ArrayRenderer step={currentStep} />; // Fallback
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: 'calc(100vh - 56px)' }}>
      {/* Workspace Subheader navbar */}
      <div className="glass-panel" style={{ height: '48px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 16px', borderBottom: '1px solid var(--glass-border)', zIndex: 5, borderRadius: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button className="btn-secondary" style={{ padding: '4px 8px', fontSize: '12px' }} onClick={() => setActiveProblem(null)}>
            &larr; Back to Problems
          </button>
          <span style={{ fontSize: '14px', fontWeight: 'bold' }}>{activeProblem.title}</span>
          <span style={{
            fontSize: '11px',
            padding: '2px 8px',
            borderRadius: '12px',
            background: activeProblem.difficulty === 'Easy' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)',
            color: activeProblem.difficulty === 'Easy' ? 'var(--accent-green)' : 'var(--accent-orange)'
          }}>{activeProblem.difficulty}</span>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn-secondary" style={{ padding: '6px 12px' }} onClick={toggleBookmark}>
            <Bookmark size={14} fill={isBookmarked ? 'var(--accent-cyan)' : 'none'} color={isBookmarked ? 'var(--accent-cyan)' : 'currentColor'} />
            {isBookmarked ? 'Bookmarked' : 'Bookmark'}
          </button>
          <button className="btn-primary" style={{ padding: '6px 16px' }} onClick={handleRunExecution}>
            <Play size={14} /> Run Code
          </button>
        </div>
      </div>

      {/* Main Resizable split layout */}
      <div style={{ flexGrow: 1, position: 'relative' }}>
        <SplitPane direction="horizontal" initialSizes={[30, 35, 35]} minSizes={[250, 300, 300]}>
          
          {/* Left panel: Info Tabs */}
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%', borderRight: '1px solid var(--glass-border)', background: '#12131e' }}>
            <div style={{ display: 'flex', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--glass-border)' }}>
              {(['description', 'notes', 'hints'] as const).map(tab => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  style={{
                    flexGrow: 1,
                    padding: '10px',
                    background: activeTab === tab ? '#12131e' : 'transparent',
                    border: 'none',
                    color: activeTab === tab ? 'var(--accent-cyan)' : 'var(--text-secondary)',
                    fontWeight: activeTab === tab ? 'bold' : 'normal',
                    cursor: 'pointer',
                    fontSize: '13px',
                    borderBottom: activeTab === tab ? '2px solid var(--accent-cyan)' : 'none'
                  }}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </button>
              ))}
            </div>

            <div style={{ flexGrow: 1, padding: '16px', overflowY: 'auto' }}>
              {activeTab === 'description' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '14px', lineHeight: '1.6' }}>
                  <p style={{ color: 'var(--text-primary)' }}>{activeProblem.description}</p>
                  <div>
                    <h5 style={{ fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>Constraints:</h5>
                    <ul style={{ paddingLeft: '20px', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      {activeProblem.constraints.map((c, i) => <li key={i}>{c}</li>)}
                    </ul>
                  </div>
                  <div>
                    <h5 style={{ fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>Complexity Target:</h5>
                    <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                      Time: <span style={{ color: 'var(--accent-cyan)', fontWeight: 'bold' }}>{activeProblem.timeComplexity}</span> | Space: <span style={{ color: 'var(--accent-cyan)', fontWeight: 'bold' }}>{activeProblem.spaceComplexity}</span>
                    </div>
                  </div>
                  <div>
                    <h5 style={{ fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>Example Input:</h5>
                    <pre style={{ background: 'var(--bg-tertiary)', padding: '8px', borderRadius: '6px', fontSize: '12px' }}>{activeProblem.inputExample}</pre>
                  </div>
                </div>
              )}

              {activeTab === 'notes' && (
                <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Notes auto-save on typing clickaway.</span>
                    {isSavingNote && <span style={{ fontSize: '11px', color: 'var(--accent-cyan)' }}>Saving...</span>}
                  </div>
                  <textarea
                    value={noteContent}
                    onChange={(e) => setNoteContent(e.target.value)}
                    onBlur={handleNoteBlur}
                    placeholder="Write your notes or solution intuition here (Markdown supported)..."
                    style={{
                      flexGrow: 1,
                      width: '100%',
                      background: 'var(--bg-tertiary)',
                      border: '1px solid var(--glass-border)',
                      borderRadius: '8px',
                      color: 'var(--text-primary)',
                      padding: '12px',
                      fontFamily: 'monospace',
                      fontSize: '13px',
                      outline: 'none',
                      resize: 'none'
                    }}
                  />
                </div>
              )}

              {activeTab === 'hints' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {activeProblem.hints.map((hint, i) => (
                    <div key={i} className="glass-card" style={{ padding: '12px', borderRadius: '8px', borderLeft: '3px solid var(--accent-orange)' }}>
                      <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--accent-orange)' }}>Hint {i + 1}</span>
                      <p style={{ fontSize: '13px', marginTop: '4px', color: 'var(--text-secondary)' }}>{hint}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Test Input parameters */}
            <div style={{ padding: '16px', borderTop: '1px solid var(--glass-border)', background: 'var(--bg-secondary)' }}>
              <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>TEST PARAMETERS (JSON Array)</label>
              <input
                type="text"
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                style={{ width: '100%', background: 'var(--bg-tertiary)', border: '1px solid var(--glass-border)', borderRadius: '6px', padding: '8px', color: 'var(--text-primary)', outline: 'none', marginTop: '6px', fontFamily: 'monospace', fontSize: '13px' }}
              />
            </div>
          </div>

          {/* Middle panel: Monaco Code Editor */}
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%', borderRight: '1px solid var(--glass-border)' }}>
            <div style={{ flexGrow: 1 }}>
              <MonacoEditor activeLine={activeLine} />
            </div>
            {/* Console Log Panel */}
            <div style={{ height: '140px', background: '#0e0f17', borderTop: '1px solid var(--glass-border)', display: 'flex', flexDirection: 'column' }}>
              <div style={{ background: 'var(--bg-secondary)', padding: '4px 12px', fontSize: '11px', color: 'var(--text-muted)', fontWeight: 'bold', borderBottom: '1px solid var(--glass-border)' }}>
                CONSOLE LOGS
              </div>
              <div style={{ flexGrow: 1, padding: '8px 12px', overflowY: 'auto', fontFamily: 'monospace', fontSize: '12px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {consoleLogs.map((log, i) => (
                  <div key={i} style={{ color: log.includes('❌') ? 'var(--accent-red)' : log.includes('✅') ? 'var(--accent-green)' : 'var(--text-secondary)' }}>
                    {log}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right panel: Visualization Canvas & Timeline player */}
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: '#0a0b10' }}>
            <div style={{ flexGrow: 1, position: 'relative', overflow: 'hidden' }}>
              {renderVisualizer()}
            </div>
            <div style={{ padding: '16px', background: 'var(--bg-secondary)', borderTop: '1px solid var(--glass-border)' }}>
              <TimelineControls />
            </div>
          </div>

        </SplitPane>
      </div>
    </div>
  );
};
export default ProblemWorkspace;
