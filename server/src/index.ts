import express from 'express';
import cors from 'cors';
import { Database } from './db';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '10mb' })); // Support larger whiteboard images/JSON

// Initialize Database
Database.init();

// API Routes

// 1. Problems
app.get('/api/problems', (req, res) => {
  res.json(Database.getProblems());
});

app.get('/api/problems/:id', (req, res) => {
  const problem = Database.getProblemById(req.params.id);
  if (problem) {
    res.json(problem);
  } else {
    res.status(404).json({ error: 'Problem not found' });
  }
});

// 2. Bookmarks
app.get('/api/bookmarks', (req, res) => {
  res.json(Database.getBookmarks());
});

app.post('/api/bookmarks/:id', (req, res) => {
  const bookmarks = Database.toggleBookmark(req.params.id);
  res.json(bookmarks);
});

// 3. Notes
app.get('/api/notes/:id', (req, res) => {
  const notes = Database.getNotes();
  res.json({ content: notes[req.params.id] || '' });
});

app.post('/api/notes/:id', (req, res) => {
  const { content } = req.body;
  Database.saveNote(req.params.id, content || '');
  res.json({ success: true });
});

// 4. Whiteboards
app.get('/api/whiteboards', (req, res) => {
  res.json(Database.getWhiteboards());
});

app.post('/api/whiteboards', (req, res) => {
  const { id, title, elements } = req.body;
  if (!id || !title) {
    res.status(400).json({ error: 'Missing id or title' });
    return;
  }
  const whiteboard = Database.saveWhiteboard({
    id,
    title,
    elements: elements || [],
    updatedAt: new Date().toISOString()
  });
  res.json(whiteboard);
});

app.delete('/api/whiteboards/:id', (req, res) => {
  Database.deleteWhiteboard(req.params.id);
  res.json({ success: true });
});

// 5. Submissions
app.get('/api/submissions', (req, res) => {
  res.json(Database.getSubmissions());
});

app.post('/api/submissions', (req, res) => {
  const { problemId, code, language, status } = req.body;
  if (!problemId || !code || !language) {
    res.status(400).json({ error: 'Missing required submission fields' });
    return;
  }
  const submission = Database.addSubmission({
    id: Math.random().toString(36).substr(2, 9),
    problemId,
    code,
    language,
    status: status || 'Accepted',
    timestamp: new Date().toISOString()
  });
  res.json(submission);
});

// Start Server
app.listen(PORT, () => {
  console.log(`AlgoVision Express Server running on port ${PORT}`);
});
