const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcrypt');

const dbPath = path.resolve(process.cwd(), process.env.DATABASE_PATH || 'database/multilingua.db');
const schemaPath = path.resolve(process.cwd(), 'database/schema.sql');

fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

function initializeDatabase() {
  const schema = fs.readFileSync(schemaPath, 'utf8');
  db.exec(schema);

  const adminCount = db.prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'admin'").get().count;
  if (adminCount === 0) {
    const adminName = process.env.ADMIN_NAME || 'MultiLingua Admin';
    const adminEmail = (process.env.ADMIN_EMAIL || 'v38134642@gmail.com').trim().toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123';
    const passwordHash = bcrypt.hashSync(adminPassword, 10);

    db.prepare(`
      INSERT INTO users (name, email, password_hash, role, company_id, status)
      VALUES (?, ?, ?, 'admin', NULL, 'active')
    `).run(adminName, adminEmail, passwordHash);
  }
}

initializeDatabase();

module.exports = db;
