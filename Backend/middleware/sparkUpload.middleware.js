import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import multer from "multer";

const uploadDir = path.join(process.cwd(), "uploads", "spark-media");
if (!fs.existsSync(uploadDir)) {
	fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
	destination: (_req, _file, cb) => {
		cb(null, uploadDir);
	},
	filename: (_req, file, cb) => {
		const ext = path.extname(file.originalname).toLowerCase();
		cb(null, `${crypto.randomUUID()}${ext}`);
	},
});

const fileFilter = (_req, file, cb) => {
	const allowedMimes = [
		"video/mp4",
		"video/webm",
		"video/quicktime",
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

export const uploadSparkMedia = multer({
	storage,
	fileFilter,
	limits: { fileSize: 50 * 1024 * 1024 },
});
