const { getPool } = require('../../lib/db');
const { verifyToken, cors } = require('../../lib/auth');

module.exports = async (req, res) => {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(200).end();

  const user = verifyToken(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });

  const pool = getPool();
  const { rows } = await pool.query(
    'SELECT id,email,name,plan,created_at FROM users WHERE id=$1',
    [user.userId]
  );
  return res.json(rows[0]);
};
