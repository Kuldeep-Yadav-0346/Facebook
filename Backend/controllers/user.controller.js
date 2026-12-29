import bcrypt from "bcrypt";
import crypto from "crypto";
import { DBconnection } from "../db/DbConnection.js";
import {
	MAX_AVATAR_BYTES,
	MAX_AVATAR_SIZE_MB,
	removeAvatarByUrl,
	removeUploadedAvatar,
} from "../middleware/avatarUpload.middleware.js";
import { sendEmail } from "../service/mail/mailer.js";
import { clearAuthCookies, generateAndSetTokens } from "../utils/tokenUtils.js";

const parseBooleanFlag = (value, fallback = false) => {
	if (typeof value === "boolean") return value;
	if (typeof value === "string") {
		if (value.toLowerCase() === "true" || value === "1") return true;
		if (value.toLowerCase() === "false" || value === "0") return false;
	}
	return fallback;
};

export const UserSignup = async (req, res) => {
	const uploadedAvatar = req.file;

	try {
		const {
			username,
			name,
			email,
			password,
			bio,
			avatar_url,
			cover_url,
			is_private,
		} = req.body;

		if (!username || !name || !email || !password) {
			removeUploadedAvatar(uploadedAvatar);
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
			[email, username],
		);

		if (existingUsers.length > 0) {
			removeUploadedAvatar(uploadedAvatar);
			return res
				.status(409)
				.json({ error: "Username or email already in use" });
		}

		const resolvedAvatarUrl = uploadedAvatar
			? `/uploads/avatars/${uploadedAvatar.filename}`
			: avatar_url || null;

		const userId = crypto.randomUUID();
		const saltRounds = 10;
		const passwordHash = await bcrypt.hash(password, saltRounds);

		await pool.query(
			`INSERT INTO users 
        (id, username, name, email, password_hash, refresh_token, bio, avatar_url, cover_url, is_private) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
			[
				userId,
				username.trim(),
				name.trim(),
				email.trim(),
				passwordHash,
				null,
				bio ? String(bio).trim().slice(0, 255) : null,
				resolvedAvatarUrl,
				cover_url || null,
				parseBooleanFlag(is_private, false),
			],
		);

		await generateAndSetTokens(res, userId);

		const message = await sendEmail(
			email,
			"Account Created Successfully",
			`Hello, ${name} from facebook`,
		);

		return res.status(201).json({
			message: "User created successfully",
			userId,
			avatar_url: resolvedAvatarUrl,
			emailverify: message,
		});
	} catch (error) {
		removeUploadedAvatar(uploadedAvatar);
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

		const [users] = await pool.query("SELECT * FROM users WHERE email = ?", [
			email,
		]);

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
		limits: {
			avatarMaxBytes: MAX_AVATAR_BYTES,
			avatarMaxMb: MAX_AVATAR_SIZE_MB,
		},
	});
};

export const UpdateUserProfile = async (req, res) => {
	const userId = req.user?.id;
	const uploadedAvatar = req.file;

	if (!userId) {
		removeUploadedAvatar(uploadedAvatar);
		return res.status(401).json({ success: false, error: "Unauthorized" });
	}

	try {
		const { name, bio, is_private, remove_avatar, avatar_url } = req.body || {};

		const pool = await DBconnection();
		const [existingRows] = await pool.query(
			`SELECT id, username, name, email, bio, avatar_url, cover_url, is_private
			 FROM users
			 WHERE id = ?`,
			[userId],
		);

		if (existingRows.length === 0) {
			removeUploadedAvatar(uploadedAvatar);
			return res.status(404).json({ success: false, error: "User not found" });
		}

		const current = existingRows[0];
		let nextName = current.name;

		if (name !== undefined) {
			const trimmedName = String(name).trim();
			if (trimmedName.length < 2 || trimmedName.length > 100) {
				removeUploadedAvatar(uploadedAvatar);
				return res.status(400).json({
					success: false,
					message: "Display name must be between 2 and 100 characters.",
				});
			}
			nextName = trimmedName;
		}

		const nextBio =
			bio !== undefined
				? String(bio).trim().slice(0, 255) || null
				: current.bio;

		const nextIsPrivate =
			is_private !== undefined
				? parseBooleanFlag(is_private, Boolean(current.is_private))
				: Boolean(current.is_private);

		const shouldRemoveAvatar = parseBooleanFlag(remove_avatar, false);
		let nextAvatarUrl = current.avatar_url;

		if (uploadedAvatar) {
			nextAvatarUrl = `/uploads/avatars/${uploadedAvatar.filename}`;
		} else if (shouldRemoveAvatar) {
			nextAvatarUrl = null;
		} else if (typeof avatar_url === "string" && avatar_url.trim()) {
			nextAvatarUrl = avatar_url.trim().slice(0, 500);
		}

		await pool.query(
			`UPDATE users
			 SET name = ?, bio = ?, avatar_url = ?, is_private = ?
			 WHERE id = ?`,
			[nextName, nextBio, nextAvatarUrl, nextIsPrivate, userId],
		);

		if (
			(uploadedAvatar || shouldRemoveAvatar) &&
			current.avatar_url &&
			current.avatar_url !== nextAvatarUrl
		) {
			removeAvatarByUrl(current.avatar_url);
		}

		const [updatedRows] = await pool.query(
			`SELECT id, username, name, email, bio, avatar_url, cover_url, is_private, created_at, updated_at
			 FROM users
			 WHERE id = ?`,
			[userId],
		);

		return res.status(200).json({
			success: true,
			message: "Profile updated successfully",
			data: updatedRows[0],
			limits: {
				avatarMaxBytes: MAX_AVATAR_BYTES,
				avatarMaxMb: MAX_AVATAR_SIZE_MB,
			},
		});
	} catch (error) {
		removeUploadedAvatar(uploadedAvatar);
		return res.status(500).json({
			success: false,
			message: error.message || "Unable to update profile",
		});
	}
};
