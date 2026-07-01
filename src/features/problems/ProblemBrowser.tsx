import React, { useState, useEffect } from 'react';
import { useStore } from '../../store/useStore';
import { Search, Filter, BookOpen, Clock, Heart, Award, ArrowUpRight } from 'lucide-react';
import { Problem } from '../../../server/src/db';

export const ProblemBrowser: React.FC = () => {
  const { problems, setProblems, setActiveProblem } = useStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [bookmarks, setBookmarks] = useState<string[]>([]);

  // Fetch problems and bookmarks from backend API on mount
  useEffect(() => {
    fetch('http://localhost:5000/api/problems')
      .then(res => res.json())
      .then(list => setProblems(list))
      .catch(e => console.error(e));

    fetch('http://localhost:5000/api/bookmarks')
      .then(res => res.json())
      .then(list => setBookmarks(list))
      .catch(e => console.error(e));
  }, [setProblems]);

  const toggleBookmark = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const res = await fetch(`http://localhost:5000/api/bookmarks/${id}`, {
        method: 'POST'
      });
      if (res.ok) {
        const list = await res.json();
        setBookmarks(list);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const categories = Array.from(new Set(problems.map(p => p.category)));

  // Filter problems based on search and tags
  const filteredProblems = problems.filter(p => {
    const matchesSearch = p.title.toLowerCase().includes(searchTerm.toLowerCase()) || p.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDifficulty = selectedDifficulty === 'all' || p.difficulty.toLowerCase() === selectedDifficulty.toLowerCase();
    const matchesCategory = selectedCategory === 'all' || p.category.toLowerCase() === selectedCategory.toLowerCase();
    return matchesSearch && matchesDifficulty && matchesCategory;
  });

  return (
    <div style={{ padding: '32px', maxWidth: '1200px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '32px', overflowY: 'auto', height: 'calc(100vh - 56px)' }}>
      {/* Banner */}
      <div className="glass-panel" style={{ padding: '40px', background: 'linear-gradient(135deg, rgba(18, 19, 30, 0.9), rgba(127, 0, 255, 0.08))', border: '1px solid var(--glass-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <h1 style={{ fontSize: '32px', fontWeight: 800, background: 'linear-gradient(135deg, #00f2fe, #a855f7)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            Interactive AlgoVisualizer
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '15px', maxWidth: '600px' }}>
            Build deep algorithm intuition. Step through code, inspect memory, and watch swaps, pivots, and memoization grids animate in real-time.
          </p>
        </div>
        <Award size={48} color="var(--accent-cyan)" style={{ opacity: 0.8 }} />
      </div>

      {/* Filter and search bar */}
      <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
        {/* Search */}
        <div style={{ position: 'relative', flexGrow: 1, minWidth: '260px' }}>
          <Search size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            placeholder="Search LeetCode problems or tags..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ width: '100%', background: 'var(--bg-secondary)', border: '1px solid var(--glass-border)', color: 'var(--text-primary)', padding: '12px 12px 12px 40px', borderRadius: '8px', fontSize: '14px', outline: 'none', transition: 'var(--transition-smooth)' }}
            className="glass-card"
          />
        </div>

        {/* Difficulty Filter */}
        <select
          value={selectedDifficulty}
          onChange={(e) => setSelectedDifficulty(e.target.value)}
          style={{ background: 'var(--bg-secondary)', border: '1px solid var(--glass-border)', borderRadius: '8px', color: 'var(--text-primary)', padding: '12px 16px', fontSize: '14px', outline: 'none', cursor: 'pointer' }}
          className="glass-card"
        >
          <option value="all">All Difficulties</option>
          <option value="easy">Easy</option>
          <option value="medium">Medium</option>
          <option value="hard">Hard</option>
        </select>

        {/* Category Filter */}
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          style={{ background: 'var(--bg-secondary)', border: '1px solid var(--glass-border)', borderRadius: '8px', color: 'var(--text-primary)', padding: '12px 16px', fontSize: '14px', outline: 'none', cursor: 'pointer' }}
          className="glass-card"
        >
          <option value="all">All Topics</option>
          {categories.map(cat => (
            <option key={cat} value={cat.toLowerCase()}>{cat}</option>
          ))}
        </select>
      </div>

      {/* Grid List */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '20px' }}>
        {filteredProblems.map((prob) => {
          const isBooked = bookmarks.includes(prob.id);
          return (
            <div
              key={prob.id}
              className="glass-panel"
              style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px', cursor: 'pointer', transition: 'var(--transition-smooth)' }}
              onClick={() => setActiveProblem(prob)}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <span style={{
                  fontSize: '11px',
                  fontWeight: 'bold',
                  padding: '2px 8px',
                  borderRadius: '12px',
                  background: prob.difficulty === 'Easy' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                  color: prob.difficulty === 'Easy' ? 'var(--accent-green)' : 'var(--accent-orange)'
                }}>
                  {prob.difficulty}
                </span>

                <button
                  onClick={(e) => toggleBookmark(prob.id, e)}
                  style={{ background: 'transparent', border: 'none', color: isBooked ? 'var(--accent-cyan)' : 'var(--text-muted)', cursor: 'pointer', transition: 'var(--transition-smooth)' }}
                >
                  <Heart size={16} fill={isBooked ? 'var(--accent-cyan)' : 'none'} />
                </button>
              </div>

              <div style={{ flexGrow: 1 }}>
                <h3 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>
                  {prob.title}
                </h3>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden', lineHeight: '1.5' }}>
                  {prob.description}
                </p>
              </div>

              <hr style={{ borderColor: 'var(--glass-border)' }} />

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', color: 'var(--text-muted)' }}>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <span>Time: <b>{prob.timeComplexity}</b></span>
                  <span>Space: <b>{prob.spaceComplexity}</b></span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '2px', color: 'var(--accent-cyan)', fontWeight: 600 }}>
                  Solve <ArrowUpRight size={14} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
export default ProblemBrowser;
