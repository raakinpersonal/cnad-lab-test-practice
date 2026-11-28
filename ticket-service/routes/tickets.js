const express = require('express');
const router = express.Router();
let tickets = [
  { id: 1, eventId: 1, buyerName: 'Aisha', status: 'booked', price: 10 },
  { id: 2, eventId: 2, buyerName: 'Ben', status: 'pending', price: 5 }
];
router.get('/', (req, res) => {
  let result = tickets;
  if (req.query.eventId) result = result.filter(t => t.eventId === parseInt(req.query.eventId));
  if (req.query.status) result = result.filter(t => t.status === req.query.status);
  res.json(result);
});
router.get('/:id', (req, res) => {
  const ticket = tickets.find(t => t.id === parseInt(req.params.id));
  if (!ticket) return res.status(404).json({ message: 'Ticket not found' });
  res.json(ticket);
});
router.post('/', (req, res) => {
  const { eventId, buyerName, status, price } = req.body;
  if (!eventId || !buyerName || !price) return res.status(400).json({ error: 'eventId, buyerName and price are required' });
  if (typeof price !== 'number' || price <= 0) return res.status(400).json({ error: 'Price must be a positive number' });
  const newTicket = { id: tickets.length + 1, eventId, buyerName, status: status || 'booked', price };
  tickets.push(newTicket);
  res.status(201).json(newTicket);
});
router.put('/:id', (req, res) => {
  const ticket = tickets.find(t => t.id === parseInt(req.params.id));
  if (!ticket) return res.status(404).json({ message: 'Ticket not found' });
  const { eventId, buyerName, status, price } = req.body;
  if (!eventId || !buyerName || !status || !price) return res.status(400).json({ error: 'All fields are required for PUT' });
  if (typeof price !== 'number' || price <= 0) return res.status(400).json({ error: 'Price must be a positive number' });
  ticket.eventId = eventId; ticket.buyerName = buyerName; ticket.status = status; ticket.price = price;
  res.json(ticket);
});
router.delete('/:id', (req, res) => {
  const index = tickets.findIndex(t => t.id === parseInt(req.params.id));
  if (index === -1) return res.status(404).json({ message: 'Ticket not found' });
  tickets.splice(index, 1);
  res.status(204).send();
});
module.exports = router;