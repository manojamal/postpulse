// api/auth/[action].js  →  /api/auth/register  /api/auth/login  /api/auth/me
const bcrypt = require('bcryptjs');
const jwt    = require('jsonwebtoken');
const { getPool } = require('../../lib/db');
const { verifyToken, cors } = require('../../lib/auth');

module.exports = async (req, res) => {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(200).end();

  const pool = getPool();
  const action = req.query.action;

  // ── POST /api/auth/register ──
  if (action === 'register' && req.method === 'POST') {
    const { email, password, name } = req.body;
    if (!email || !password)
      return res.status(400).json({ error: 'Email and password required' });
    try {
      const hash = await bcrypt.hash(password, 12);
      const { rows } = await pool.query(
        'INSERT INTO users (email,password,name) VALUES ($1,$2,$3) RETURNING id,email,name,plan',
        [email.toLowerCase(), hash, name || '']
      );
      const token = jwt.sign(
        { userId: rows[0].id, email: rows[0].email },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
      );
      return res.status(201).json({ user: rows[0], token });
    } catch (err) {
      if (err.code === '23505') return res.status(409).json({ error: 'Email already registered' });
      return res.status(500).json({ error: err.message });
    }
  }

  // ── POST /api/auth/login ──
  if (action === 'login' && req.method === 'POST') {
    const { email, password } = req.body;
    try {
      const { rows } = await pool.query('SELECT * FROM users WHERE email=$1', [email.toLowerCase()]);
      if (!rows.length) return res.status(401).json({ error: 'Invalid credentials' });
      const valid = await bcrypt.compare(password, rows[0].password);
      if (!valid) return res.status(401).json({ error: 'Invalid credentials' });
      const token = jwt.sign(
        { userId: rows[0].id, email: rows[0].email },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
      );
      const { password: _, ...user } = rows[0];
      return res.json({ user, token });
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  }

  // ── GET /api/auth/me ──
  if (action === 'me' && req.method === 'GET') {
    const user = verifyToken(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });
    const { rows } = await pool.query(
      'SELECT id,email,name,plan,created_at FROM users WHERE id=$1',
      [user.userId]
    );
    return res.json(rows[0]);
  }

  res.status(404).json({ error: 'Not found' });
};
