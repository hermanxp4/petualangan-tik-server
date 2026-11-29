'use strict';

const mysql = require('mysql2/promise');

let pool;
let schemaPromise;

function getPool() {
  if (pool) return pool;
  const raw = process.env.DATABASE_URL;
  if (!raw) throw new Error('DATABASE_URL is not configured');
  const url = new URL(raw);
  const sslMode = (url.searchParams.get('ssl-mode') || url.searchParams.get('sslmode') || '').toLowerCase();
  const useSsl = sslMode ? !['disable', 'disabled', 'false'].includes(sslMode) : true;
  const ssl = useSsl ? { rejectUnauthorized: true } : undefined;
  pool = mysql.createPool({
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.replace(/^\//, '')),
    charset: 'utf8mb4',
    waitForConnections: true,
    connectionLimit: 20,
    queueLimit: 0,
    connectTimeout: 10000,
    enableKeepAlive: true,
    ssl
  });
  return pool;
}

async function ensureSchema() {
  if (!schemaPromise) {
    schemaPromise = (async () => {
      const db = getPool();
      await db.query(`CREATE TABLE IF NOT EXISTS class_sessions (
        code CHAR(6) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
        title VARCHAR(120) NOT NULL,
        status ENUM('open','closed') NOT NULL DEFAULT 'open',
        level_count TINYINT UNSIGNED NOT NULL DEFAULT 3,
        questions JSON NOT NULL,
        student_limit SMALLINT UNSIGNED NOT NULL DEFAULT 200,
        created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        closed_at DATETIME(3) NULL,
        INDEX idx_class_status_created (status, created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
      await db.query(`CREATE TABLE IF NOT EXISTS teacher_sessions (
        token_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
        expires_at DATETIME(3) NOT NULL,
        created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        INDEX idx_teacher_expiry (expires_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
      await db.query(`CREATE TABLE IF NOT EXISTS student_attempts (
        id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
        class_code CHAR(6) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
        token_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL UNIQUE,
        student_name VARCHAR(24) NOT NULL,
        submitted_at DATETIME(3) NULL,
        score INT UNSIGNED NULL,
        coins INT UNSIGNED NULL,
        lives TINYINT UNSIGNED NULL,
        completed TINYINT(1) NULL,
        correct_answers SMALLINT UNSIGNED NULL,
        total_answers SMALLINT UNSIGNED NULL,
        answers JSON NULL,
        joined_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        INDEX idx_attempt_class_joined (class_code, joined_at),
        CONSTRAINT fk_attempt_class FOREIGN KEY (class_code) REFERENCES class_sessions(code) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
      await db.query(`CREATE TABLE IF NOT EXISTS student_answers (
        attempt_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
        position SMALLINT UNSIGNED NOT NULL,
        level TINYINT UNSIGNED NOT NULL,
        question_number TINYINT UNSIGNED NOT NULL,
        selected_index TINYINT UNSIGNED NOT NULL,
        is_correct TINYINT(1) NOT NULL,
        answered_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        PRIMARY KEY (attempt_id, position),
        UNIQUE KEY uq_attempt_question (attempt_id, level, question_number),
        CONSTRAINT fk_student_answer_attempt FOREIGN KEY (attempt_id) REFERENCES student_attempts(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
      await db.query('DELETE FROM teacher_sessions WHERE expires_at < CURRENT_TIMESTAMP(3)');
      await db.query('SELECT 1');
      return true;
    })().catch((error) => {
      schemaPromise = null;
      throw error;
    });
  }
  return schemaPromise;
}

module.exports = { getPool, ensureSchema };
