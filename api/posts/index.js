const { getPool } = require('../../lib/db');
const { verifyToken, cors } = require('../../lib/auth');

module.exports = async (req, res) => {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(200).end();
  const user = verifyToken(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });
  const pool = getPool();

  if (req.method === 'GET') {
    const { rows } = await pool.query(
      'SELECT * FROM posts WHERE user_id=$1 ORDER BY scheduled_at DESC LIMIT 50',
      [user.userId]
    );
    return res.json(rows);
  }

  if (req.method === 'POST') {
    const { platform, caption, hashtags, scheduled_at, yt_title, yt_description, yt_tags } = req.body;
    if (!platform || !scheduled_at)
      return res.status(400).json({ error: 'platform and scheduled_at required' });
    const { rows } = await pool.query(
      `INSERT INTO posts (user_id,platform,caption,hashtags,scheduled_at,yt_title,yt_description,yt_tags)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [user.userId, platform, caption||null, hashtags||[], new Date(scheduled_at),
       yt_title||null, yt_description||null, yt_tags||[]]
    );
    return res.status(201).json({ post: rows[0] });
  }

  res.status(405).json({ error: 'Method not allowed' });
};
