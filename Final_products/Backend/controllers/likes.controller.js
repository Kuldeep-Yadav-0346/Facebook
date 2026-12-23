import crypto from "crypto";
import { DBconnection } from "../db/DbConnection.js";

const ensureLIKETable = async (pool) => {
	await pool.query(`
    CREATE TABLE IF NOT EXISTS \`like\` (
      id VARCHAR(36) PRIMARY KEY,
      user_id VARCHAR(36) NOT NULL,
      post_id VARCHAR(36) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY unique_user_post_like (user_id, post_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (post_id) REFERENCES post(post_id) ON DELETE CASCADE
    )
  `);
};

export const UserLikepost = async (req, res) => {
	try {
		const user_id = req.user?.id || req.body.user_id;
		const { post_id } = req.body;
   
	
		if (!user_id || !post_id) {
			return res
				.status(400)
				.json({ message: "user_id and post_id are required" });
		}

		const pool = await DBconnection();
		await ensureLIKETable(pool);

		const id = crypto.randomUUID();

		const [result] = await pool.query(
			"INSERT IGNORE INTO `like` (id, user_id, post_id) VALUES (?, ?, ?)",
			[id, user_id, post_id],
		);

		if (result.affectedRows === 0) {
			return res
				.status(200)
				.json({ message: "Post is already liked by this user" });
		}

		return res.status(201).json({
			message: "Post liked successfully",
			likeId: id,
		});
	} catch (error) {
		return res
			.status(500)
			.json({ message: "Internal server error", error: error.message });
	}
};

export const AllLikedpost = async (req, res) => {
	try {
		const user_id = req.user?.id || req.query.user_id || req.body.user_id;

		if (!user_id) {
			return res.status(400).json({ message: "user_id is required" });
		}

		const pool = await DBconnection();
		await ensureLIKETable(pool);

		const [likedPosts] = await pool.query(
			`SELECT p.*, u.username, u.name, u.avatar_url, l.created_at AS liked_at 
       FROM \`like\` l
       INNER JOIN post p ON l.post_id = p.post_id
       INNER JOIN users u ON p.user_id = u.id
       WHERE l.user_id = ?
       ORDER BY l.created_at DESC`,
			[user_id],
		);

		return res.status(200).json({
			count: likedPosts.length,
			likedPosts,
		});
	} catch (error) {
		return res
			.status(500)
			.json({ message: "Internal server error", error: error.message });
	}
};

export const Userdislikepost = async (req, res) => {
	try {
		const user_id = req.user?.id || req.body.user_id;
		const { post_id } = req.body;

		if (!user_id || !post_id) {
			return res
				.status(400)
				.json({ message: "user_id and post_id are required" });
		}

		const pool = await DBconnection();
		await ensureLIKETable(pool);

		const [result] = await pool.query(
			"DELETE FROM `like` WHERE user_id = ? AND post_id = ?",
			[user_id, post_id],
		);

		if (result.affectedRows === 0) {
			return res.status(404).json({ message: "Like record not found" });
		}

		return res.status(200).json({ message: "Post unliked successfully" });
	} catch (error) {
		return res
			.status(500)
			.json({ message: "Internal server error", error: error.message });
	}
};
