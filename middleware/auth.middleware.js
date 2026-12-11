import jwt from "jsonwebtoken";
import { DBconnection } from "../db/DbConnection.js";
import { generateAndSetTokens } from "../utils/tokenUtils.js";

export const authMiddleware = async (req, res, next) => {
  try {
    const { accessToken, refreshToken } = req.cookies || {};

    if (!accessToken && !refreshToken) {
      return res.status(401).json({ error: "Unauthorized. Please log in." });
    }

    const pool = await DBconnection();

    if (accessToken) {
      try {
        const decoded = jwt.verify(accessToken, process.env.JWT_ACCESS_SECRET);
        const [rows] = await pool.query(
          `SELECT id, username, name, email, bio, avatar_url, cover_url, is_private, created_at 
           FROM users WHERE id = ?`,
          [decoded.id]
        );

        if (rows.length === 0) {
          return res.status(401).json({ error: "User not found." });
        }

        req.user = rows[0];
        return next();
      } catch (err) {
        if (err.name !== "TokenExpiredError") {
          return res.status(401).json({ error: "Invalid access token." });
        }
      }
    }

    if (!refreshToken) {
      return res.status(401).json({ error: "Session expired. Log in again." });
    }

    const decodedRefresh = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);

    const [rows] = await pool.query(
      `SELECT id, username, name, email, refresh_token, bio, avatar_url, cover_url, is_private, created_at 
       FROM users WHERE id = ?`,
      [decodedRefresh.id]
    );

    const user = rows[0];

    if (!user || user.refresh_token !== refreshToken) {
      return res.status(401).json({ error: "Invalid or revoked session." });
    }

    await generateAndSetTokens(res, user.id);

    delete user.refresh_token;
    req.user = user;

    return next();
  } catch (error) {
    return res.status(401).json({ error: "Authentication failed." });
  }
};
