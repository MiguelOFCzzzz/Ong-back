import 'dotenv/config'; // se estiver usando ES modules
// OU, se estiver usando require:
require('dotenv').config({ path: __dirname + '/../.env' });

console.log("✅ ENV PORT DB:", process.env.DB_PORT);

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'root',
  database: process.env.DB_NAME || 'semeando_futuros',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

console.log("🌍 Conectando ao MySQL em:", process.env.DB_HOST, "porta", process.env.DB_PORT);
module.exports = pool;
