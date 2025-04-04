// routes/search.js
const express = require('express');
const router = express.Router();
const getDB = require('../db');

// Search content that contains specific strings
router.get('/', async (req, res) => {
  const { query } = req.query;
  if (!query) return res.status(400).json({ error: 'Query required' });

  try {
    const db = await getDB();
    const result = await db.find({
      selector: {
        type: { "$in": ['post', 'reply'] },
        content: { "$regex": query }
      }
    });
    res.json(result.docs);
  } catch (err) {
    console.error('Search error:', err);
    res.status(500).json({ error: 'Search failed' });
  }
});

// Search content by a specific user
router.get('/by-user', async (req, res) => {
  const { userId } = req.query;
  if (!userId) return res.status(400).json({ error: 'User ID required' });

  try {
    const db = await getDB();
    const result = await db.find({
      selector: {
        type: { "$in": ['post', 'reply'] },
        created_by: userId
      }
    });
    res.json(result.docs);
  } catch (err) {
    console.error('User search error:', err);
    res.status(500).json({ error: 'User content search failed' });
  }
});

// User with the most and least posts
router.get('/user-stats/posts', async (req, res) => {
  try {
    const db = await getDB();
    const result = await db.find({ selector: { type: 'post' } });
    const counts = {};

    result.docs.forEach(post => {
      counts[post.created_by] = (counts[post.created_by] || 0) + 1;
    });

    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    res.json({
      mostPosts: sorted[0],
      leastPosts: sorted[sorted.length - 1]
    });
  } catch (err) {
    console.error('Post count error:', err);
    res.status(500).json({ error: 'Failed to count posts' });
  }
});

// User with the highest and lowest reply score (thumbs up - thumbs down)
router.get('/user-stats/reputation', async (req, res) => {
  try {
    const db = await getDB();
    const result = await db.find({ selector: { type: 'reply' } });
    const userScores = {};

    result.docs.forEach(reply => {
      const userId = reply.created_by;
      const score = (reply.thumbs_up || 0) - (reply.thumbs_down || 0);
      userScores[userId] = (userScores[userId] || 0) + score;
    });

    const sorted = Object.entries(userScores).sort((a, b) => b[1] - a[1]);
    res.json({
      topReputation: sorted[0],
      lowestReputation: sorted[sorted.length - 1]
    });
  } catch (err) {
    console.error('Reputation error:', err);
    res.status(500).json({ error: 'Failed to calculate reputation' });
  }
});

module.exports = router;