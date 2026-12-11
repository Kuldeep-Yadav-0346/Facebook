
import mysql from 'mysql2/promise';
import { config } from 'dotenv';

config();

export async function DBconnection() {
  try {
    const connection = await mysql.createConnection({
      host: 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASS,
      database: process.env.DB_NAME || 'first_db',
    });

    console.log('Database connected successfully');

    return connection;

  } catch (error) {
    console.error('Database connection failed:', error.message);
    throw error;
  }
}


