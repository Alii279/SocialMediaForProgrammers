// routes/search.js — supports content search, user-based search, post counts, and reply rankings

const express = require('express');
const router = express.Router();
const getDB = require('../db');

// 1️⃣ Search posts/replies by content (case-insensitive, regex)
router.get('/', async (req, res) => {
  const { query, type } = req.query;

  if (!query) {
    return res.status(400).json({ error: 'Query parameter is required' });
  }

  try {
    const db = await getDB();
    const selector = {
      type: type && type !== 'all' ? type : { "$in": ["post", "reply"] },
      content: { $regex: `(?i).*${query}.*` } // case-insensitive
    };

    // ❌ No sort! CouchDB doesn't support sort with regex unless indexed
    const result = await db.find({ selector });
    res.json(result.docs);
  } catch (err) {
    console.error('Search error:', err);
    res.status(500).json({ error: 'Failed to search', details: err });
  }
});

// 2️⃣ Get content created by a specific user
router.get('/by-user/:userId', async (req, res) => {
  const { userId } = req.params;
  try {
    const db = await getDB();
    const result = await db.find({
      selector: {
        created_by: userId,
        type: { $in: ['post', 'reply'] }
      }
    });
    res.json(result.docs);
  } catch (err) {
    console.error('User content search error:', err);
    res.status(500).json({ error: 'Failed to search user content' });
  }
});

// 3️⃣ Get user with most/least posts
router.get('/user-post-counts', async (req, res) => {
  try {
    const db = await getDB();
    const result = await db.find({ selector: { type: 'post' } });

    const counts = {};
    result.docs.forEach(post => {
      counts[post.created_by] = (counts[post.created_by] || 0) + 1;
    });

    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    const [mostUser, mostCount] = sorted[0] || [];
    const [leastUser, leastCount] = sorted[sorted.length - 1] || [];

    res.json({ mostUser, mostCount, leastUser, leastCount });
  } catch (err) {
    console.error('Post count error:', err);
    res.status(500).json({ error: 'Failed to get post counts' });
  }
});

// 4️⃣ Get user with highest/lowest ranked replies
router.get('/user-reply-rankings', async (req, res) => {
  try {
    const db = await getDB();
    const result = await db.find({ selector: { type: 'reply' } });

    const scores = {};
    result.docs.forEach(reply => {
      const user = reply.created_by;
      const score = (reply.thumbs_up || 0) - (reply.thumbs_down || 0);
      scores[user] = (scores[user] || 0) + score;
    });

    const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
    const [bestUser, bestScore] = sorted[0] || [];
    const [worstUser, worstScore] = sorted[sorted.length - 1] || [];

    res.json({ bestUser, bestScore, worstUser, worstScore });
  } catch (err) {
    console.error('Reply ranking error:', err);
    res.status(500).json({ error: 'Failed to get reply rankings' });
  }
});

module.exports = router;