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
  const { postId, content, parentReplyId = null, image = null } = req.body;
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
      thumbs_up: 0,
      thumbs_down: 0,
      image,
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

// VOTE on a reply (limit to 1 vote per user)
router.post('/:replyId/vote', authMiddleware, async (req, res) => {
  const { replyId } = req.params;
  const { voteType } = req.body; // 'up' or 'down'
  const userId = req.user.userId;

  if (!['up', 'down'].includes(voteType)) {
    return res.status(400).json({ error: 'Invalid vote type' });
  }

  try {
    const db = await getDB();
    const reply = await db.get(`reply:${replyId}`);

    reply.thumbs_up = reply.thumbs_up || 0;
    reply.thumbs_down = reply.thumbs_down || 0;
    reply.votes = reply.votes || {};

    const previousVote = reply.votes[userId];

    if (previousVote === voteType) {
      // undo the vote
      if (voteType === 'up') reply.thumbs_up--;
      if (voteType === 'down') reply.thumbs_down--;
      delete reply.votes[userId];
    } else {
      // switch vote
      if (previousVote === 'up') reply.thumbs_up--;
      if (previousVote === 'down') reply.thumbs_down--;
    
      if (voteType === 'up') reply.thumbs_up++;
      if (voteType === 'down') reply.thumbs_down++;
    
      reply.votes[userId] = voteType;
    }
    

    await db.insert(reply);
    res.json({ message: 'Vote recorded', reply });
  } catch (err) {
    if (err.statusCode === 404) {
      return res.status(404).json({ error: 'Reply not found' });
    }
    console.error('Error voting on reply:', err);
    res.status(500).json({ error: 'Could not vote on reply' });
  }
});

module.exports = router;