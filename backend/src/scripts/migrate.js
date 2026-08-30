const mysql = require('mysql2/promise');
const { db } = require('../config');
const { pool } = require('../db');

async function migrate() {
  console.log('Starting MySQL migration...');

  try {
    // We create a temporary connection without specifying the database
    // in case it doesn't exist yet
    const tempConn = await mysql.createConnection({
      host: db.host,
      user: db.user,
      password: db.password
    });

    console.log(`Creating database ${db.database} if it doesn't exist...`);
    await tempConn.query(`CREATE DATABASE IF NOT EXISTS \`${db.database}\``);
    await tempConn.end();

    console.log('Creating tables...');

    // Users table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(36) PRIMARY KEY,
        email VARCHAR(255) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        name VARCHAR(255) NOT NULL,
        tier VARCHAR(50) DEFAULT 'free',
        resetToken VARCHAR(255) DEFAULT NULL,
        resetTokenExpiry DATETIME DEFAULT NULL,
        createdAt DATETIME NOT NULL,
        updatedAt DATETIME NOT NULL
      )
    `);

    // Subscriptions table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS subscriptions (
        id VARCHAR(36) PRIMARY KEY,
        userId VARCHAR(36) NOT NULL,
        serviceName VARCHAR(255) NOT NULL,
        amount DECIMAL(10, 2) NOT NULL,
        currency VARCHAR(3) DEFAULT 'INR',
        billingCycle VARCHAR(50) NOT NULL,
        customCycleDays INT DEFAULT NULL,
        nextRenewalDate DATE NOT NULL,
        category VARCHAR(255) DEFAULT NULL,
        status VARCHAR(50) DEFAULT 'active',
        duplicateWarning BOOLEAN DEFAULT false,
        createdAt DATETIME NOT NULL,
        updatedAt DATETIME NOT NULL,
        FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    // Reminders table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS reminders (
        id VARCHAR(36) PRIMARY KEY,
        subscriptionId VARCHAR(36) NOT NULL,
        type VARCHAR(50) NOT NULL,
        scheduledFor DATETIME NOT NULL,
        sentAt DATETIME DEFAULT NULL,
        userAction VARCHAR(50) DEFAULT 'pending',
        createdAt DATETIME NOT NULL,
        FOREIGN KEY (subscriptionId) REFERENCES subscriptions(id) ON DELETE CASCADE
      )
    `);

    console.log('Migration completed successfully!');
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

migrate();
