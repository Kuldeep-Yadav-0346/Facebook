import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DBconnection } from "../db/DbConnection.js";

const ensureSparkTables = async (db) => {
	await db.query(`
    CREATE TABLE IF NOT EXISTS \`sparks\` (
      id VARCHAR(36) PRIMARY KEY,
      user_id VARCHAR(36) NOT NULL,
      caption TEXT NULL,
      music_label VARCHAR(160) NULL,
      media_type ENUM('video', 'image') NOT NULL DEFAULT 'video',
      media_url VARCHAR(500) NOT NULL,
      shares_count INT NOT NULL DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_sparks_created (created_at),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

	await db.query(`
    CREATE TABLE IF NOT EXISTS \`spark_tags\` (
      id VARCHAR(36) PRIMARY KEY,
      spark_id VARCHAR(36) NOT NULL,
      tagged_user_id VARCHAR(36) NOT NULL,
      tagged_by_user_id VARCHAR(36) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY unique_spark_tag (spark_id, tagged_user_id),
      FOREIGN KEY (spark_id) REFERENCES \`sparks\`(id) ON DELETE CASCADE,
      FOREIGN KEY (tagged_user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (tagged_by_user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

	await db.query(`
    CREATE TABLE IF NOT EXISTS \`spark_likes\` (
      id VARCHAR(36) PRIMARY KEY,
      spark_id VARCHAR(36) NOT NULL,
      user_id VARCHAR(36) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY unique_spark_like (spark_id, user_id),
      FOREIGN KEY (spark_id) REFERENCES \`sparks\`(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

	await db.query(`
    CREATE TABLE IF NOT EXISTS \`spark_comments\` (
      id VARCHAR(36) PRIMARY KEY,
      spark_id VARCHAR(36) NOT NULL,
      user_id VARCHAR(36) NOT NULL,
      parent_comment_id VARCHAR(36) NULL,
      content TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_spark_comments_created (spark_id, created_at),
      FOREIGN KEY (spark_id) REFERENCES \`sparks\`(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (parent_comment_id) REFERENCES \`spark_comments\`(id) ON DELETE CASCADE
    );
  `);

	await db.query(`
    CREATE TABLE IF NOT EXISTS \`spark_shares\` (
      id VARCHAR(36) PRIMARY KEY,
      spark_id VARCHAR(36) NOT NULL,
      shared_by_user_id VARCHAR(36) NOT NULL,
      shared_to_user_id VARCHAR(36) NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (spark_id) REFERENCES \`sparks\`(id) ON DELETE CASCADE,
      FOREIGN KEY (shared_by_user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (shared_to_user_id) REFERENCES users(id) ON DELETE SET NULL
    );
  `);
};

const removeUploadedFile = (file) => {
	if (file?.path && fs.existsSync(file.path)) {
		fs.unlinkSync(file.path);
	}
};

const removeSparkFileByUrl = (mediaUrl) => {
	if (!mediaUrl || typeof mediaUrl !== "string") return;
	const uploadDir = path.join(process.cwd(), "uploads", "spark-media");
	const fullPath = path.join(uploadDir, path.basename(mediaUrl));
	if (fs.existsSync(fullPath)) {
		fs.unlinkSync(fullPath);
	}
};

const parseTaggedIds = (raw) => {
	if (Array.isArray(raw)) {
		return [...new Set(raw.map((v) => String(v || "").trim()).filter(Boolean))];
	}
	if (typeof raw === "string" && raw.trim()) {
		try {
			const parsed = JSON.parse(raw);
			if (Array.isArray(parsed)) {
				return [
					...new Set(parsed.map((v) => String(v || "").trim()).filter(Boolean)),
				];
			}
		} catch {
			return [
				...new Set(
					raw
						.split(",")
						.map((v) => v.trim())
						.filter(Boolean),
				),
			];
		}
	}
	return [];
};

const attachSparkRelations = async (pool, sparks, currentUserId) => {
	if (!sparks.length) return [];
	const sparkIds = sparks.map((s) => s.id);

	const [tags] = await pool.query(
		`SELECT st.spark_id, u.id AS user_id, u.username, u.name, u.avatar_url
		 FROM \`spark_tags\` st
		 JOIN users u ON st.tagged_user_id = u.id
		 WHERE st.spark_id IN (?)`,
		[sparkIds],
	);

	const [likes] = await pool.query(
		`SELECT spark_id, user_id FROM \`spark_likes\` WHERE spark_id IN (?)`,
		[sparkIds],
	);

	const [commentCounts] = await pool.query(
		`SELECT spark_id, COUNT(*) AS count
		 FROM \`spark_comments\`
		 WHERE spark_id IN (?)
		 GROUP BY spark_id`,
		[sparkIds],
	);

	const tagsBySpark = new Map();
	for (const row of tags) {
		if (!tagsBySpark.has(row.spark_id)) tagsBySpark.set(row.spark_id, []);
		tagsBySpark.get(row.spark_id).push({
			id: row.user_id,
			username: row.username,
			name: row.name,
			avatar_url: row.avatar_url,
		});
	}

	const likesBySpark = new Map();
	const likedByMeSet = new Set();
	for (const row of likes) {
		likesBySpark.set(row.spark_id, (likesBySpark.get(row.spark_id) || 0) + 1);
		if (row.user_id === currentUserId) {
			likedByMeSet.add(row.spark_id);
		}
	}

	const commentsCountBySpark = new Map();
	for (const row of commentCounts) {
		commentsCountBySpark.set(row.spark_id, Number(row.count) || 0);
	}

	return sparks.map((spark) => ({
		...spark,
		likes_count: likesBySpark.get(spark.id) || 0,
		comments_count: commentsCountBySpark.get(spark.id) || 0,
		shares_count: Number(spark.shares_count) || 0,
		liked_by_me: likedByMeSet.has(spark.id),
		tagged_users: tagsBySpark.get(spark.id) || [],
	}));
};

export const UploadSpark = async (req, res) => {
	const userId = req.user.id;
	const uploadedFile = req.file;
	const { caption = "", music_label = "", taggedUserIds } = req.body;

	if (!uploadedFile) {
		return res.status(400).json({
			success: false,
			message: "A video or image file is required to upload a Spark.",
		});
	}

	const mediaType = uploadedFile.mimetype.startsWith("video/")
		? "video"
		: "image";
	const mediaUrl = `/uploads/spark-media/${uploadedFile.filename}`;
	const cleanCaption = typeof caption === "string" ? caption.trim() : "";
	const cleanMusic =
		typeof music_label === "string" && music_label.trim()
			? music_label.trim()
			: `${req.user.name || req.user.username} · Original Spark`;

	const requestedTagIds = parseTaggedIds(taggedUserIds).filter(
		(id) => id !== userId,
	);

	const pool = await DBconnection();
	const conn = await pool.getConnection();
	let txStarted = false;

	try {
		await ensureSparkTables(conn);

		let validUsers = [];
		if (requestedTagIds.length > 0) {
			const [rows] = await conn.query(
				`SELECT id, username, name, avatar_url FROM users WHERE id IN (?)`,
				[requestedTagIds],
			);
			validUsers = rows;
		}

		await conn.beginTransaction();
		txStarted = true;

		const sparkId = crypto.randomUUID();
		await conn.query(
			`INSERT INTO \`sparks\` (id, user_id, caption, music_label, media_type, media_url)
			 VALUES (?, ?, ?, ?, ?, ?)`,
			[
				sparkId,
				userId,
				cleanCaption || null,
				cleanMusic,
				mediaType,
				mediaUrl,
			],
		);

		for (const tagged of validUsers) {
			await conn.query(
				`INSERT IGNORE INTO \`spark_tags\` (id, spark_id, tagged_user_id, tagged_by_user_id)
				 VALUES (?, ?, ?, ?)`,
				[crypto.randomUUID(), sparkId, tagged.id, userId],
			);
		}

		await conn.commit();
		txStarted = false;

		return res.status(201).json({
			success: true,
			message: "Spark uploaded successfully.",
			data: {
				id: sparkId,
				user_id: userId,
				author_name: req.user.name,
				author_username: req.user.username,
				author_avatar_url: req.user.avatar_url || null,
				caption: cleanCaption,
				music_label: cleanMusic,
				media_type: mediaType,
				media_url: mediaUrl,
				likes_count: 0,
				comments_count: 0,
				shares_count: 0,
				liked_by_me: false,
				tagged_users: validUsers,
				created_at: new Date().toISOString(),
			},
		});
	} catch (error) {
		if (txStarted) await conn.rollback();
		removeUploadedFile(uploadedFile);
		console.error("UploadSpark Error:", error);
		return res.status(500).json({
			success: false,
			message: "Internal server error.",
		});
	} finally {
		if (conn) conn.release();
	}
};

export const GetAllSparks = async (req, res) => {
	const currentUserId = req.user.id;
	const { limit = 30, offset = 0 } = req.query;

	const pool = await DBconnection();
	try {
		await ensureSparkTables(pool);

		const parsedLimit = Math.min(Math.max(1, parseInt(limit, 10) || 30), 100);
		const parsedOffset = Math.max(0, parseInt(offset, 10) || 0);

		const [rows] = await pool.query(
			`SELECT s.*, u.name AS author_name, u.username AS author_username, u.avatar_url AS author_avatar_url
			 FROM \`sparks\` s
			 JOIN users u ON s.user_id = u.id
			 ORDER BY s.created_at DESC
			 LIMIT ? OFFSET ?`,
			[parsedLimit, parsedOffset],
		);

		const enriched = await attachSparkRelations(pool, rows, currentUserId);

		return res.status(200).json({
			success: true,
			count: enriched.length,
			data: enriched,
		});
	} catch (error) {
		console.error("GetAllSparks Error:", error);
		return res.status(500).json({
			success: false,
			message: "Internal server error.",
		});
	}
};

export const GetUserSparks = async (req, res) => {
	const targetUserId = req.params.userId || req.user.id;
	const currentUserId = req.user.id;

	const pool = await DBconnection();
	try {
		await ensureSparkTables(pool);

		const [rows] = await pool.query(
			`SELECT s.*, u.name AS author_name, u.username AS author_username, u.avatar_url AS author_avatar_url
			 FROM \`sparks\` s
			 JOIN users u ON s.user_id = u.id
			 WHERE s.user_id = ?
			 ORDER BY s.created_at DESC`,
			[targetUserId],
		);

		const enriched = await attachSparkRelations(pool, rows, currentUserId);

		return res.status(200).json({
			success: true,
			count: enriched.length,
			data: enriched,
		});
	} catch (error) {
		console.error("GetUserSparks Error:", error);
		return res.status(500).json({
			success: false,
			message: "Internal server error.",
		});
	}
};

export const DeleteSpark = async (req, res) => {
	const { sparkId } = req.params;
	const userId = req.user.id;

	const pool = await DBconnection();
	try {
		await ensureSparkTables(pool);

		const [existing] = await pool.query(
			`SELECT id, user_id, media_url FROM \`sparks\` WHERE id = ?`,
			[sparkId],
		);

		if (existing.length === 0) {
			return res.status(404).json({
				success: false,
				message: "Spark not found.",
			});
		}

		if (existing[0].user_id !== userId) {
			return res.status(403).json({
				success: false,
				message: "You can only delete your own Spark.",
			});
		}

		await pool.query(`DELETE FROM \`sparks\` WHERE id = ?`, [sparkId]);
		removeSparkFileByUrl(existing[0].media_url);

		return res.status(200).json({
			success: true,
			message: "Spark deleted successfully.",
			sparkId,
		});
	} catch (error) {
		console.error("DeleteSpark Error:", error);
		return res.status(500).json({
			success: false,
			message: "Internal server error.",
		});
	}
};

export const ToggleLikeSpark = async (req, res) => {
	const { sparkId } = req.params;
	const userId = req.user.id;

	const pool = await DBconnection();
	try {
		await ensureSparkTables(pool);

		const [sparkRows] = await pool.query(
			`SELECT id FROM \`sparks\` WHERE id = ?`,
			[sparkId],
		);
		if (sparkRows.length === 0) {
			return res.status(404).json({
				success: false,
				message: "Spark not found.",
			});
		}

		const [existing] = await pool.query(
			`SELECT id FROM \`spark_likes\` WHERE spark_id = ? AND user_id = ?`,
			[sparkId, userId],
		);

		let liked = false;
		if (existing.length > 0) {
			await pool.query(
				`DELETE FROM \`spark_likes\` WHERE spark_id = ? AND user_id = ?`,
				[sparkId, userId],
			);
			liked = false;
		} else {
			await pool.query(
				`INSERT INTO \`spark_likes\` (id, spark_id, user_id) VALUES (?, ?, ?)`,
				[crypto.randomUUID(), sparkId, userId],
			);
			liked = true;
		}

		const [countRows] = await pool.query(
			`SELECT COUNT(*) AS count FROM \`spark_likes\` WHERE spark_id = ?`,
			[sparkId],
		);

		return res.status(200).json({
			success: true,
			data: {
				sparkId,
				liked,
				likes_count: Number(countRows[0]?.count) || 0,
			},
		});
	} catch (error) {
		console.error("ToggleLikeSpark Error:", error);
		return res.status(500).json({
			success: false,
			message: "Internal server error.",
		});
	}
};

export const GetSparkComments = async (req, res) => {
	const { sparkId } = req.params;

	const pool = await DBconnection();
	try {
		await ensureSparkTables(pool);

		const [comments] = await pool.query(
			`SELECT sc.*, u.username AS author_username, u.name AS author_name, u.avatar_url AS author_avatar_url
			 FROM \`spark_comments\` sc
			 JOIN users u ON sc.user_id = u.id
			 WHERE sc.spark_id = ?
			 ORDER BY sc.created_at ASC`,
			[sparkId],
		);

		return res.status(200).json({
			success: true,
			count: comments.length,
			data: comments,
		});
	} catch (error) {
		console.error("GetSparkComments Error:", error);
		return res.status(500).json({
			success: false,
			message: "Internal server error.",
		});
	}
};

export const AddSparkComment = async (req, res) => {
	const { sparkId } = req.params;
	const userId = req.user.id;
	const { content, parent_comment_id = null } = req.body;

	if (typeof content !== "string" || !content.trim()) {
		return res.status(400).json({
			success: false,
			message: "Comment content is required.",
		});
	}

	const pool = await DBconnection();
	try {
		await ensureSparkTables(pool);

		const [sparkRows] = await pool.query(
			`SELECT id FROM \`sparks\` WHERE id = ?`,
			[sparkId],
		);
		if (sparkRows.length === 0) {
			return res.status(404).json({
				success: false,
				message: "Spark not found.",
			});
		}

		const commentId = crypto.randomUUID();
		const trimmedContent = content.trim();

		await pool.query(
			`INSERT INTO \`spark_comments\` (id, spark_id, user_id, parent_comment_id, content)
			 VALUES (?, ?, ?, ?, ?)`,
			[commentId, sparkId, userId, parent_comment_id || null, trimmedContent],
		);

		return res.status(201).json({
			success: true,
			message: "Comment added.",
			data: {
				id: commentId,
				spark_id: sparkId,
				user_id: userId,
				parent_comment_id: parent_comment_id || null,
				content: trimmedContent,
				author_username: req.user.username,
				author_name: req.user.name,
				author_avatar_url: req.user.avatar_url || null,
				created_at: new Date().toISOString(),
			},
		});
	} catch (error) {
		console.error("AddSparkComment Error:", error);
		return res.status(500).json({
			success: false,
			message: "Internal server error.",
		});
	}
};

export const DeleteSparkComment = async (req, res) => {
	const { sparkId, commentId } = req.params;
	const userId = req.user.id;

	const pool = await DBconnection();
	try {
		await ensureSparkTables(pool);

		const [rows] = await pool.query(
			`SELECT sc.id, sc.user_id, s.user_id AS spark_owner_id
			 FROM \`spark_comments\` sc
			 JOIN \`sparks\` s ON sc.spark_id = s.id
			 WHERE sc.id = ? AND sc.spark_id = ?`,
			[commentId, sparkId],
		);

		if (rows.length === 0) {
			return res.status(404).json({
				success: false,
				message: "Comment not found.",
			});
		}

		if (rows[0].user_id !== userId && rows[0].spark_owner_id !== userId) {
			return res.status(403).json({
				success: false,
				message: "You can only delete your own comment.",
			});
		}

		await pool.query(`DELETE FROM \`spark_comments\` WHERE id = ?`, [
			commentId,
		]);

		return res.status(200).json({
			success: true,
			message: "Comment deleted.",
			commentId,
		});
	} catch (error) {
		console.error("DeleteSparkComment Error:", error);
		return res.status(500).json({
			success: false,
			message: "Internal server error.",
		});
	}
};

export const ShareSpark = async (req, res) => {
	const { sparkId } = req.params;
	const userId = req.user.id;
	const { sharedToUserId = null } = req.body || {};

	const pool = await DBconnection();
	const conn = await pool.getConnection();
	let txStarted = false;

	try {
		await ensureSparkTables(conn);

		const [sparkRows] = await conn.query(
			`SELECT id FROM \`sparks\` WHERE id = ?`,
			[sparkId],
		);
		if (sparkRows.length === 0) {
			return res.status(404).json({
				success: false,
				message: "Spark not found.",
			});
		}

		await conn.beginTransaction();
		txStarted = true;

		await conn.query(
			`INSERT INTO \`spark_shares\` (id, spark_id, shared_by_user_id, shared_to_user_id)
			 VALUES (?, ?, ?, ?)`,
			[crypto.randomUUID(), sparkId, userId, sharedToUserId || null],
		);

		await conn.query(
			`UPDATE \`sparks\` SET shares_count = shares_count + 1 WHERE id = ?`,
			[sparkId],
		);

		const [updatedRows] = await conn.query(
			`SELECT shares_count FROM \`sparks\` WHERE id = ?`,
			[sparkId],
		);

		await conn.commit();
		txStarted = false;

		return res.status(200).json({
			success: true,
			message: sharedToUserId
				? "Spark shared with friend."
				: "Spark share recorded.",
			data: {
				sparkId,
				shares_count: Number(updatedRows[0]?.shares_count) || 0,
			},
		});
	} catch (error) {
		if (txStarted) await conn.rollback();
		console.error("ShareSpark Error:", error);
		return res.status(500).json({
			success: false,
			message: "Internal server error.",
		});
	} finally {
		if (conn) conn.release();
	}
};

export const TagFriendsOnSpark = async (req, res) => {
	const { sparkId } = req.params;
	const userId = req.user.id;
	const requestedIds = parseTaggedIds(req.body?.taggedUserIds).filter(
		(id) => id !== userId,
	);

	if (requestedIds.length === 0) {
		return res.status(400).json({
			success: false,
			message: "At least one friend user ID is required to tag.",
		});
	}

	const pool = await DBconnection();
	try {
		await ensureSparkTables(pool);

		const [sparkRows] = await pool.query(
			`SELECT id, user_id FROM \`sparks\` WHERE id = ?`,
			[sparkId],
		);
		if (sparkRows.length === 0) {
			return res.status(404).json({
				success: false,
				message: "Spark not found.",
			});
		}

		const [validUsers] = await pool.query(
			`SELECT id, username, name, avatar_url FROM users WHERE id IN (?)`,
			[requestedIds],
		);

		for (const u of validUsers) {
			await pool.query(
				`INSERT IGNORE INTO \`spark_tags\` (id, spark_id, tagged_user_id, tagged_by_user_id)
				 VALUES (?, ?, ?, ?)`,
				[crypto.randomUUID(), sparkId, u.id, userId],
			);
		}

		const [allTagged] = await pool.query(
			`SELECT u.id, u.username, u.name, u.avatar_url
			 FROM \`spark_tags\` st
			 JOIN users u ON st.tagged_user_id = u.id
			 WHERE st.spark_id = ?`,
			[sparkId],
		);

		return res.status(200).json({
			success: true,
			message: "Friends tagged on Spark.",
			data: {
				sparkId,
				tagged_users: allTagged,
			},
		});
	} catch (error) {
		console.error("TagFriendsOnSpark Error:", error);
		return res.status(500).json({
			success: false,
			message: "Internal server error.",
		});
	}
};
