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
        password_hash: '<hashed-password>',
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

  // Only check/create admin once
  await ensureAdminExists(db);

  // Also create your index once
  await db.createIndex({
    index: { fields: ['type', 'created_at'] },
    name: 'type-createdAt-index',
    type: 'json'
  });

  return db;
}

module.exports = getDB;