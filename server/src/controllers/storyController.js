import prisma from "../config/prisma.js";
import { deleteOrphanImages } from "../utils/imageFiles.js";

const EMPTY_DOCUMENT = JSON.stringify({
	type: "doc",
	content: [{ type: "paragraph" }],
});
const MAX_DOCUMENT_LENGTH = 500_000;

function parseDocument(value) {
	if (typeof value !== "string" || value.length > MAX_DOCUMENT_LENGTH) {
		return null;
	}

	let document;
	try {
		document = JSON.parse(value);
	} catch {
		return null;
	}

	if (document?.type !== "doc" || !Array.isArray(document.content)) {
		return null;
	}

	for (const paragraph of document.content) {
		if (paragraph?.type !== "paragraph") return null;
		if (paragraph.content && !Array.isArray(paragraph.content)) return null;
		for (const node of paragraph.content || []) {
			if (node?.type !== "text" || typeof node.text !== "string") return null;
			if (node.marks && !Array.isArray(node.marks)) return null;
			for (const mark of node.marks || []) {
				if (
					mark?.type !== "storyImage" ||
					typeof mark.attrs?.imageId !== "string"
				) return null;
			}
		}
	}

	return document;
}

function getImageIds(document) {
	return [...new Set(document.content.flatMap((paragraph) =>
		(paragraph.content || []).flatMap((node) =>
			(node.marks || [])
				.filter((mark) => mark.type === "storyImage")
				.map((mark) => mark.attrs.imageId),
		),
	))];
}

function parseYear(value) {
	const year = Number(value);
	return Number.isInteger(year) && year >= 1900 && year <= 2200 ? year : null;
}

function routeError(res, error) {
	if (error?.code === "P2002") return res.status(409).json({ message: "Ez az év már szerepel." });
	if (error?.code === "P2025") return res.status(404).json({ message: "A keresett elem nem található." });
	console.error(error);
	return res.status(500).json({ message: "A történet mentése nem sikerült." });
}

export async function getStory(req, res) {
	try {
		const years = await prisma.storyYear.findMany({
			orderBy: { year: "asc" },
			select: {
				id: true,
				year: true,
				albumImages: {
					orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
					select: {
						id: true,
						url: true,
						alt: true,
						caption: true,
					},
				},
				blocks: {
					orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
					select: {
						id: true,
						title: true,
						content: true,
						images: {
							select: {
								id: true,
								url: true,
								alt: true,
								caption: true,
							},
						},
					},
				},
			},
		});
		res.status(200).json(years);
	} catch (error) {
		return routeError(res, error);
	}
}

export async function createYear(req, res) {
	const year = parseYear(req.body?.year);
	if (!year) return res.status(400).json({ message: "Adj meg egy 1900 és 2200 közötti évet." });

	try {
		const created = await prisma.storyYear.create({ data: { year } });
		return res.status(201).json({ ...created, blocks: [], albumImages: [] });
	} catch (error) {
		return routeError(res, error);
	}
}

export async function deleteYear(req, res) {
	try {
		const existing = await prisma.storyYear.findUnique({
			where: { id: req.params.id },
			include: {
				albumImages: { select: { url: true } },
				blocks: { include: { images: { select: { url: true } } } },
			},
		});
		if (!existing) {
			return res.status(404).json({ message: "A keresett elem nem található." });
		}

		const candidateUrls = [
			...existing.albumImages.map((img) => img.url),
			...existing.blocks.flatMap((block) => block.images.map((img) => img.url)),
		];

		await prisma.storyYear.delete({ where: { id: req.params.id } });
		await deleteOrphanImages(candidateUrls);
		return res.status(204).end();
	} catch (error) {
		return routeError(res, error);
	}
}

export async function createAlbumImage(req, res) {
	const { url, alt, caption } = req.body || {};
	if (
		typeof url !== "string" || !url.startsWith("/images/") ||
		typeof alt !== "string" || !alt.trim() || alt.length > 200 ||
		(caption != null && (typeof caption !== "string" || caption.length > 250))
	) {
		return res.status(400).json({ message: "A kép elérési útja, leírása vagy képaláírása érvénytelen." });
	}

	try {
		const year = await prisma.storyYear.findUnique({ where: { id: req.params.yearId } });
		if (!year) return res.status(404).json({ message: "Az év nem található." });

		const orderIndex = await prisma.storyAlbumImage.count({ where: { yearId: year.id } });
		const image = await prisma.storyAlbumImage.create({
			data: {
				yearId: year.id,
				url,
				alt: alt.trim(),
				caption: caption?.trim() || null,
				orderIndex,
			},
		});
		return res.status(201).json(image);
	} catch (error) {
		return routeError(res, error);
	}
}

export async function updateAlbumImage(req, res) {
	const { alt, caption } = req.body || {};
	if (
		typeof alt !== "string" || !alt.trim() || alt.length > 200 ||
		(caption != null && (typeof caption !== "string" || caption.length > 250))
	) {
		return res.status(400).json({ message: "A kép leírása vagy képaláírása érvénytelen." });
	}

	try {
		const image = await prisma.storyAlbumImage.update({
			where: { id: req.params.id },
			data: { alt: alt.trim(), caption: caption?.trim() || null },
		});
		return res.status(200).json(image);
	} catch (error) {
		return routeError(res, error);
	}
}

export async function moveAlbumImage(req, res) {
	const { orderIndex } = req.body || {};
	if (!Number.isInteger(orderIndex) || orderIndex < 0) {
		return res.status(400).json({ message: "A kép új helye érvénytelen." });
	}

	try {
		await prisma.$transaction(async (transaction) => {
			const image = await transaction.storyAlbumImage.findUnique({
				where: { id: req.params.id },
			});
			if (!image) {
				const error = new Error("A kép nem található.");
				error.code = "P2025";
				throw error;
			}

			const images = await transaction.storyAlbumImage.findMany({
				where: { yearId: image.yearId },
				orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
			});
			const reordered = images.filter((item) => item.id !== image.id);
			reordered.splice(Math.min(orderIndex, reordered.length), 0, image);

			await Promise.all(reordered.map((item, index) =>
				transaction.storyAlbumImage.update({
					where: { id: item.id },
					data: { orderIndex: index },
				}),
			));
		});
		return res.status(204).end();
	} catch (error) {
		return routeError(res, error);
	}
}

export async function deleteAlbumImage(req, res) {
	try {
		const deleted = await prisma.storyAlbumImage.delete({ where: { id: req.params.id } });
		await deleteOrphanImages([deleted.url]);
		return res.status(204).end();
	} catch (error) {
		return routeError(res, error);
	}
}

export async function createBlock(req, res) {
	try {
		const year = await prisma.storyYear.findUnique({ where: { id: req.params.yearId } });
		if (!year) return res.status(404).json({ message: "Az év nem található." });
		const orderIndex = await prisma.storyBlock.count({ where: { yearId: year.id } });
		const block = await prisma.storyBlock.create({
			data: { yearId: year.id, title: null, content: EMPTY_DOCUMENT, orderIndex },
			include: { images: true },
		});
		return res.status(201).json(block);
	} catch (error) {
		return routeError(res, error);
	}
}

export async function updateBlock(req, res) {
	const { title, content } = req.body || {};
	const document = parseDocument(content);
	if (!document) {
		return res.status(400).json({ message: "A történetblokk tartalma nem megfelelő formátumú." });
	}
	if (title !== null && title !== undefined && (typeof title !== "string" || title.length > 180)) {
		return res.status(400).json({ message: "A cím legfeljebb 180 karakter lehet." });
	}

	try {
		const block = await prisma.storyBlock.findUnique({
			where: { id: req.params.id },
			include: { images: { select: { id: true } } },
		});
		if (!block) return res.status(404).json({ message: "A történetblokk nem található." });
		const imageIds = getImageIds(document);
		if (imageIds.some((id) => !block.images.some((image) => image.id === id))) {
			return res.status(400).json({ message: "A kiválasztott kép nem ehhez a blokkhoz tartozik." });
		}
		const updated = await prisma.storyBlock.update({
			where: { id: block.id },
			data: { title: title?.trim() || null, content: JSON.stringify(document) },
			include: { images: true },
		});
		return res.status(200).json(updated);
	} catch (error) {
		return routeError(res, error);
	}
}

export async function deleteBlock(req, res) {
	try {
		const existing = await prisma.storyBlock.findUnique({
			where: { id: req.params.id },
			include: { images: { select: { url: true } } },
		});
		if (!existing) {
			return res.status(404).json({ message: "A keresett elem nem található." });
		}

		await prisma.storyBlock.delete({ where: { id: req.params.id } });
		await deleteOrphanImages(existing.images.map((img) => img.url));
		return res.status(204).end();
	} catch (error) {
		return routeError(res, error);
	}
}

export async function moveBlock(req, res) {
	const { yearId, orderIndex } = req.body || {};
	if (typeof yearId !== "string" || !Number.isInteger(orderIndex) || orderIndex < 0) {
		return res.status(400).json({ message: "A blokk új helye érvénytelen." });
	}

	try {
		await prisma.$transaction(async (transaction) => {
			const block = await transaction.storyBlock.findUnique({ where: { id: req.params.id } });
			const destination = await transaction.storyYear.findUnique({ where: { id: yearId } });
			if (!block || !destination) {
				const error = new Error("A blokk vagy a cél év nem található.");
				error.code = "NOT_FOUND";
				throw error;
			}

			const sourceBlocks = await transaction.storyBlock.findMany({
				where: { yearId: block.yearId }, orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
			});
			const source = sourceBlocks.filter((item) => item.id !== block.id);
			let destinationBlocks = source;
			if (destination.id !== block.yearId) {
				destinationBlocks = await transaction.storyBlock.findMany({
					where: { yearId: destination.id }, orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
				});
			}
			const next = [...destinationBlocks];
			next.splice(Math.min(orderIndex, next.length), 0, block);

			if (destination.id !== block.yearId) {
				await Promise.all(source.map((item, index) => transaction.storyBlock.update({
					where: { id: item.id }, data: { orderIndex: index },
				})));
			}
			await Promise.all(next.map((item, index) => transaction.storyBlock.update({
				where: { id: item.id }, data: { yearId: destination.id, orderIndex: index },
			})));
		});
		return res.status(204).end();
	} catch (error) {
		if (error?.code === "NOT_FOUND") return res.status(404).json({ message: error.message });
		return routeError(res, error);
	}
}

export async function createImage(req, res) {
	const { url, alt, caption } = req.body || {};
	if (
		typeof url !== "string" || !url.startsWith("/images/") ||
		typeof alt !== "string" || !alt.trim() || alt.length > 200 ||
		(caption != null && (typeof caption !== "string" || caption.length > 250))
	) {
		return res.status(400).json({ message: "A kép elérési útja, alternatív szövege vagy képaláírása érvénytelen." });
	}

	try {
		const block = await prisma.storyBlock.findUnique({ where: { id: req.params.blockId } });
		if (!block) return res.status(404).json({ message: "A történetblokk nem található." });
		const image = await prisma.storyImage.create({
			data: { blockId: block.id, url, alt: alt.trim(), caption: caption?.trim() || null },
		});
		return res.status(201).json(image);
	} catch (error) {
		return routeError(res, error);
	}
}

export async function updateImage(req, res) {
	const { alt, caption } = req.body || {};
	if (
		typeof alt !== "string" || !alt.trim() || alt.length > 200 ||
		(caption != null && (typeof caption !== "string" || caption.length > 250))
	) {
		return res.status(400).json({ message: "A kép alternatív szövege vagy képaláírása érvénytelen." });
	}

	try {
		const image = await prisma.storyImage.update({
			where: { id: req.params.id },
			data: { alt: alt.trim(), caption: caption?.trim() || null },
		});
		return res.status(200).json(image);
	} catch (error) {
		return routeError(res, error);
	}
}

export async function deleteImage(req, res) {
	try {
		const deletedUrl = await prisma.$transaction(async (transaction) => {
			const image = await transaction.storyImage.findUnique({
				where: { id: req.params.id },
				include: { block: true },
			});
			if (!image) {
				const error = new Error("not found");
				error.code = "P2025";
				throw error;
			}

			const document = parseDocument(image.block.content);
			if (document) {
				for (const paragraph of document.content) {
					for (const node of paragraph.content || []) {
						if (!node.marks) continue;
						node.marks = node.marks.filter((mark) => mark.attrs?.imageId !== image.id);
						if (node.marks.length === 0) delete node.marks;
					}
				}
				await transaction.storyBlock.update({
					where: { id: image.blockId },
					data: { content: JSON.stringify(document) },
				});
			}
			await transaction.storyImage.delete({ where: { id: image.id } });
			return image.url;
		});
		await deleteOrphanImages([deletedUrl]);
		return res.status(204).end();
	} catch (error) {
		return routeError(res, error);
	}
}

export { EMPTY_DOCUMENT };
