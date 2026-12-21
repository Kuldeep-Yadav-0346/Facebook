import crypto from "crypto";
import { DBconnection } from "../db/DbConnection.js";

const ensureGroupMemberTables = async (pool) => {
  await pool.query(`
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

  await pool.query(`
    CREATE TABLE IF NOT EXISTS \`group_join_requests\` (
      id VARCHAR(36) PRIMARY KEY,
      group_id VARCHAR(36) NOT NULL,
      user_id VARCHAR(36) NOT NULL,
      status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY unique_group_request (group_id, user_id),
      FOREIGN KEY (group_id) REFERENCES \`groups\`(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);
};

const getMemberRole = async (pool, groupId, userId) => {
  const [rows] = await pool.query(
    "SELECT role FROM `group_members` WHERE group_id = ? AND user_id = ?",
    [groupId, userId]
  );
  return rows[0]?.role || null;
};

export const GetGroupMembers = async (req, res) => {
  const groupId = req.params.groupId || req.params.id;
  const userId = req.user.id;

  if (!groupId) {
    return res
      .status(400)
      .json({ success: false, message: "Group ID is required." });
  }

  const pool = await DBconnection();
  try {
    await ensureGroupMemberTables(pool);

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
      const role = await getMemberRole(pool, groupId, userId);
      if (!role) {
        return res.status(403).json({
          success: false,
          message: "Access denied to private group.",
        });
      }
    }

    const [members] = await pool.query(
      `SELECT gm.id AS member_id, gm.user_id, gm.role, gm.joined_at, u.name, u.email, u.username, u.avatar_url
       FROM \`group_members\` gm
       LEFT JOIN users u ON gm.user_id = u.id
       WHERE gm.group_id = ?
       ORDER BY FIELD(gm.role, 'admin', 'member'), gm.joined_at ASC`,
      [groupId]
    );

    return res.status(200).json({
      success: true,
      count: members.length,
      data: members,
    });
  } catch (error) {
    console.error("GetGroupMembers Error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error." });
  } finally {
    if (pool.release) pool.release();
  }
};

export const GetPendingRequests = async (req, res) => {
  const groupId = req.params.groupId || req.params.id;
  const userId = req.user.id;

  if (!groupId) {
    return res
      .status(400)
      .json({ success: false, message: "Group ID is required." });
  }

  const pool = await DBconnection();
  try {
    await ensureGroupMemberTables(pool);

    const requesterRole = await getMemberRole(pool, groupId, userId);
    if (requesterRole !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Only a group admin can view join requests.",
      });
    }

    const [requests] = await pool.query(
      `SELECT gjr.id AS request_id, gjr.user_id, gjr.status, gjr.created_at, u.name, u.email, u.username, u.avatar_url
       FROM \`group_join_requests\` gjr
       LEFT JOIN users u ON gjr.user_id = u.id
       WHERE gjr.group_id = ? AND gjr.status = 'pending'
       ORDER BY gjr.created_at ASC`,
      [groupId]
    );

    return res.status(200).json({
      success: true,
      count: requests.length,
      data: requests,
    });
  } catch (error) {
    console.error("GetPendingRequests Error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error." });
  } finally {
    if (pool.release) pool.release();
  }
};

export const RequestToJoinGroup = async (req, res) => {
  const groupId = req.params.groupId || req.params.id;
  const userId = req.user.id;

  if (!groupId) {
    return res
      .status(400)
      .json({ success: false, message: "Group ID is required." });
  }

  const pool = await DBconnection();
  try {
    await ensureGroupMemberTables(pool);

    const [groups] = await pool.query(
      "SELECT id, is_private FROM `groups` WHERE id = ?",
      [groupId]
    );

    if (groups.length === 0) {
      return res
        .status(404)
        .json({ success: false, message: "Group not found." });
    }

    const existingRole = await getMemberRole(pool, groupId, userId);
    if (existingRole) {
      return res.status(409).json({
        success: false,
        message: "User is already a member of this group.",
      });
    }

    if (!groups[0].is_private) {
      const memberId = crypto.randomUUID();
      await pool.query(
        "INSERT INTO `group_members` (id, group_id, user_id, role) VALUES (?, ?, ?, 'member')",
        [memberId, groupId, userId]
      );

      return res.status(200).json({
        success: true,
        message: "Joined public group successfully.",
      });
    }

    const [existingReq] = await pool.query(
      "SELECT id, status FROM `group_join_requests` WHERE group_id = ? AND user_id = ?",
      [groupId, userId]
    );

    if (existingReq.length > 0) {
      if (existingReq[0].status === "pending") {
        return res.status(409).json({
          success: false,
          message: "Join request is already pending.",
        });
      }

      await pool.query(
        "UPDATE `group_join_requests` SET status = 'pending' WHERE id = ?",
        [existingReq[0].id]
      );

      return res.status(200).json({
        success: true,
        message: "Join request submitted successfully.",
        data: { id: existingReq[0].id, group_id: groupId, user_id: userId, status: "pending" },
      });
    }

    const requestId = crypto.randomUUID();
    await pool.query(
      "INSERT INTO `group_join_requests` (id, group_id, user_id, status) VALUES (?, ?, ?, 'pending')",
      [requestId, groupId, userId]
    );

    return res.status(201).json({
      success: true,
      message: "Join request submitted successfully.",
      data: { id: requestId, group_id: groupId, user_id: userId, status: "pending" },
    });
  } catch (error) {
    console.error("RequestToJoinGroup Error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error." });
  } finally {
    if (pool.release) pool.release();
  }
};

export const AddGroupMember = async (req, res) => {
  const groupId = req.params.groupId || req.params.id;
  const requesterId = req.user.id;
  const { userId, role = "member" } = req.body;

  if (!groupId || !userId) {
    return res
      .status(400)
      .json({ success: false, message: "Group ID and user ID are required." });
  }

  const validRoles = ["admin", "member"];
  if (!validRoles.includes(role)) {
    return res.status(400).json({
      success: false,
      message: `Invalid role. Allowed roles: ${validRoles.join(", ")}.`,
    });
  }

  const pool = await DBconnection();
  try {
    await ensureGroupMemberTables(pool);

    const requesterRole = await getMemberRole(pool, groupId, requesterId);
    if (requesterRole !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Only a group admin can add members.",
      });
    }

    const existingRole = await getMemberRole(pool, groupId, userId);
    if (existingRole) {
      return res.status(409).json({
        success: false,
        message: "User is already a member of this group.",
      });
    }

    const memberId = crypto.randomUUID();
    await pool.query(
      "INSERT INTO `group_members` (id, group_id, user_id, role) VALUES (?, ?, ?, ?)",
      [memberId, groupId, userId, role]
    );

    await pool.query(
      "DELETE FROM `group_join_requests` WHERE group_id = ? AND user_id = ?",
      [groupId, userId]
    );

    return res.status(201).json({
      success: true,
      message: "Member added to group successfully.",
      data: { id: memberId, group_id: groupId, user_id: userId, role },
    });
  } catch (error) {
    console.error("AddGroupMember Error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error." });
  } finally {
    if (pool.release) pool.release();
  }
};

export const RemoveGroupMember = async (req, res) => {
  const groupId = req.params.groupId || req.params.id;
  const { memberId } = req.params;
  const requesterId = req.user.id;

  if (!groupId || !memberId) {
    return res
      .status(400)
      .json({ success: false, message: "Group ID and member ID are required." });
  }

  const pool = await DBconnection();
  try {
    await ensureGroupMemberTables(pool);

    const [target] = await pool.query(
      "SELECT user_id, role FROM `group_members` WHERE group_id = ? AND (user_id = ? OR id = ?)",
      [groupId, memberId, memberId]
    );

    if (target.length === 0) {
      return res
        .status(404)
        .json({ success: false, message: "Group member not found." });
    }

    const targetMember = target[0];

    if (requesterId !== targetMember.user_id) {
      const requesterRole = await getMemberRole(pool, groupId, requesterId);
      if (requesterRole !== "admin") {
        return res.status(403).json({
          success: false,
          message: "Only a group admin can remove other members.",
        });
      }
    }

    if (targetMember.role === "admin") {
      const [admins] = await pool.query(
        "SELECT COUNT(*) AS adminCount FROM `group_members` WHERE group_id = ? AND role = 'admin'",
        [groupId]
      );

      if (admins[0].adminCount <= 1) {
        return res.status(400).json({
          success: false,
          message:
            "Cannot remove the only admin. Assign another admin first or delete the group.",
        });
      }
    }

    await pool.query(
      "DELETE FROM `group_members` WHERE group_id = ? AND user_id = ?",
      [groupId, targetMember.user_id]
    );

    return res.status(200).json({
      success: true,
      message: "Member removed from group successfully.",
    });
  } catch (error) {
    console.error("RemoveGroupMember Error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error." });
  } finally {
    if (pool.release) pool.release();
  }
};

export const UpdateMemberRole = async (req, res) => {
  const groupId = req.params.groupId || req.params.id;
  const { memberId } = req.params;
  const { role } = req.body;
  const requesterId = req.user.id;

  const validRoles = ["admin", "member"];
  if (!role || !validRoles.includes(role)) {
    return res.status(400).json({
      success: false,
      message: `Valid role is required (${validRoles.join(", ")}).`,
    });
  }

  const pool = await DBconnection();
  try {
    await ensureGroupMemberTables(pool);

    const requesterRole = await getMemberRole(pool, groupId, requesterId);
    if (requesterRole !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Only a group admin can update member roles.",
      });
    }

    const [target] = await pool.query(
      "SELECT user_id, role FROM `group_members` WHERE group_id = ? AND (user_id = ? OR id = ?)",
      [groupId, memberId, memberId]
    );

    if (target.length === 0) {
      return res
        .status(404)
        .json({ success: false, message: "Group member not found." });
    }

    if (target[0].role === "admin" && role === "member") {
      const [admins] = await pool.query(
        "SELECT COUNT(*) AS adminCount FROM `group_members` WHERE group_id = ? AND role = 'admin'",
        [groupId]
      );

      if (admins[0].adminCount <= 1) {
        return res.status(400).json({
          success: false,
          message: "Cannot demote the only admin. Assign another admin first.",
        });
      }
    }

    await pool.query(
      "UPDATE `group_members` SET role = ? WHERE group_id = ? AND user_id = ?",
      [role, groupId, target[0].user_id]
    );

    return res.status(200).json({
      success: true,
      message: `Member role updated to '${role}'.`,
    });
  } catch (error) {
    console.error("UpdateMemberRole Error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error." });
  } finally {
    if (pool.release) pool.release();
  }
};

export const HandleJoinRequest = async (req, res) => {
  const groupId = req.params.groupId || req.params.id;
  const { requestId } = req.params;
  const { status } = req.body;
  const requesterId = req.user.id;

  const validStatuses = ["approved", "rejected"];
  if (!status || !validStatuses.includes(status)) {
    return res.status(400).json({
      success: false,
      message: `Valid status is required (${validStatuses.join(", ")}).`,
    });
  }

  const pool = await DBconnection();
  const conn = await pool.getConnection();
  let transactionStarted = false;

  try {
    await ensureGroupMemberTables(conn);

    const requesterRole = await getMemberRole(conn, groupId, requesterId);
    if (requesterRole !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Only a group admin can handle join requests.",
      });
    }

    const [requests] = await conn.query(
      "SELECT * FROM `group_join_requests` WHERE id = ? AND group_id = ?",
      [requestId, groupId]
    );

    if (requests.length === 0) {
      return res
        .status(404)
        .json({ success: false, message: "Join request not found." });
    }

    const joinRequest = requests[0];
    if (joinRequest.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: `Request has already been ${joinRequest.status}.`,
      });
    }

    await conn.beginTransaction();
    transactionStarted = true;

    await conn.query(
      "UPDATE `group_join_requests` SET status = ? WHERE id = ?",
      [status, requestId]
    );

    if (status === "approved") {
      await conn.query(
        "INSERT IGNORE INTO `group_members` (id, group_id, user_id, role) VALUES (?, ?, ?, 'member')",
        [crypto.randomUUID(), groupId, joinRequest.user_id]
      );
    }

    await conn.commit();
    transactionStarted = false;

    return res.status(200).json({
      success: true,
      message: `Join request ${status} successfully.`,
    });
  } catch (error) {
    if (transactionStarted) await conn.rollback();
    console.error("HandleJoinRequest Error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error." });
  } finally {
    if (conn) conn.release();
  }
};
