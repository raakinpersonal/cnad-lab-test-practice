const express = require('express');
const router = express.Router();
// Service 2: Events
const events = [
  { id: 1, title: 'Coding Night', price: 10, category: 'Tech' },
  { id: 2, title: 'Music Jam', price: 5, category: 'Arts' }
];

router.get('/', (req, res) => {  res.json(events);
});

router.get('/:id', (req, res) => {  const event = events.find(e => e.id === parseInt(req.params.id));
  if (!event) {
    return res.status(404).json({ message: 'Event not found' });
  }
  res.json(event);
});

router.post('/', (req, res) => {  const { title, price, category } = req.body;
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

module.exports = router; 
