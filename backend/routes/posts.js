const express = require('express');
const router = express.Router();
const getDB = require('../db');
const { authMiddleware, adminOnly } = require('./middleware');

// GET all posts in a channel
router.get('/channel/:channelId', async (req, res) => {
  const { channelId } = req.params;

  try {
    const db = await getDB();
    const result = await db.find({
      selector: {
        type: 'post',
        channel_id: `channel:${channelId}`
      },
      sort: [{ created_at: 'desc' }]
    });

    res.json(result.docs);
  } catch (err) {
    console.error('Error fetching posts:', err);
    res.status(500).json({ error: 'Could not fetch posts' });
  }
});

// CREATE a new post
router.post('/', authMiddleware, async (req, res) => {
  const { channelId, content, image } = req.body;
  const userId = req.user.userId;

  if (!channelId || !content) {
    return res.status(400).json({ error: 'Missing channelId or content' });
  }

  try {
    const db = await getDB();

    // Fetch user document to include display_name and classification
    const userDoc = await db.get(userId);

    console.log("🖼️ Received image (start):", image?.slice(0, 100));

    const newPost = {
      _id: `post:${Date.now()}`,
      type: 'post',
      channel_id: `channel:${channelId}`,
      content,
      image: image || null, // include image field
      created_by: userId,
      display_name: userDoc.display_name,
      user_level: userDoc.level || 'beginner',
      created_at: new Date().toISOString()
    };

    await db.insert(newPost);
    res.status(201).json({ message: 'Post created', _id: newPost._id });
  } catch (err) {
    console.error('Error creating post:', err);
    res.status(500).json({ error: 'Could not create post' });
  }
});

// GET single post by ID
router.get('/:postId', async (req, res) => {
  const { postId } = req.params;

  try {
    const db = await getDB();
    const post = await db.get(`post:${postId}`);
    res.json(post);
  } catch (err) {
    if (err.statusCode === 404) {
      return res.status(404).json({ error: 'Post not found' });
    }
    console.error('Error fetching post:', err);
    res.status(500).json({ error: 'Could not fetch post' });
  }
});

// DELETE a post by ID (admin only)
router.delete('/:postId', authMiddleware, adminOnly, async (req, res) => {
  const { postId } = req.params;

  try {
    const db = await getDB();
    const post = await db.get(`post:${postId}`);
    await db.destroy(post._id, post._rev);
    res.json({ message: 'Post deleted' });
  } catch (err) {
    if (err.statusCode === 404) {
      return res.status(404).json({ error: 'Post not found' });
    }
    console.error('Error deleting post:', err);
    res.status(500).json({ error: 'Could not delete post' });
  }
});

module.exports = router;