import crypto from "crypto";
import { DBconnection } from "../db/DbConnection.js";

const ensureGroupTables = async (conn) => {
  await conn.query(`
    CREATE TABLE IF NOT EXISTS \`groups\` (
      id VARCHAR(36) PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      description TEXT,
      is_private BOOLEAN DEFAULT FALSE,
      created_by VARCHAR(36) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  await conn.query(`
    CREATE TABLE IF NOT EXISTS \`group_members\` (
      id VARCHAR(36) PRIMARY KEY,
      group_id VARCHAR(36) NOT NULL,
      user_id VARCHAR(36) NOT NULL,
      role ENUM('admin', 'member') DEFAULT 'member',
      joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY unique_membership (group_id, user_id),
      FOREIGN KEY (group_id) REFERENCES \`groups\`(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  await conn.query(`
    CREATE TABLE IF NOT EXISTS \`group_activity\` (
      id VARCHAR(36) PRIMARY KEY,
      group_id VARCHAR(36) NOT NULL UNIQUE,
      name VARCHAR(255) NOT NULL,
      is_protected TINYINT(1) NOT NULL DEFAULT 0,
      has_initial_message TINYINT(1) NOT NULL DEFAULT 0,
      message_count INT NOT NULL DEFAULT 0,
      last_activity_at DATETIME NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_protected_created (is_protected, created_at),
      INDEX idx_inactive_check (is_protected, has_initial_message, created_at),
      FOREIGN KEY (group_id) REFERENCES \`groups\`(id) ON DELETE CASCADE
    );
  `);
};

export const UserCreateGroup = async (req, res) => {
  const { name, description, is_private = false, is_protected = 0 } = req.body;
  const userId = req.user.id;

  if (typeof name !== "string" || !name.trim()) {
    return res
      .status(400)
      .json({ success: false, message: "Group name is required." });
  }

  const pool = await DBconnection();
  const conn = await pool.getConnection();
  let transactionStarted = false;

  try {
    await ensureGroupTables(conn);
    await conn.beginTransaction();
    transactionStarted = true;

    const groupId = crypto.randomUUID();
    const memberId = crypto.randomUUID();
    const activityId = crypto.randomUUID();
    const trimmedName = name.trim();
    const privateFlag = Boolean(is_private);
    const protectedFlag = is_protected ? 1 : 0;
    const cleanDesc =
      typeof description === "string" ? description.trim() : null;

    await conn.query(
      "INSERT INTO `groups` (id, name, description, is_private, created_by) VALUES (?, ?, ?, ?, ?)",
      [groupId, trimmedName, cleanDesc, privateFlag, userId]
    );

    await conn.query(
      "INSERT INTO `group_members` (id, group_id, user_id, role) VALUES (?, ?, ?, 'admin')",
      [memberId, groupId, userId]
    );

    await conn.query(
      "INSERT INTO `group_activity` (id, group_id, name, is_protected) VALUES (?, ?, ?, ?)",
      [activityId, groupId, trimmedName, protectedFlag]
    );

    await conn.commit();

    return res.status(201).json({
      success: true,
      message: "Group created successfully.",
      data: {
        id: groupId,
        activity_id: activityId,
        name: trimmedName,
        description: cleanDesc,
        is_private: privateFlag,
        is_protected: protectedFlag,
        created_by: userId,
      },
    });
  } catch (error) {
    if (transactionStarted) await conn.rollback();
    console.error("UserCreateGroup Error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error." });
  } finally {
    if (conn) conn.release();
  }
};

export const UserJoinGroup = async (req, res) => {
  const groupId = req.body?.groupId || req.params?.groupId;
  const userId = req.body?.userId || req.params?.userId || req.user?.id;

  if (!groupId) {
    return res
      .status(400)
      .json({ success: false, message: "Group ID is required." });
  }

  const pool = await DBconnection();
  try {
    const [groups] = await pool.query(
      "SELECT id, is_private FROM `groups` WHERE id = ?",
      [groupId]
    );

    if (groups.length === 0) {
      return res
        .status(404)
        .json({ success: false, message: "Group not found." });
    }

    if (groups[0].is_private) {
      return res.status(403).json({
        success: false,
        message: "Cannot directly join a private group.",
      });
    }

    await pool.query(
      "INSERT INTO `group_members` (id, group_id, user_id, role) VALUES (?, ?, ?, 'member')",
      [crypto.randomUUID(), groupId, userId]
    );

    return res
      .status(200)
      .json({ success: true, message: "Joined group successfully." });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "User is already a member of this group.",
      });
    }
    console.error("UserJoinGroup Error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error." });
  }
};

export const UserExitsGroup = async (req, res) => {
  const { groupId } = req.body;
  const userId = req.user.id;

  if (!groupId) {
    return res
      .status(400)
      .json({ success: false, message: "Group ID is required." });
  }

  const pool = await DBconnection();
  try {
    const [membership] = await pool.query(
      "SELECT role FROM `group_members` WHERE group_id = ? AND user_id = ?",
      [groupId, userId]
    );

    if (membership.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User is not a member of this group.",
      });
    }

    if (membership[0].role === "admin") {
      const [admins] = await pool.query(
        "SELECT COUNT(*) AS adminCount FROM `group_members` WHERE group_id = ? AND role = 'admin'",
        [groupId]
      );

      if (admins[0].adminCount <= 1) {
        return res.status(400).json({
          success: false,
          message:
            "You are the only admin. Assign another admin before leaving, or delete the group.",
        });
      }
    }

    await pool.query(
      "DELETE FROM `group_members` WHERE group_id = ? AND user_id = ?",
      [groupId, userId]
    );

    return res
      .status(200)
      .json({ success: true, message: "Exited group successfully." });
  } catch (error) {
    console.error("UserExitsGroup Error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error." });
  }
};

export const UserDeleteGroup = async (req, res) => {
  const { groupId } = req.body;
  const userId = req.user.id;

  if (!groupId) {
    return res
      .status(400)
      .json({ success: false, message: "Group ID is required." });
  }

  const pool = await DBconnection();
  try {
    const [membership] = await pool.query(
      "SELECT role FROM `group_members` WHERE group_id = ? AND user_id = ?",
      [groupId, userId]
    );

    if (membership.length === 0 || membership[0].role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Only a group admin can delete this group.",
      });
    }

    const [result] = await pool.query("DELETE FROM `groups` WHERE id = ?", [
      groupId,
    ]);

    if (result.affectedRows === 0) {
      return res
        .status(404)
        .json({ success: false, message: "Group not found." });
    }

    return res
      .status(200)
      .json({ success: true, message: "Group deleted successfully." });
  } catch (error) {
    console.error("UserDeleteGroup Error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error." });
  }
};

export const UserUpdateGroup = async (req, res) => {
  const { groupId, name, description, is_private, is_protected } = req.body;
  const userId = req.user.id;

  if (!groupId) {
    return res
      .status(400)
      .json({ success: false, message: "Group ID is required." });
  }

  const pool = await DBconnection();
  const conn = await pool.getConnection();
  let transactionStarted = false;

  try {
    const [membership] = await conn.query(
      "SELECT role FROM `group_members` WHERE group_id = ? AND user_id = ?",
      [groupId, userId]
    );

    if (membership.length === 0 || membership[0].role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Only a group admin can update group details.",
      });
    }

    const groupUpdates = [];
    const groupValues = [];
    const activityUpdates = [];
    const activityValues = [];

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res
          .status(400)
          .json({ success: false, message: "Group name cannot be empty." });
      }
      const trimmedName = name.trim();
      groupUpdates.push("name = ?");
      groupValues.push(trimmedName);
      activityUpdates.push("name = ?");
      activityValues.push(trimmedName);
    }

    if (description !== undefined) {
      groupUpdates.push("description = ?");
      groupValues.push(
        typeof description === "string" ? description.trim() : null
      );
    }

    if (is_private !== undefined) {
      groupUpdates.push("is_private = ?");
      groupValues.push(Boolean(is_private));
    }

    if (is_protected !== undefined) {
      activityUpdates.push("is_protected = ?");
      activityValues.push(is_protected ? 1 : 0);
    }

    if (groupUpdates.length === 0 && activityUpdates.length === 0) {
      return res
        .status(400)
        .json({ success: false, message: "No fields provided to update." });
    }

    await conn.beginTransaction();
    transactionStarted = true;

    if (groupUpdates.length > 0) {
      groupValues.push(groupId);
      await conn.query(
        `UPDATE \`groups\` SET ${groupUpdates.join(", ")} WHERE id = ?`,
        groupValues
      );
    }

    if (activityUpdates.length > 0) {
      activityValues.push(groupId);
      await conn.query(
        `UPDATE \`group_activity\` SET ${activityUpdates.join(", ")} WHERE group_id = ?`,
        activityValues
      );
    }

    await conn.commit();

    return res
      .status(200)
      .json({ success: true, message: "Group updated successfully." });
  } catch (error) {
    if (transactionStarted) await conn.rollback();
    console.error("UserUpdateGroup Error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error." });
  } finally {
    if (conn) conn.release();
  }
};

export const GetUserGroups = async (req, res) => {
  const userId = req.user.id;
  const pool = await DBconnection();

  try {
    const [groups] = await pool.query(
      `SELECT 
         g.id, g.name, g.description, g.is_private, g.created_by, g.created_at,
         gm.role AS user_role, gm.joined_at,
         COUNT(all_gm.id) AS member_count
       FROM \`groups\` g
       INNER JOIN \`group_members\` gm ON g.id = gm.group_id AND gm.user_id = ?
       LEFT JOIN \`group_members\` all_gm ON g.id = all_gm.group_id
       GROUP BY g.id, gm.role, gm.joined_at
       ORDER BY gm.joined_at DESC`,
      [userId]
    );

    return res
      .status(200)
      .json({ success: true, count: groups.length, data: groups });
  } catch (error) {
    console.error("GetUserGroups Error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error." });
  }
};

export const GetGroupDetails = async (req, res) => {
  const { groupId } = req.params;
  const userId = req.user.id;
  const pool = await DBconnection();

  try {
    const [groups] = await pool.query("SELECT * FROM `groups` WHERE id = ?", [
      groupId,
    ]);

    if (groups.length === 0) {
      return res
        .status(404)
        .json({ success: false, message: "Group not found." });
    }

    const group = groups[0];

    if (group.is_private) {
      const [isMember] = await pool.query(
        "SELECT id FROM `group_members` WHERE group_id = ? AND user_id = ?",
        [groupId, userId]
      );

      if (isMember.length === 0) {
        return res.status(403).json({
          success: false,
          message: "Access denied to private group.",
        });
      }
    }

    const [members] = await pool.query(
      `SELECT gm.user_id, gm.role, gm.joined_at, u.name, u.email 
       FROM \`group_members\` gm 
       LEFT JOIN users u ON gm.user_id = u.id 
       WHERE gm.group_id = ?`,
      [groupId]
    );

    return res.status(200).json({
      success: true,
      data: { ...group, members },
    });
  } catch (error) {
    console.error("GetGroupDetails Error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error." });
  }
};

export const SearchGroups = async (req, res) => {
  const { q = "", limit = 20, offset = 0 } = req.query;
  const pool = await DBconnection();

  try {
    const searchTerm = `%${String(q).trim()}%`;
    const parsedLimit = Math.min(Math.max(1, parseInt(limit, 10) || 20), 100);
    const parsedOffset = Math.max(0, parseInt(offset, 10) || 0);

    const [groups] = await pool.query(
      `SELECT 
         g.id, g.name, g.description, g.created_at,
         COUNT(gm.id) AS member_count
       FROM \`groups\` g
       LEFT JOIN \`group_members\` gm ON g.id = gm.group_id
       WHERE g.is_private = FALSE AND (g.name LIKE ? OR g.description LIKE ?)
       GROUP BY g.id
       ORDER BY member_count DESC, g.created_at DESC
       LIMIT ? OFFSET ?`,
      [searchTerm, searchTerm, parsedLimit, parsedOffset]
    );

    return res
      .status(200)
      .json({ success: true, count: groups.length, data: groups });
  } catch (error) {
    console.error("SearchGroups Error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error." });
  }
};
