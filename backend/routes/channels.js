const express = require('express');
const router = express.Router();
const getDB = require('../db'); // Using CouchDB
const { authMiddleware, adminOnly } = require('./middleware');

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
  const userId = req.user.userId;

  if (!name) {
    return res.status(400).json({ error: 'Channel name is required' });
  }

  try {
    const db = await getDB();
    const newChannel = {
      _id: `channel:${Date.now()}`,
      type: 'channel',
      name,
      created_at: new Date().toISOString(),
      created_by: userId
    };

    await db.insert(newChannel);
    res.status(201).json({ message: 'Channel created', _id: newChannel._id });
  } catch (err) {
    console.error('Error creating channel:', err);
    res.status(500).json({ error: 'Could not create channel' });
  }
});

// DELETE a channel (admin only)
router.delete('/:channelId', authMiddleware, adminOnly, async (req, res) => {
  const { channelId } = req.params;

  try {
    const db = await getDB();
    const docId = `channel:${channelId}`;
    const doc = await db.get(docId);
    await db.destroy(doc._id, doc._rev);
    res.json({ message: 'Channel deleted' });
  } catch (err) {
    if (err.statusCode === 404) {
      return res.status(404).json({ error: 'Channel not found' });
    }
    console.error('Error deleting channel:', err);
    res.status(500).json({ error: 'Could not delete channel' });
  }
});

module.exports = router;