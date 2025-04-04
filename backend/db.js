const nano = require('nano')('http://admin:admin123@127.0.0.1:5984');
const dbName = 'programming_qna';
const bcrypt = require('bcrypt');

async function getDB() {
  const dbList = await nano.db.list();
  if (!dbList.includes(dbName)) {
    await nano.db.create(dbName);
  }

  const db = nano.use(dbName);

  // Create index for sorted queries
  await db.createIndex({
    index: {
      fields: ['type', 'created_at']
    },
    name: 'type-createdAt-index',
    type: 'json'
  });

  // Check and insert default admin user if it doesn't exist
  try {
    const result = await db.find({
      selector: { type: 'user', username: 'admin' }
    });

    if (result.docs.length === 0) {
      const hashedPassword = await bcrypt.hash('admin123', 10);
      const adminUser = {
        _id: `user:admin`,
        type: 'user',
        username: 'admin',
        display_name: 'Administrator',
        password_hash: hashedPassword,
        role: 'admin',
        created_at: new Date().toISOString()
      };

      await db.insert(adminUser);
      console.log('Admin account created: admin / admin123');
    } else {
      console.log('Admin account already exists.');
    }
  } catch (err) {
    console.error('Failed to create admin user:', err);
  }

  return db;
}

module.exports = getDB;