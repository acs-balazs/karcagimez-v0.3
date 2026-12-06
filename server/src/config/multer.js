import multer from "multer";

const allowedMimeTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

const storage = multer.memoryStorage();

const upload = multer({
	storage,
	limits: { fileSize: 25 * 1024 * 1024, files: 1 }, // 25 MB nyers képig engedjük, a sharp úgyis ~100 KB-ra nyomja
	fileFilter: (req, file, cb) => {
		if (!allowedMimeTypes.has(file.mimetype)) {
			return cb(new Error("Nem támogatott képformátum."));
		}
		return cb(null, true);
	},
});

export default upload;
