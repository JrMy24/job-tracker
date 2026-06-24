// db/database.js
// Connexion PostgreSQL via la variable d'environnement DATABASE_URL (Neon)

const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }, // requis pour Neon
});

async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      relance_delay_days INTEGER NOT NULL DEFAULT 7,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS applications (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      company TEXT NOT NULL,
      position TEXT NOT NULL,
      contact_name TEXT,
      contact_email TEXT,
      sent_date DATE NOT NULL,
      status TEXT NOT NULL DEFAULT 'envoye'
        CHECK (status IN ('envoye', 'relance', 'reponse_positive', 'reponse_negative', 'sans_reponse')),
      last_relance_date DATE,
      notes TEXT,
      created_at TIMESTAMP NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_applications_user ON applications(user_id);
  `);

  console.log('Base de données initialisée.');
}

// Helpers pour garder une API simple dans les routes
const db = {
  // Requête simple, retourne toutes les lignes
  async all(sql, params = []) {
    const { rows } = await pool.query(sql, params);
    return rows;
  },
  // Retourne une seule ligne
  async get(sql, params = []) {
    const { rows } = await pool.query(sql, params);
    return rows[0] || null;
  },
  // INSERT/UPDATE/DELETE, retourne { lastInsertId, rowCount }
  async run(sql, params = []) {
    const { rows, rowCount } = await pool.query(sql, params);
    return { lastInsertId: rows[0]?.id || null, rowCount };
  },
};

module.exports = { initDb, db, pool };
