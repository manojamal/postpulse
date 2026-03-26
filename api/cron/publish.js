const { getPool } = require('../../lib/db');
const { cors } = require('../../lib/auth');

module.exports = async (req, res) => {
  cors(res);
  if (req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`)
    return res.status(401).json({ error: 'Unauthorized' });

  const pool = getPool();
  const { rows } = await pool.query(
    "SELECT * FROM posts WHERE status='scheduled' AND scheduled_at <= NOW() LIMIT 10"
  );

  if (!rows.length) return res.json({ published: 0 });

  // Mark them as published (social API integration goes here)
  for (const post of rows) {
    await pool.query(
      "UPDATE posts SET status='published' WHERE id=$1",
      [post.id]
    );
  }

  res.json({ published: rows.length });
};
