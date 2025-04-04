const express = require('express');
const router = express.Router();
const getDB = require('../db');
const { authMiddleware, adminOnly } = require('./middleware');

// GET all replies for a post
router.get('/post/:postId', async (req, res) => {
  const { postId } = req.params;

  try {
    const db = await getDB();
    const result = await db.find({
      selector: {
        type: 'reply',
        post_id: `post:${postId}`
      },
      sort: [{ created_at: 'asc' }]
    });

    res.json(result.docs);
  } catch (err) {
    console.error('Error fetching replies:', err);
    res.status(500).json({ error: 'Could not fetch replies' });
  }
});

// CREATE reply
router.post('/', authMiddleware, async (req, res) => {
  const { postId, content, parentReplyId = null } = req.body;
  const userId = req.user.userId;

  if (!postId || !content) {
    return res.status(400).json({ error: 'Missing postId or content' });
  }

  try {
    const db = await getDB();
    const newReply = {
      _id: `reply:${Date.now()}`,
      type: 'reply',
      post_id: `post:${postId}`,
      content,
      created_by: userId,
      parent_reply_id: parentReplyId,
      created_at: new Date().toISOString()
    };

    await db.insert(newReply);
    res.status(201).json({ message: 'Reply created', _id: newReply._id });
  } catch (err) {
    console.error('Error creating reply:', err);
    res.status(500).json({ error: 'Could not create reply' });
  }
});

// DELETE reply (admin only)
router.delete('/:replyId', authMiddleware, adminOnly, async (req, res) => {
  const { replyId } = req.params;

  try {
    const db = await getDB();
    const docId = `reply:${replyId}`;
    const doc = await db.get(docId);
    await db.destroy(doc._id, doc._rev);
    res.json({ message: 'Reply deleted' });
  } catch (err) {
    if (err.statusCode === 404) {
      return res.status(404).json({ error: 'Reply not found' });
    }
    console.error('Error deleting reply:', err);
    res.status(500).json({ error: 'Could not delete reply' });
  }
});

module.exports = router;