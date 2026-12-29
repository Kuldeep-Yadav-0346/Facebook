import crypto from "crypto";
import { DBconnection } from "../db/DbConnection.js";

const ensureCommentsTable = async (pool) => {
	await pool.query(`
      CREATE TABLE IF NOT EXISTS comments (
        id VARCHAR(255) PRIMARY KEY,
        post_id VARCHAR(255) NOT NULL,
        parent_comment_id VARCHAR(255) NULL,
        user_id VARCHAR(255) NOT NULL,
        content TEXT NOT NULL,
        like_count INT DEFAULT 0,
        published_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (post_id) REFERENCES post(post_id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (parent_comment_id) REFERENCES comments(id) ON DELETE CASCADE
      )
    `);
};

export const GetPostComments = async (req, res) => {
	try {
		const post_id = req.params.postId || req.query.post_id;

		if (!post_id) {
			return res.status(400).json({ message: "post_id is required" });
		}

		const pool = await DBconnection();
		await ensureCommentsTable(pool);

		const [comments] = await pool.query(
			`SELECT c.*, u.username AS authorUsername, u.name AS authorName, u.avatar_url
			 FROM comments c
			 JOIN users u ON c.user_id = u.id
			 WHERE c.post_id = ?
			 ORDER BY c.published_at ASC`,
			[post_id],
		);

		return res.status(200).json({
			count: comments.length,
			comments,
		});
	} catch (error) {
		return res.status(500).json({ message: error.message });
	}
};

export const UserCreatecomment = async (req, res) => {
	try {
		const { post_id, user_id, content, parent_comment_id } = req.body;
		const resolvedUserId = req.user?.id || user_id;

		if (!post_id || !resolvedUserId || !content) {
			return res.status(400).json({
				message: "post_id, user_id, and content are required",
			});
		}

		const pool = await DBconnection();
		await ensureCommentsTable(pool);

		const commentId = crypto.randomUUID();

		await pool.query(
			`INSERT INTO comments (id, post_id, parent_comment_id, user_id, content) VALUES (?, ?, ?, ?, ?)`,
			[
				commentId,
				post_id,
				parent_comment_id || null,
				resolvedUserId,
				content,
			],
		);

		return res.status(201).json({
			message: "Comment created successfully",
			comment_id: commentId,
		});
	} catch (error) {
		if (error.code === "ER_NO_REFERENCED_ROW_2") {
			return res.status(404).json({
				message: "Referenced post, user, or parent comment not found",
			});
		}
		return res.status(500).json({ message: error.message });
	}
};

export const UserDeletecomment = async (req, res) => {
	try {
		const comment_id = req.params.id || req.body?.comment_id;

		if (!comment_id) {
			return res.status(400).json({ message: "comment_id is required" });
		}

		const pool = await DBconnection();
		await ensureCommentsTable(pool);

		const [result] = await pool.query(`DELETE FROM comments WHERE id = ?`, [
			comment_id,
		]);

		if (result.affectedRows === 0) {
			return res.status(404).json({ message: "Comment not found" });
		}

		return res.status(200).json({
			message: "Comment deleted successfully",
			comment_id,
		});
	} catch (error) {
		return res.status(500).json({ message: error.message });
	}
};

export const UserUpdateComment = async (req, res) => {
	try {
		const comment_id = req.params.id || req.body?.comment_id;
		const { content } = req.body;

		if (!comment_id) {
			return res.status(400).json({ message: "comment_id is required" });
		}

		if (!content || content.trim() === "") {
			return res
				.status(400)
				.json({ message: "Valid content is required to update" });
		}

		const pool = await DBconnection();
		await ensureCommentsTable(pool);

		const [existing] = await pool.query(`SELECT * FROM comments WHERE id = ?`, [
			comment_id,
		]);

		if (existing.length === 0) {
			return res.status(404).json({ message: "Comment not found" });
		}

		await pool.query(`UPDATE comments SET content = ? WHERE id = ?`, [
			content,
			comment_id,
		]);

		return res.status(200).json({
			message: "Comment updated successfully",
			comment_id,
		});
	} catch (error) {
		return res.status(500).json({ message: error.message });
	}
};
