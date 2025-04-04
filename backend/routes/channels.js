const express = require('express');
const router = express.Router();
const getDB = require('../db'); // ✅ Use CouchDB, not MySQL
const { authMiddleware } = require('./middleware');

// GET all channels
router.get('/', async (req, res) => {
  try {
    const db = await getDB();
    const result = await db.find({
      selector: { type: 'channel' },
      sort: [{ created_at: 'desc' }]
    });
    res.json(result.docs);
  } catch (err) {
    console.error('Error fetching channels:', err);
    res.status(500).json({ error: 'Could not fetch channels' });
  }
});

// CREATE a new channel
router.post('/', authMiddleware, async (req, res) => {
  const { name } = req.body;
  const userId = req.user.userId; // comes from JWT

  if (!name) {
    return res.status(400).json({ error: 'Channel name is required' });
  }

  try {
    const db = await getDB();
    const newChannel = {
      _id: `channel:${Date.now()}`, // or use uuid if you prefer
      type: 'channel',
      name,
      created_at: new Date().toISOString(),
      created_by: userId
    };
    await db.insert(newChannel);
    res.status(201).json({ message: 'Channel created' });
  } catch (err) {
    console.error('Error creating channel:', err);
    res.status(500).json({ error: 'Could not create channel' });
  }
});

module.exports = router;