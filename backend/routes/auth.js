const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const getDB = require('../db');

// REGISTER
router.post('/register', async (req, res) => {
  try {
    const { username, password, displayName, level = 'beginner' } = req.body;

    if (!username || !password || !displayName) {
      return res.status(400).json({ error: 'Missing fields' });
    }

    const db = await getDB();

    const trimmedUsername = username.trim();

    // Check if username already exists
    const result = await db.find({
      selector: { type: 'user', username: trimmedUsername }
    });

    if (result.docs.length > 0) {
      return res.status(400).json({ error: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = {
      _id: `user:${Date.now()}`,
      type: 'user',
      username: trimmedUsername,
      display_name: displayName,
      password_hash: hashedPassword,
      role: 'user',
      level, // classification of user, for Part 5
      created_at: new Date().toISOString()
    };
    

    await db.insert(newUser);

    res.status(201).json({ message: 'User registered', userId: newUser._id });

  } catch (err) {
    console.error('Register Error:', err);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// LOGIN
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    const db = await getDB();
    const result = await db.find({
      selector: { type: 'user', username: username.trim() }
    });

    if (result.docs.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = result.docs[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { userId: user._id, role: user.role },
      process.env.JWT_SECRET || 'MY_SUPER_SECRET',
      { expiresIn: '1h' }
    );

    res.json({
      token,
      user: {
        id: user._id,
        displayName: user.display_name,
        role: user.role
      }
    });

  } catch (err) {
    console.error('Login Error:', err);
    res.status(500).json({ error: 'Login failed' });
  }
});

module.exports = router;