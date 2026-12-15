import crypto from "node:crypto";
import { DBconnection } from "../db/DbConnection.js";

const ensureFriendsTable = async (pool) => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS friends (
      id VARCHAR(36) PRIMARY KEY,
      user_id VARCHAR(36) NOT NULL,
      friend_id VARCHAR(36) NOT NULL,
      status ENUM('pending', 'accepted', 'declined', 'blocked') NOT NULL DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY unique_friendship (user_id, friend_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (friend_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);
};

export const UseraAddfriend = async (req, res) => {
  try {
    const user_id = req.user?.id || req.body?.user_id;
    const { friend_id, status = "pending" } = req.body;

    if (!user_id || !friend_id) {
      return res
        .status(400)
        .json({ message: "user_id and friend_id are required" });
    }

    if (user_id === friend_id) {
      return res
        .status(400)
        .json({ message: "You cannot add yourself as a friend" });
    }

    const pool = await DBconnection();
    await ensureFriendsTable(pool);

    const [existing] = await pool.query(
      `SELECT * FROM friends WHERE (user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)`,
      [user_id, friend_id, friend_id, user_id]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        message: "Friend request already exists or users are already friends",
        friendship: existing[0],
      });
    }

    const id = crypto.randomUUID();
    await pool.query(
      `INSERT INTO friends (id, user_id, friend_id, status) VALUES (?, ?, ?, ?)`,
      [id, user_id, friend_id, status]
    );

    return res.status(201).json({
      message: "Friend request sent successfully",
      data: { id, user_id, friend_id, status },
    });
  } catch (error) {
    console.error("Error in UseraAddfriend:", error);
    return res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};

export const GetUserfriend = async (req, res) => {
  try {
    const user_id = req.user?.id || req.query?.user_id;
    const status = req.query?.status || "accepted";

    if (!user_id) {
      return res
        .status(400)
        .json({ message: "user_id parameter is required" });
    }

    const allowedStatuses = ["pending", "accepted", "blocked"];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid status parameter" });
    }

    const pool = await DBconnection();
    await ensureFriendsTable(pool);

    const [rows] = await pool.query(
      `
      SELECT 
        f.id AS friendship_id, f.status, f.user_id AS requester_id, f.friend_id AS receiver_id, f.created_at,
        u.id AS friend_user_id, u.username, u.name, u.avatar_url, u.bio
      FROM friends f
      JOIN users u ON u.id = f.friend_id
      WHERE f.user_id = ? AND f.status = ?
      UNION ALL
      SELECT 
        f.id AS friendship_id, f.status, f.user_id AS requester_id, f.friend_id AS receiver_id, f.created_at,
        u.id AS friend_user_id, u.username, u.name, u.avatar_url, u.bio
      FROM friends f
      JOIN users u ON u.id = f.user_id
      WHERE f.friend_id = ? AND f.status = ?
      `,
      [user_id, status, user_id, status]
    );

    return res.status(200).json({
      count: rows.length,
      friends: rows,
    });
  } catch (error) {
    console.error("Error in GetUserfriend:", error);
    return res.status(500).json({
      message: "Internal server error",
      error: error.message,
    });
  }
};

export const UserUpdatefriend = async (req, res) => {
  try {
    const { id, friend_id, status } = req.body;
    const user_id = req.user?.id || req.body?.user_id;
    const validStatuses = ["pending", "accepted", "declined", "blocked"];

    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({
        message: `Valid status is required (${validStatuses.join(", ")})`,
      });
    }

    if (!id && (!user_id || !friend_id)) {
      return res.status(400).json({
        message: "Provide either friendship 'id' or both 'user_id' and 'friend_id'",
      });
    }

    const pool = await DBconnection();
    await ensureFriendsTable(pool);

    let result;
    if (id) {
      [result] = await pool.query(
        `UPDATE friends SET status = ? WHERE id = ?`,
        [status, id]
      );
    } else {
      [result] = await pool.query(
        `UPDATE friends SET status = ? WHERE (user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)`,
        [status, user_id, friend_id, friend_id, user_id]
      );
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Friend relationship not found" });
    }

    return res.status(200).json({
      message: `Friend status updated to '${status}'`,
    });
  } catch (error) {
    console.error("Error in UserUpdatefriend:", error);
    return res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};

export const UserDeletefriend = async (req, res) => {
  try {
    const id = req.body?.id || req.query?.id;
    const user_id = req.user?.id || req.body?.user_id || req.query?.user_id;
    const friend_id = req.body?.friend_id || req.query?.friend_id;

    if (!id && (!user_id || !friend_id)) {
      return res.status(400).json({
        message: "Provide either friendship 'id' or both 'user_id' and 'friend_id'",
      });
    }

    const pool = await DBconnection();
    await ensureFriendsTable(pool);

    let result;
    if (id) {
      [result] = await pool.query(`DELETE FROM friends WHERE id = ?`, [id]);
    } else {
      [result] = await pool.query(
        `DELETE FROM friends WHERE (user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)`,
        [user_id, friend_id, friend_id, user_id]
      );
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Friend relationship not found" });
    }

    return res.status(200).json({
      message: "Friend removed successfully",
    });
  } catch (error) {
    console.error("Error in UserDeletefriend:", error);
    return res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};

export const UserSearchfriend = async (req, res) => {
  try {
    const user_id = req.user?.id || req.body?.user_id || "";
    const { query } = req.body;

    if (!query || !query.trim()) {
      return res.status(400).json({ message: "Search 'query' is required" });
    }

    const pool = await DBconnection();
    await ensureFriendsTable(pool);

    const searchTerm = `%${query.trim()}%`;
    const [users] = await pool.query(
      `
      SELECT 
        u.id, u.username, u.name, u.avatar_url, u.bio, u.is_private,
        f.id AS friendship_id, f.status AS friendship_status, f.user_id AS requester_id
      FROM users u
      LEFT JOIN friends f 
        ON (f.user_id = ? AND f.friend_id = u.id) 
        OR (f.friend_id = ? AND f.user_id = u.id)
      WHERE (u.username LIKE ? OR u.name LIKE ?) AND u.id != ?
      LIMIT 20
      `,
      [user_id, user_id, searchTerm, searchTerm, user_id]
    );

    return res.status(200).json({
      count: users.length,
      results: users,
    });
  } catch (error) {
    console.error("Error in UserSearchfriend:", error);
    return res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};
