import React, { useState, useEffect } from 'react';
import { useStore, type ActivePage } from '../../store/useStore';
import { Home, Play, PenTool, History, Heart, Sun, Moon, Sidebar, Award } from 'lucide-react';
import { ProblemBrowser } from '../../features/problems/ProblemBrowser';
import { ProblemWorkspace } from '../../features/problems/ProblemWorkspace';
import { DSPlayground } from '../../features/playground/DSPlayground';
import { WhiteboardCanvas } from '../whiteboard/WhiteboardCanvas';

export const AppShell: React.FC = () => {
  const {
    theme,
    setTheme,
    activePage,
    setActivePage,
    sidebarOpen,
    setSidebarOpen,
    activeProblem,
    setActiveProblem
  } = useStore();

  const [submissions, setSubmissions] = useState<any[]>([]);

  // Fetch submissions when mounting history page
  useEffect(() => {
    if (activePage === 'history') {
      fetch('http://localhost:5000/api/submissions')
        .then(res => res.json())
        .then(data => setSubmissions(data))
        .catch(e => console.error(e));
    }
  }, [activePage]);

  const navItems = [
    { page: 'home' as ActivePage, label: 'Problems', icon: <Home size={18} /> },
    { page: 'playground' as ActivePage, label: 'DS Playground', icon: <Play size={18} /> },
    { page: 'whiteboard' as ActivePage, label: 'Whiteboard', icon: <PenTool size={18} /> },
    { page: 'bookmarks' as ActivePage, label: 'Bookmarks', icon: <Heart size={18} /> },
    { page: 'history' as ActivePage, label: 'History', icon: <History size={18} /> }
  ];

  const handleNavigate = (page: ActivePage) => {
    setActiveProblem(null);
    setActivePage(page);
  };

  return (
    <div style={{ display: 'flex', width: '100vw', height: '100vh', overflow: 'hidden', background: 'var(--bg-primary)', color: 'var(--text-primary)' }}>
      
      {/* Sidebar navigation panel */}
      {sidebarOpen && (
        <div className="glass-panel" style={{ width: '220px', borderRight: '1px solid var(--glass-border)', display: 'flex', flexDirection: 'column', height: '100%', zIndex: 10, flexShrink: 0, borderRadius: 0 }}>
          {/* Logo */}
          <div style={{ height: '56px', display: 'flex', alignItems: 'center', padding: '0 20px', gap: '8px', borderBottom: '1px solid var(--glass-border)' }}>
            <Award size={20} color="var(--accent-cyan)" />
            <span style={{ fontWeight: 800, fontSize: '18px', background: 'linear-gradient(135deg, #00f2fe, #a855f7)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              AlgoVision
            </span>
          </div>

          {/* Navigation Links */}
          <div style={{ flexGrow: 1, padding: '16px 8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {navItems.map(item => {
              const isActive = activePage === item.page && !activeProblem;
              return (
                <button
                  key={item.page}
                  onClick={() => handleNavigate(item.page)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    width: '100%',
                    padding: '10px 16px',
                    borderRadius: '8px',
                    border: 'none',
                    background: isActive ? 'var(--accent-cyan-glow)' : 'transparent',
                    color: isActive ? 'var(--accent-cyan)' : 'var(--text-secondary)',
                    fontWeight: isActive ? 700 : 500,
                    fontSize: '14px',
                    cursor: 'pointer',
                    transition: 'var(--transition-smooth)'
                  }}
                  className={!isActive ? 'glass-card' : ''}
                >
                  {item.icon}
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Bottom Settings / Theme toggles */}
          <div style={{ padding: '16px', borderTop: '1px solid var(--glass-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>v1.0.0</span>
          </div>
        </div>
      )}

      {/* Main page content layout container */}
      <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
        
        {/* Header toolbar */}
        <div className="glass-panel" style={{ height: '56px', display: 'flex', alignItems: 'center', padding: '0 20px', justifyContent: 'space-between', borderBottom: '1px solid var(--glass-border)', flexShrink: 0, borderRadius: 0 }}>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
          >
            <Sidebar size={18} />
          </button>
          
          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
            Status: <span style={{ color: 'var(--accent-green)', fontWeight: 'bold' }}>Sandbox Ready</span>
          </div>
        </div>

        {/* Workspace views router */}
        <div style={{ flexGrow: 1, overflow: 'hidden' }}>
          {activeProblem ? (
            <ProblemWorkspace />
          ) : (
            <>
              {activePage === 'home' && <ProblemBrowser />}
              {activePage === 'playground' && <DSPlayground />}
              {activePage === 'whiteboard' && <WhiteboardCanvas />}
              
              {activePage === 'bookmarks' && (
                <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                  <div style={{ padding: '24px 32px 0 32px' }}>
                    <h2 style={{ fontSize: '24px', fontWeight: 800 }}>My Bookmarks</h2>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '4px' }}>Problems you have saved for learning</p>
                  </div>
                  <ProblemBrowser />
                </div>
              )}

              {activePage === 'history' && (
                <div style={{ padding: '32px', maxWidth: '1000px', margin: '0 auto', overflowY: 'auto', height: '100%' }}>
                  <h2 style={{ fontSize: '24px', fontWeight: 800, marginBottom: '6px' }}>Execution History</h2>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '24px' }}>Track your algorithm runs and submissions</p>
                  
                  {submissions.length === 0 ? (
                    <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
                      No submissions logged yet. Open a problem and run code to populate!
                    </div>
                  ) : (
                    <div className="glass-panel" style={{ overflow: 'hidden' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
                        <thead>
                          <tr style={{ background: 'var(--bg-secondary)', borderBottom: '1px solid var(--glass-border)', color: 'var(--text-muted)' }}>
                            <th style={{ padding: '12px 16px' }}>Problem</th>
                            <th style={{ padding: '12px 16px' }}>Language</th>
                            <th style={{ padding: '12px 16px' }}>Status</th>
                            <th style={{ padding: '12px 16px' }}>Timestamp</th>
                          </tr>
                        </thead>
                        <tbody>
                          {submissions.map((sub: any) => (
                            <tr key={sub.id} style={{ borderBottom: '1px solid var(--glass-border)' }}>
                              <td style={{ padding: '16px', fontWeight: 'bold' }}>{sub.problemId.replace('-', ' ').toUpperCase()}</td>
                              <td style={{ padding: '16px', color: 'var(--text-secondary)' }}>{sub.language}</td>
                              <td style={{ padding: '16px', fontWeight: 'bold', color: sub.status === 'Accepted' ? 'var(--accent-green)' : 'var(--accent-red)' }}>{sub.status}</td>
                              <td style={{ padding: '16px', color: 'var(--text-muted)' }}>{new Date(sub.timestamp).toLocaleString()}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
export default AppShell;
