import prisma from "../config/prisma.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

const DUMMY_PASSWORD_HASH =
	"$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy";

export async function login(req, res) {
	try {
		const { username, password } = req.body || {};

		if (
			typeof username !== "string" ||
			typeof password !== "string" ||
			!username.trim() ||
			!password
		) {
			return res.status(400).json({ message: "Add meg a felhasználónevet és a jelszót." });
		}

		const admin = await prisma.admins.findUnique({
			where: { username: username.trim() },
		});

		const passwordHash = admin ? admin.passwordHash : DUMMY_PASSWORD_HASH;
		const isPasswordValid = await bcrypt.compare(password, passwordHash);

		if (!admin || !isPasswordValid) {
			return res.status(401).json({ message: "Hibás felhasználónév vagy jelszó." });
		}

		const token = jwt.sign(
			{ id: admin.id, username: admin.username },
			process.env.JWT_SECRET,
			{ algorithm: "HS256", expiresIn: "12h" },
		);

		res.setHeader("Cache-Control", "no-store");
		return res.status(200).json({ token });
	} catch (error) {
		console.error(error);
		return res.status(500).json({ message: "Szerverhiba történt." });
	}
}

export function verifySession(req, res) {
	res.setHeader("Cache-Control", "no-store");
	return res.status(200).json({
		authenticated: true,
		user: { id: req.user.id, username: req.user.username },
	});
}
