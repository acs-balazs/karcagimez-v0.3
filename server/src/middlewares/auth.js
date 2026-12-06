import jwt from "jsonwebtoken";
import prisma from "../config/prisma.js";

export const verifyAdmin = async (req, res, next) => {
	const authHeader = req.headers.authorization;
	const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;

	if (!token) {
		return res.status(401).json({ message: "Nincs jogosultságod." });
	}

	try {
		const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
		if (!payload?.id) {
			return res.status(401).json({ message: "Érvénytelen munkamenet." });
		}

		const admin = await prisma.admins.findUnique({
			where: { id: payload.id },
			select: { id: true, username: true },
		});
		if (!admin) {
			return res.status(401).json({ message: "A felhasználói fiók nem található." });
		}

		req.user = admin;
		return next();
	} catch {
		return res.status(401).json({ message: "A munkamenet lejárt vagy érvénytelen." });
	}
};
