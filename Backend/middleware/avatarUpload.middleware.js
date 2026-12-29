import multer from "multer";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export const MAX_AVATAR_SIZE_MB = 2;
export const MAX_AVATAR_BYTES = MAX_AVATAR_SIZE_MB * 1024 * 1024;

const uploadDir = path.join(process.cwd(), "uploads", "avatars");
if (!fs.existsSync(uploadDir)) {
	fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
	destination: (_req, _file, cb) => {
		cb(null, uploadDir);
	},
	filename: (_req, file, cb) => {
		const ext = path.extname(file.originalname || "").toLowerCase() || ".png";
		cb(null, `${crypto.randomUUID()}${ext}`);
	},
});

const fileFilter = (_req, file, cb) => {
	const allowedMimes = [
		"image/jpeg",
		"image/png",
		"image/webp",
		"image/gif",
	];
	if (allowedMimes.includes(file.mimetype)) {
		cb(null, true);
	} else {
		cb(new Error("Unsupported file type."), false);
	}
};

export const uploadUserAvatar = multer({
	storage,
	fileFilter,
	limits: { fileSize: MAX_AVATAR_BYTES },
});

export const removeUploadedAvatar = (file) => {
	if (file?.path && fs.existsSync(file.path)) {
		fs.unlinkSync(file.path);
	}
};

export const removeAvatarByUrl = (avatarUrl) => {
	if (
		!avatarUrl ||
		typeof avatarUrl !== "string" ||
		!avatarUrl.startsWith("/uploads/avatars/")
	) {
		return;
	}
	const safeFileName = path.basename(avatarUrl);
	const fullPath = path.join(uploadDir, safeFileName);
	if (fs.existsSync(fullPath)) {
		fs.unlinkSync(fullPath);
	}
};
