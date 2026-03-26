// lib/db.js — shared across all serverless functions
const { Pool } = require('pg');

// Reuse pool across warm invocations (Vercel keeps functions warm)
let pool;
function getPool() {
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false }, // required for Neon/Supabase
      max: 3, // keep low for serverless
    });
  }
  return pool;
}

module.exports = { getPool };
