
require('dotenv').config();

const mysql = require('mysql2');

const db = mysql.createPool({
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    host: process.env.DB_HOST || '127.0.0.1',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'ebike_db',
    port: Number(process.env.DB_PORT || 3306)
});

module.exports = db;
