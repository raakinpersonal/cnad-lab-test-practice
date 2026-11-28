const express = require('express');
const router = express.Router();
let members = [
  { id: 1, name: 'Aisha', email: 'aisha@sp.edu.sg' },
  { id: 2, name: 'Ben', email: 'ben@sp.edu.sg' }
];
router.get('/', (req, res) => { res.json(members); });
router.post('/', (req, res) => {
  const { name, email } = req.body;
  if (!name || !email) return res.status(400).json({ error: 'Name and Email are required' });
  const newMember = { id: members.length + 1, name, email, createdAt: new Date().toISOString() };
  members.push(newMember);
  res.status(201).json(newMember);
});
module.exports = router;