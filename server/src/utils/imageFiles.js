import { mkdir, unlink } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import sharp from "sharp";
import prisma from "../config/prisma.js";

const IMAGES_DIR = path.resolve("assets/images");

export function getImagesDir() {
	return process.env.IMAGES_DIR
		? path.resolve(process.env.IMAGES_DIR)
		: IMAGES_DIR;
}

export async function saveOptimizedWebp(buffer) {
	const dir = getImagesDir();
	await mkdir(dir, { recursive: true });

	const filename = `${randomUUID()}.webp`;
	const outputPath = path.join(dir, filename);

	await sharp(buffer, { limitInputPixels: 40_000_000 })
		.rotate()
		.resize({
			width: 1200,
			height: 1200,
			fit: "inside",
			withoutEnlargement: true,
		})
		.webp({ quality: 82 })
		.toFile(outputPath);

	return `/images/${filename}`;
}

export async function deleteOrphanImages(candidateUrls) {
	const uniqueUrls = [
		...new Set(
			(candidateUrls || []).filter(
				(url) => typeof url === "string" && url.startsWith("/images/"),
			),
		),
	];
	if (uniqueUrls.length === 0) return;

	const [productRefs, storyRefs, albumRefs] = await Promise.all([
		prisma.productImage.findMany({
			where: { url: { in: uniqueUrls } },
			select: { url: true },
		}),
		prisma.storyImage.findMany({
			where: { url: { in: uniqueUrls } },
			select: { url: true },
		}),
		prisma.storyAlbumImage.findMany({
			where: { url: { in: uniqueUrls } },
			select: { url: true },
		}),
	]);

	const stillUsed = new Set([
		...productRefs.map((r) => r.url),
		...storyRefs.map((r) => r.url),
		...albumRefs.map((r) => r.url),
	]);

	const dir = getImagesDir();

	await Promise.all(
		uniqueUrls
			.filter((url) => !stillUsed.has(url))
			.map(async (url) => {
				const filename = path.basename(url);
				const filePath = path.resolve(dir, filename);
				if (!filePath.startsWith(dir + path.sep)) return;
				await unlink(filePath).catch((err) => {
					if (err?.code !== "ENOENT") console.error("Képtörlési hiba:", err);
				});
			}),
	);
}

export async function extractHoneyHexColor(imageUrl) {
	if (typeof imageUrl !== "string" || !imageUrl.startsWith("/images/")) {
		return null;
	}

	const dir = getImagesDir();
	const filename = path.basename(imageUrl);
	const filePath = path.resolve(dir, filename);
	if (!filePath.startsWith(dir + path.sep)) return null;

	try {
		const image = sharp(filePath, { limitInputPixels: 40_000_000 });
		const meta = await image.metadata();
		if (!meta.width || !meta.height) return null;

		// A kép középső 42%-os régióját vesszük (magát a mézet az üveg közepén, a kupak és háttér nélkül)
		const cropW = Math.max(1, Math.round(meta.width * 0.42));
		const cropH = Math.max(1, Math.round(meta.height * 0.42));
		const left = Math.max(0, Math.floor((meta.width - cropW) / 2));
		const top = Math.max(0, Math.floor((meta.height - cropH) / 2));

		const { data, info } = await image
			.extract({ left, top, width: cropW, height: cropH })
			.removeAlpha()
			.resize(1, 1, { kernel: "lanczos3" })
			.raw()
			.toBuffer({ resolveWithObject: true });

		if (!data || info.channels < 3) return null;
		const r = data[0];
		const g = data[1];
		const b = data[2];
		const toHex = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
		return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
	} catch (err) {
		console.error("Méz átlagszín számítási hiba:", err);
		return null;
	}
}
