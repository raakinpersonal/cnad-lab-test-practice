require('dotenv').config();
const express = require('express');
const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());

app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'UP', uptime: process.uptime(), timestamp: new Date().toISOString() });
});

// Service 1: Members
const members = [
  { id: 1, name: 'Aisha', email: 'aisha@sp.edu.sg' },
  { id: 2, name: 'Ben', email: 'ben@sp.edu.sg' }
];

app.get('/api/members', (req, res) => {
  res.json(members);
});

app.post('/api/members', (req, res) => {
  const { name, email } = req.body;
  if (!name || !email) {
    return res.status(400).json({ error: 'Name and Email are required' });
  }
  const newMember = { id: members.length + 1, name, email, createdAt: new Date().toISOString() };
  members.push(newMember);
  res.status(201).json(newMember);
});

// Service 2: Events
const events = [
  { id: 1, title: 'Coding Night', price: 10, category: 'Tech' },
  { id: 2, title: 'Music Jam', price: 5, category: 'Arts' }
];

app.get('/api/events', (req, res) => {
  res.json(events);
});

app.get('/api/events/:id', (req, res) => {
  const event = events.find(e => e.id === req.params.id);
  if (!event) {
    return res.status(404).json({ message: 'Event not found' });
  }
  res.json(event);
});

app.post('/api/events', (req, res) => {
  const { title, price, category } = req.body;
  if (!title || !price) {
    return res.status(400).json({ error: 'Bad Request', message: 'Title and Price are required fields.' });
  }
  if (typeof price !== 'number' || price <= 0) {
    return res.status(400).json({ error: 'Bad Request', message: 'Price must be a positive number.' });
  }
  const newEvent = { id: events.length + 1, title, price, category: category || 'Uncategorized' };
  events.push(newEvent);
  res.status(201).json(newEvent);
});

app.listen(port, () => {
  console.log(`monolith-service running on http://localhost:${port}`);
});
