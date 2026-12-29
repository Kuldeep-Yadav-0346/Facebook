import crypto from "crypto";
import fs from "fs";
import path from "path";
import { DBconnection } from "../db/DbConnection.js";
import { broadcastToGroup } from "../scokets/groups.scokets.js";

export const ensureMessageAndActivityTables = async (pool) => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS \`group_activity\` (
      id VARCHAR(36) PRIMARY KEY,
      group_id VARCHAR(36) NOT NULL UNIQUE,
      name VARCHAR(255) NOT NULL,
      is_protected TINYINT(1) NOT NULL DEFAULT 0,
      has_initial_message TINYINT(1) NOT NULL DEFAULT 0,
      message_count INT NOT NULL DEFAULT 0,
      last_activity_at DATETIME NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_inactive_check (is_protected, has_initial_message, created_at),
      FOREIGN KEY (group_id) REFERENCES \`groups\`(id) ON DELETE CASCADE
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS \`group_messages\` (
      id VARCHAR(36) PRIMARY KEY,
      group_id VARCHAR(36) NOT NULL,
      sender_id VARCHAR(36) NULL,
      content TEXT NULL,
      message_type ENUM('text', 'image', 'file', 'system') DEFAULT 'text',
      media_url VARCHAR(500) NULL,
      tagged_user_ids JSON NULL,
      reply_to_id VARCHAR(36) NULL,
      is_edited BOOLEAN DEFAULT FALSE,
      deleted_at TIMESTAMP NULL DEFAULT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_group_created (group_id, created_at),
      FOREIGN KEY (group_id) REFERENCES \`groups\`(id) ON DELETE CASCADE,
      FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE SET NULL,
      FOREIGN KEY (reply_to_id) REFERENCES \`group_messages\`(id) ON DELETE SET NULL
    );
  `);
};

 const verifyMembership = async (db, groupId, userId) => {
  const [rows] = await db.query(
    "SELECT role FROM `group_members` WHERE group_id = ? AND user_id = ?",
    [groupId, userId]
  );
  return rows[0] || null;
};

const removeUploadedFile = (file) => {
  if (file && file.path && fs.existsSync(file.path)) {
    fs.unlinkSync(file.path);
  }
};

const removeFileByMediaUrl = (mediaUrl) => {
  if (!mediaUrl || typeof mediaUrl !== "string") return;
  const uploadsDir = path.join(process.cwd(), "uploads", "group-media");
  const safeFileName = path.basename(mediaUrl);
  const fullPath = path.join(uploadsDir, safeFileName);

  if (fs.existsSync(fullPath)) {
    fs.unlinkSync(fullPath);
  }
};

export const Membersendmessage = async (req, res) => {
  const { groupId, content = null, reply_to_id = null } = req.body;
  const userId = req.user.id;
  const uploadedFile = req.file;

  if (!groupId) {
    removeUploadedFile(uploadedFile);
    return res.status(400).json({
      success: false,
      message: "Group ID is required.",
    });
  }

  const trimmedContent = typeof content === "string" ? content.trim() : null;
  let message_type = "text";
  let cleanMediaUrl = null;

  if (uploadedFile) {
    message_type = uploadedFile.mimetype.startsWith("image/") ? "image" : "file";
    cleanMediaUrl = `/uploads/group-media/${uploadedFile.filename}`;
  } else if (req.body.message_type === "system") {
    message_type = "system";
  }

  if (!trimmedContent && !cleanMediaUrl) {
    return res.status(400).json({
      success: false,
      message: "Message must include text content or an uploaded file.",
    });
  }

  const pool = await DBconnection();
  const conn = pool.getConnection ? await pool.getConnection() : pool;
  let transactionStarted = false;

  try {
    await ensureMessageAndActivityTables(conn);

    const member = await verifyMembership(conn, groupId, userId);
    if (!member) {
      removeUploadedFile(uploadedFile);
      return res.status(403).json({
        success: false,
        message: "You must be a member of this group to send messages.",
      });
    }

    if (reply_to_id) {
      const [parentMsg] = await conn.query(
        `SELECT id FROM \`group_messages\` 
         WHERE id = ? AND group_id = ? AND deleted_at IS NULL`,
        [reply_to_id, groupId]
      );
      if (parentMsg.length === 0) {
        removeUploadedFile(uploadedFile);
        return res.status(404).json({
          success: false,
          message: "Replied-to message not found in this group.",
        });
      }
    }

    await conn.beginTransaction();
    transactionStarted = true;

    const messageId = crypto.randomUUID();
    await conn.query(
      `INSERT INTO \`group_messages\` 
       (id, group_id, sender_id, content, message_type, media_url, reply_to_id) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        messageId,
        groupId,
        userId,
        trimmedContent,
        message_type,
        cleanMediaUrl,
        reply_to_id || null,
      ]
    );

    await conn.query(
      `UPDATE \`group_activity\` 
       SET has_initial_message = 1, message_count = message_count + 1, last_activity_at = NOW() 
       WHERE group_id = ?`,
      [groupId]
    );

    await conn.commit();
    transactionStarted = false;

    const payload = {
      id: messageId,
      group_id: groupId,
      sender_id: userId,
      sender_name: req.user?.name || req.user?.username || "Member",
      sender_avatar_url: req.user?.avatar_url || null,
      content: trimmedContent,
      message_type,
      media_url: cleanMediaUrl,
      reply_to_id: reply_to_id || null,
      created_at: new Date(),
    };

    broadcastToGroup(groupId, "new_message", payload);

    return res.status(201).json({
      success: true,
      message: "Message sent successfully.",
      data: payload,
    });
  } catch (error) {
    if (transactionStarted) await conn.rollback();
    removeUploadedFile(uploadedFile);
    console.error("Membersendmessage Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  } finally {
    if (conn.release) conn.release();
  }
};

export const MemberTagtomembers = async (req, res) => {
  const { groupId, content, taggedUserIds = [], reply_to_id = null } = req.body;
  const userId = req.user.id;

  if (!groupId || typeof content !== "string" || !content.trim()) {
    return res.status(400).json({
      success: false,
      message: "Group ID and message content are required.",
    });
  }

  if (!Array.isArray(taggedUserIds) || taggedUserIds.length === 0) {
    return res.status(400).json({
      success: false,
      message: "At least one member ID must be tagged.",
    });
  }

  const pool = await DBconnection();
  const conn = pool.getConnection ? await pool.getConnection() : pool;
  let transactionStarted = false;

  try {
    await ensureMessageAndActivityTables(conn);

    const member = await verifyMembership(conn, groupId, userId);
    if (!member) {
      return res.status(403).json({
        success: false,
        message: "You must be a member of this group to tag members.",
      });
    }

    if (reply_to_id) {
      const [parentMsg] = await conn.query(
        `SELECT id FROM \`group_messages\` 
         WHERE id = ? AND group_id = ? AND deleted_at IS NULL`,
        [reply_to_id, groupId]
      );
      if (parentMsg.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Replied-to message not found in this group.",
        });
      }
    }

    const [validMembers] = await conn.query(
      `SELECT user_id FROM \`group_members\` WHERE group_id = ? AND user_id IN (?)`,
      [groupId, taggedUserIds]
    );

    const verifiedIds = validMembers.map((m) => m.user_id);
    if (verifiedIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: "None of the tagged users belong to this group.",
      });
    }

    await conn.beginTransaction();
    transactionStarted = true;

    const messageId = crypto.randomUUID();
    const trimmedContent = content.trim();

    await conn.query(
      `INSERT INTO \`group_messages\` 
       (id, group_id, sender_id, content, message_type, tagged_user_ids, reply_to_id) 
       VALUES (?, ?, ?, ?, 'text', ?, ?)`,
      [
        messageId,
        groupId,
        userId,
        trimmedContent,
        JSON.stringify(verifiedIds),
        reply_to_id || null,
      ]
    );

    await conn.query(
      `UPDATE \`group_activity\` 
       SET has_initial_message = 1, message_count = message_count + 1, last_activity_at = NOW() 
       WHERE group_id = ?`,
      [groupId]
    );

    await conn.commit();
    transactionStarted = false;

    const payload = {
      id: messageId,
      group_id: groupId,
      sender_id: userId,
      sender_name: req.user?.name || req.user?.username || "Member",
      sender_avatar_url: req.user?.avatar_url || null,
      content: trimmedContent,
      message_type: "text",
      tagged_user_ids: verifiedIds,
      reply_to_id: reply_to_id || null,
      created_at: new Date(),
    };

    broadcastToGroup(groupId, "new_message", payload);

    return res.status(201).json({
      success: true,
      message: "Tagged message sent successfully.",
      data: payload,
    });
  } catch (error) {
    if (transactionStarted) await conn.rollback();
    console.error("MemberTagtomembers Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  } finally {
    if (conn.release) conn.release();
  }
};

export const MemberEditmessage = async (req, res) => {
  const { messageId, content } = req.body;
  const userId = req.user.id;

  if (!messageId || typeof content !== "string" || !content.trim()) {
    return res.status(400).json({
      success: false,
      message: "Message ID and updated content are required.",
    });
  }

  const pool = await DBconnection();
  try {
    const [messages] = await pool.query(
      `SELECT id, group_id, sender_id FROM \`group_messages\` 
       WHERE id = ? AND deleted_at IS NULL`,
      [messageId]
    );

    if (messages.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Message not found.",
      });
    }

    if (messages[0].sender_id !== userId) {
      return res.status(403).json({
        success: false,
        message: "You can only edit your own messages.",
      });
    }

    const trimmedContent = content.trim();

    await pool.query(
      `UPDATE \`group_messages\` SET content = ?, is_edited = TRUE WHERE id = ?`,
      [trimmedContent, messageId]
    );

    await pool.query(
      `UPDATE \`group_activity\` SET last_activity_at = NOW() WHERE group_id = ?`,
      [messages[0].group_id]
    );

    broadcastToGroup(messages[0].group_id, "message_updated", {
      messageId,
      groupId: messages[0].group_id,
      content: trimmedContent,
      is_edited: true,
    });

    return res.status(200).json({
      success: true,
      message: "Message updated successfully.",
    });
  } catch (error) {
    console.error("MemberEditmessage Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  } finally {
    if (pool.release) pool.release();
  }
};

export const MembersDeleteMessage = async (req, res) => {
  const { messageId } = req.body;
  const userId = req.user.id;

  if (!messageId) {
    return res.status(400).json({
      success: false,
      message: "Message ID is required.",
    });
  }

  const pool = await DBconnection();
  try {
    const [messages] = await pool.query(
      `SELECT id, group_id, sender_id, media_url FROM \`group_messages\` 
       WHERE id = ? AND deleted_at IS NULL`,
      [messageId]
    );

    if (messages.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Message not found.",
      });
    }

    const msg = messages[0];
    const member = await verifyMembership(pool, msg.group_id, userId);

    if (!member || (msg.sender_id !== userId && member.role !== "admin")) {
      return res.status(403).json({
        success: false,
        message: "Only the sender or a group admin can delete this message.",
      });
    }

    await pool.query(
      `UPDATE \`group_messages\` 
       SET deleted_at = NOW(), content = NULL, media_url = NULL 
       WHERE id = ?`,
      [messageId]
    );

    removeFileByMediaUrl(msg.media_url);

    broadcastToGroup(msg.group_id, "message_deleted", {
      messageId,
      groupId: msg.group_id,
    });

    return res.status(200).json({
      success: true,
      message: "Message deleted successfully.",
    });
  } catch (error) {
    console.error("MembersDeleteMassage Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  } finally {
    if (pool.release) pool.release();
  }
};

export const GetGroupMessages = async (req, res) => {
  const { groupId } = req.params;
  const { limit = 50, offset = 0 } = req.query;
  const userId = req.user.id;

  const pool = await DBconnection();
  try {
    const member = await verifyMembership(pool, groupId, userId);
    if (!member) {
      return res.status(403).json({
        success: false,
        message: "Access denied to group messages.",
      });
    }

    const parsedLimit = Math.min(Math.max(1, parseInt(limit, 10) || 50), 100);
    const parsedOffset = Math.max(0, parseInt(offset, 10) || 0);

    const [messages] = await pool.query(
      `SELECT 
        gm.id, gm.group_id, gm.sender_id, gm.content, gm.message_type, 
        gm.media_url, gm.tagged_user_ids, gm.reply_to_id, gm.is_edited, 
        gm.created_at, gm.updated_at,
        u.name AS sender_name,
        u.avatar_url AS sender_avatar_url,
        parent.content AS reply_to_content,
        parent_user.name AS reply_to_sender_name
      FROM \`group_messages\` gm
      LEFT JOIN users u ON gm.sender_id = u.id
      LEFT JOIN \`group_messages\` parent 
        ON gm.reply_to_id = parent.id AND parent.deleted_at IS NULL
      LEFT JOIN users parent_user ON parent.sender_id = parent_user.id
      WHERE gm.group_id = ? AND gm.deleted_at IS NULL
      ORDER BY gm.created_at DESC
      LIMIT ? OFFSET ?`,
      [groupId, parsedLimit, parsedOffset]
    );

    return res.status(200).json({
      success: true,
      count: messages.length,
      data: messages,
    });
  } catch (error) {
    console.error("GetGroupMessages Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  } finally {
    if (pool.release) pool.release();
  }
};

export const GetGroupActivityStatus = async (req, res) => {
  const { groupId } = req.params;
  const userId = req.user?.id;

  const pool = await DBconnection();
  try {
    if (userId) {
      const member = await verifyMembership(pool, groupId, userId);
      if (!member) {
        return res.status(403).json({
          success: false,
          message: "Access denied to group activity status.",
        });
      }
    }

    const [rows] = await pool.query(
      `SELECT ga.*,
        TIMESTAMPDIFF(
          HOUR,
          NOW(),
          DATE_ADD(ga.created_at, INTERVAL 7 DAY)
        ) AS hours_until_auto_delete
      FROM \`group_activity\` ga
      WHERE ga.group_id = ?`,
      [groupId]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Group activity record not found.",
      });
    }

    const activity = rows[0];
    const willAutoDelete =
      activity.is_protected === 0 && activity.has_initial_message === 0;

    return res.status(200).json({
      success: true,
      data: {
        ...activity,
        will_auto_delete_if_inactive: willAutoDelete,
        hours_remaining: willAutoDelete
          ? Math.max(0, activity.hours_until_auto_delete)
          : null,
      },
    });
  } catch (error) {
    console.error("GetGroupActivityStatus Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  } finally {
    if (pool.release) pool.release();
  }
};

export const RunInactiveGroupCleanupNow = async (req, res) => {
  const pool = await DBconnection();
  try {
    await ensureMessageAndActivityTables(pool);

    const [result] = await pool.query(
      `DELETE g FROM \`groups\` g
       INNER JOIN \`group_activity\` ga ON g.id = ga.group_id
       WHERE ga.is_protected = 0
         AND ga.has_initial_message = 0
         AND ga.created_at < DATE_SUB(NOW(), INTERVAL 7 DAY)`
    );

    return res.status(200).json({
      success: true,
      message: "Inactive group cleanup completed.",
      deletedCount: result.affectedRows || 0,
    });
  } catch (error) {
    console.error("RunInactiveGroupCleanupNow Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};
