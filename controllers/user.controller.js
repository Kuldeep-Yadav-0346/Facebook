import crypto from "crypto";
import bcrypt from "bcrypt";
import { DBconnection } from "../db/DbConnection.js";
import { sendEmail } from "../service /mail/mailer.js";
import { generateAndSetTokens, clearAuthCookies } from "../utils/tokenUtils.js";

export const UserSignup = async (req, res) => {
  try {
    const { username, name, email, password, bio, avatar_url, cover_url, is_private } = req.body;

    if (!username || !name || !email || !password) {
      return res.status(400).json({
        error: "Username, name, email, and password are required",
      });
    }

    const pool = await DBconnection();

    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(36) PRIMARY KEY,
        username VARCHAR(50) NOT NULL UNIQUE,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(150) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        refresh_token VARCHAR(500),
        bio VARCHAR(255),
        avatar_url VARCHAR(500),
        cover_url VARCHAR(500),
        is_private BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    const [existingUsers] = await pool.query(
      "SELECT id FROM users WHERE email = ? OR username = ?",
      [email, username]
    );

    if (existingUsers.length > 0) {
      return res.status(409).json({ error: "Username or email already in use" });
    }

    const userId = crypto.randomUUID();
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    await pool.query(
      `INSERT INTO users 
        (id, username, name, email, password_hash, refresh_token, bio, avatar_url, cover_url, is_private) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        username,
        name,
        email,
        passwordHash,
        null,
        bio || null,
        avatar_url || null,
        cover_url || null,
        is_private ?? false,
      ]
    );

    await generateAndSetTokens(res, userId);

    const message = await sendEmail(
      email,
      "Account Created Successfully",
      `Hello, ${name} from facebook`
    );

    return res.status(201).json({
      message: "User created successfully",
      userId,
      emailverify: message,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

export const UserLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const pool = await DBconnection();

    const [users] = await pool.query(
      "SELECT * FROM users WHERE email = ?",
      [email]
    );

    if (users.length === 0) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const user = users[0];

    const isPasswordValid = await bcrypt.compare(password, user.password_hash);

    if (!isPasswordValid) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    await generateAndSetTokens(res, user.id);

    const { password_hash, refresh_token, ...userWithoutSensitiveData } = user;

    return res.status(200).json({
      message: "Login successful",
      data: userWithoutSensitiveData,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

export const UserLogout = async (req, res) => {
  try {
    await clearAuthCookies(res, req.user?.id);

    return res.status(200).json({
      message: "Logout successful",
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

export const GetMe = async (req, res) => {
  return res.status(200).json({
    data: req.user,
  });
};
