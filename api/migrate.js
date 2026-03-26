const { getPool } = require('../lib/db');
const { cors } = require('../lib/auth');

module.exports = async (req, res) => {
  cors(res);
  if (req.query.secret !== process.env.MIGRATE_SECRET)
    return res.status(401).json({ error: 'Unauthorized' });

  const pool = getPool();
  try {
    await pool.query(`
      CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        name VARCHAR(255),
        plan VARCHAR(20) DEFAULT 'free',
        created_at TIMESTAMP DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS posts (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        platform VARCHAR(50) NOT NULL,
        caption TEXT,
        hashtags TEXT[],
        scheduled_at TIMESTAMP NOT NULL,
        status VARCHAR(20) DEFAULT 'scheduled',
        yt_title TEXT,
        yt_description TEXT,
        yt_tags TEXT[],
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);
    res.json({ success: true, message: 'Tables created!' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
