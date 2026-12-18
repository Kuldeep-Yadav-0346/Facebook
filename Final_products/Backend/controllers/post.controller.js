import crypto from "crypto";
import { DBconnection } from "../db/DbConnection.js";

export const UserCreatepost = async (req, res) => {
	try {
		const { user_id, title, post_body } = req.body;

		if (!user_id || !title) {
			return res
				.status(400)
				.json({ message: "user_id and title are required" });
		}

		const pool = await DBconnection();

		await pool.query(`
      CREATE TABLE IF NOT EXISTS post (
        post_id VARCHAR(36) PRIMARY KEY,
        user_id VARCHAR(36) NOT NULL,
        title VARCHAR(100) NOT NULL,
        post_body TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

		const postID = crypto.randomUUID();

		await pool.query(
			"INSERT INTO post (post_id, user_id, title, post_body) VALUES (?, ?, ?, ?)",
			[postID, user_id, title, post_body || null],
		);

		return res.status(201).json({
			message: "Post created successfully",
			post_id: postID,
		});
	} catch (error) {
		if (error.code === "ER_NO_REFERENCED_ROW_2") {
			return res.status(404).json({ message: "User not found" });
		}
		return res.status(500).json({ message: error.message });
	}
};

export const UserPostCreated = async (req, res) => {
	try {
		const user_id =
			req.params.user_id ||
			req.query.user_id ||
			req.body?.user_id ||
			req.user?.id;

		if (!user_id) {
			return res.status(400).json({ message: "user_id is required" });
		}

		const pool = await DBconnection();

		const [user_posts] = await pool.query(
			`SELECT post.*, users.username, users.name, users.avatar_url
			 FROM post
			 JOIN users ON post.user_id = users.id
			 WHERE post.user_id = ?
			 ORDER BY post.created_at DESC`,
			[user_id],
		);

		return res.status(200).json({
			message: "Posts fetched successfully",
			user_posts,
		});
	} catch (error) {
		return res.status(500).json({ message: error.message });
	}
};

export const GetAllpost = async (req, res) => {
	try {
		const pool = await DBconnection();

		const [allpost] = await pool.query(`
      SELECT post.*, users.username, users.name, users.avatar_url 
      FROM post 
      JOIN users ON post.user_id = users.id 
      ORDER BY post.created_at DESC
    `);

		return res.status(200).json({
			user_posts: allpost,
		});
	} catch (error) {
		return res.status(500).json({ message: error.message });
	}
};

export const UpdateUserPost = async (req, res) => {
	try {
		const post_id = req.params.id || req.body?.post_id;
		const { title, post_body } = req.body;

		if (!post_id) {
			return res.status(400).json({ message: "post_id is required" });
		}

		if (!title && post_body === undefined) {
			return res.status(400).json({ message: "Nothing to update" });
		}

		const pool = await DBconnection();

		const [existing] = await pool.query(
			"SELECT * FROM post WHERE post_id = ?",
			[post_id],
		);

		if (existing.length === 0) {
			return res.status(404).json({ message: "Post not found" });
		}

		const updatedTitle = title || existing[0].title;
		const updatedBody =
			post_body !== undefined ? post_body : existing[0].post_body;

		await pool.query(
			"UPDATE post SET title = ?, post_body = ? WHERE post_id = ?",
			[updatedTitle, updatedBody, post_id],
		);

		return res.status(200).json({
			message: "Post updated successfully",
			post_id,
		});
	} catch (error) {
		return res.status(500).json({ message: error.message });
	}
};

export const DeleteUserPost = async (req, res) => {
	try {
		const post_id = req.params.id || req.body?.post_id;

		if (!post_id) {
			return res.status(400).json({ message: "post_id is required" });
		}

		const pool = await DBconnection();

		const [result] = await pool.query("DELETE FROM post WHERE post_id = ?", [
			post_id,
		]);

		if (result.affectedRows === 0) {
			return res.status(404).json({ message: "Post not found" });
		}

		return res.status(200).json({
			message: "Post deleted successfully",
			post_id,
		});
	} catch (error) {
		return res.status(500).json({ message: error.message });
	}
};

export const SearchPost = async (req, res) => {
	try {
		const post_title = req.query.title || req.body?.post_title;

		if (!post_title || post_title.trim() === "") {
			return res.status(400).json({ message: "Search title is required" });
		}

		const pool = await DBconnection();
		const [posts] = await pool.query(
			`SELECT post.*, users.username, users.name, users.avatar_url
			 FROM post
			 JOIN users ON post.user_id = users.id
			 WHERE post.title LIKE ?
			 ORDER BY post.created_at DESC`,
			[`%${post_title.trim()}%`],
		);

		return res.status(200).json({
			posts,
		});
	} catch (error) {
		return res.status(500).json({ message: error.message });
	}
};
