import express from "express";
import cors from "cors";
import compression from "compression";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import upload from "./config/multer.js";
import productRoutes from "./routes/productRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import storyRoutes from "./routes/storyRoutes.js";
import seoRoutes from "./routes/seoRoutes.js";
import { verifyAdmin } from "./middlewares/auth.js";
import { getImagesDir, saveOptimizedWebp } from "./utils/imageFiles.js";

const app = express();
app.set("trust proxy", 1);

app.use(
	helmet({
		crossOriginResourcePolicy: { policy: "cross-origin" },
		contentSecurityPolicy: false,
		referrerPolicy: { policy: "strict-origin-when-cross-origin" },
	}),
);
app.use(compression());
const allowedOrigins = (process.env.CORS_ORIGIN || "")
	.split(",")
	.map((origin) => origin.trim())
	.filter(Boolean);

app.use(
	cors({
		origin(origin, callback) {
			if (!origin || allowedOrigins.includes(origin)) {
				return callback(null, true);
			}
			return callback(new Error("CORS_NOT_ALLOWED"));
		},
	}),
);
app.use(express.json({ limit: "1mb" }));

const apiLimiter = rateLimit({
	windowMs: 60 * 1000,
	max: 150,
	standardHeaders: true,
	legacyHeaders: false,
	message: { message: "Túl sok kérés érkezett. Próbáld újra egy perc múlva." },
});

const loginLimiter = rateLimit({
	windowMs: 15 * 60 * 1000,
	max: 15,
	standardHeaders: true,
	legacyHeaders: false,
	message: { message: "Túl sok bejelentkezési próbálkozás. Próbáld újra 15 perc múlva." },
});

const uploadLimiter = rateLimit({
	windowMs: 60 * 1000,
	max: 40,
	standardHeaders: true,
	legacyHeaders: false,
	message: { message: "Túl sok képfeltöltés egyszerre. Várj egy percet." },
});

app.use("/images", (req, res, next) =>
	express.static(getImagesDir(), { maxAge: "365d", immutable: true })(req, res, next),
);

app.post(
	"/images",
	uploadLimiter,
	verifyAdmin,
	upload.single("file"),
	async (req, res, next) => {
		try {
			if (!req.file) {
				return res
					.status(400)
					.json({ message: "Nem érkezett feltöltendő kép." });
			}

			const url = await saveOptimizedWebp(req.file.buffer);
			return res.status(201).json({ url });
		} catch (error) {
			return next(error);
		}
	},
);

app.use("/api", (req, res, next) => {
	if (req.method === "GET" && !req.headers.authorization) {
		res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
	} else {
		res.setHeader("Cache-Control", "no-store");
	}
	next();
});

app.use("/api", apiLimiter);
app.use("/api/products", productRoutes);
app.use("/api/admin/login", loginLimiter);
app.use("/api/admin", adminRoutes);
app.use("/api/story", storyRoutes);
app.use("/", seoRoutes);

app.use((error, req, res, next) => {
	if (error?.code === "LIMIT_FILE_SIZE") {
		return res.status(413).json({ message: "A kép legfeljebb 25 MB lehet." });
	}
	if (error?.message === "CORS_NOT_ALLOWED") {
		return res.status(403).json({ message: "Nem engedélyezett forrás." });
	}
	if (error?.message?.includes("Input image exceeds pixel limit")) {
		return res.status(400).json({ message: "A kép felbontása túl nagy." });
	}
	if (error?.message === "Nem támogatott képformátum.") {
		return res.status(400).json({ message: error.message });
	}
	if (error) {
		console.error(error);
		return res.status(500).json({ message: "A művelet nem sikerült." });
	}
	return next();
});

export default app;
