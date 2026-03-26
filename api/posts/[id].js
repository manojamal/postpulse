// api/posts/[id].js  →  GET /api/posts/:id   DELETE /api/posts/:id
const { getPool } = require('../../lib/db');
const { verifyToken, cors } = require('../../lib/auth');

module.exports = async (req, res) => {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(200).end();

  const user = verifyToken(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });

  const pool = getPool();
  const { id } = req.query;

  // ── GET /api/posts/:id ──
  if (req.method === 'GET') {
    const { rows } = await pool.query(
      'SELECT * FROM posts WHERE id=$1 AND user_id=$2',
      [id, user.userId]
    );
    if (!rows.length) return res.status(404).json({ error: 'Post not found' });
    return res.json(rows[0]);
  }

  // ── DELETE /api/posts/:id ──
  if (req.method === 'DELETE') {
    const { rows } = await pool.query(
      'SELECT * FROM posts WHERE id=$1 AND user_id=$2',
      [id, user.userId]
    );
    if (!rows.length) return res.status(404).json({ error: 'Post not found' });
    await pool.query('DELETE FROM posts WHERE id=$1', [id]);
    return res.json({ message: 'Post deleted' });
  }

  res.status(405).json({ error: 'Method not allowed' });
};
