import mysql from 'mysql2/promise';

const config = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  allowPublicKeyRetrieval: true,
};
const DB_NAME = process.env.DB_NAME || 'todo_app';

export const pool = mysql.createPool({
  ...config,
  database: DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true, // keep DATE columns as 'YYYY-MM-DD' strings (no timezone shifts)
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Waits for MySQL (useful later with Docker, where the DB starts slower than the API),
// creates the database if it is missing, then creates the tables.
export async function initDb({ retries = 20, delayMs = 3000 } = {}) {
  let lastErr;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const conn = await mysql.createConnection(config);
      await conn.query(
        `CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
      );
      await conn.end();
      break;
    } catch (err) {
      lastErr = err;
      console.log(`[db] MySQL not ready (attempt ${attempt}/${retries}): ${err.code || err.message}`);
      if (attempt === retries) throw lastErr;
      await sleep(delayMs);
    }
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      name          VARCHAR(100)  NOT NULL,
      email         VARCHAR(255)  NOT NULL UNIQUE,
      password_hash VARCHAR(255)  NOT NULL,
      created_at    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS todos (
      id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      user_id     INT UNSIGNED NOT NULL,
      title       VARCHAR(255) NOT NULL,
      description TEXT NULL,
      priority    ENUM('low','medium','high') NOT NULL DEFAULT 'medium',
      due_date    DATE NULL,
      completed   TINYINT(1) NOT NULL DEFAULT 0,
      created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_todos_user (user_id),
      CONSTRAINT fk_todos_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  console.log('[db] Connected and tables are ready');
}
