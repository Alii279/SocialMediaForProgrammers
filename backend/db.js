const nano = require('nano')('http://admin:admin123@127.0.0.1:5984');
const dbName = 'programming_qna';

async function getDB() {
  const dbList = await nano.db.list();
  if (!dbList.includes(dbName)) {
    await nano.db.create(dbName);
  }

  const db = nano.use(dbName);

  // Create index if it doesn't already exist
  await db.createIndex({
    index: {
      fields: ['type', 'created_at']
    },
    name: 'type-createdAt-index',
    type: 'json'
  });

  return db;
}

module.exports = getDB;