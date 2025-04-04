const nano = require('nano')('http://admin:admin123@127.0.0.1:5984');
const dbName = 'programming_qna';

let db = null;

async function ensureAdminExists(db) {
  try {
    const existing = await db.get('user:admin');
    // Admin already exists — do nothing
  } catch (err) {
    if (err.statusCode === 404) {
      console.log('Creating admin account...');
      await db.insert({
        _id: 'user:admin',
        type: 'user',
        username: 'admin',
        display_name: 'Administrator',
        password_hash: '<hashed-password>', // ⚠️ Replace with actual hash!
        role: 'admin',
        created_at: new Date().toISOString()
      });
    } else {
      console.error('Error checking for admin:', err);
    }
  }
}

async function getDB() {
  if (db) return db;

  const dbList = await nano.db.list();
  if (!dbList.includes(dbName)) {
    await nano.db.create(dbName);
  }

  db = nano.use(dbName);

  // Ensure admin exists once
  await ensureAdminExists(db);

  // Ensure index for search queries exists once
  try {
    await db.createIndex({
      index: {
        fields: ['type', 'content', 'created_at']
      },
      name: 'type-content-createdAt-index',
      type: 'json'
    });
    console.log('CouchDB search index ensured.');
  } catch (err) {
    console.error('Error creating index:', err);
  }

  return db;
}

module.exports = getDB;