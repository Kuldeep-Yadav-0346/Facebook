import { config } from "dotenv";
import mysql from "mysql2/promise";

config();

let pool;

export async function DBconnection() {
	try {
		if (!pool) {
			pool = mysql.createPool({
				host: "localhost",
				user: process.env.DB_USER || "root",
				password: process.env.DB_PASS,
				database: process.env.DB_NAME || "first_db",
				waitForConnections: true,
				connectionLimit: 10,
				queueLimit: 0,
			});

			// Verify connection on initial creation
			const connection = await pool.getConnection();
			console.log("Database pool connected successfully");
			connection.release();
		}

		return pool;
	} catch (error) {
		console.error("Database connection failed:", error.message);
		throw error;
	}
}
