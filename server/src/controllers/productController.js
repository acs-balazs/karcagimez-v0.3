import slugify from "slugify";
import prisma from "../config/prisma.js";
import { deleteOrphanImages, extractHoneyHexColor } from "../utils/imageFiles.js";

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

function normalizeThemeColor(value) {
	if (value === null || value === undefined || value === "") return null;
	if (typeof value !== "string") {
		throw Object.assign(new Error("A szín formátuma érvénytelen (#RRGGBB szükséges)."), {
			status: 400,
		});
	}
	const trimmed = value.trim();
	if (!trimmed) return null;
	if (!HEX_COLOR_RE.test(trimmed)) {
		throw Object.assign(new Error("A szín formátuma érvénytelen (#RRGGBB szükséges)."), {
			status: 400,
		});
	}
	return trimmed.toUpperCase();
}

function pickPrimaryColorImageUrl(images) {
	if (!Array.isArray(images) || images.length === 0) return null;
	const hero = images.find((img) => img.isHero);
	const showcase = images.find((img) => img.isShowcase);
	return (hero || showcase || images[0])?.url || null;
}

function productData(body) {
	const fields = ["name", "desc", "price1kg", "price500g"];
	const data = Object.fromEntries(
		fields
			.filter((field) => Object.hasOwn(body, field))
			.map((field) => [field, body[field]]),
	);
	if (Object.hasOwn(body, "themeColor")) {
		data.themeColor = normalizeThemeColor(body.themeColor);
	}
	return data;
}

function productImages(value, fallbackAlt) {
	if (!Array.isArray(value)) {
		throw Object.assign(new Error("A termékképek listája érvénytelen."), {
			status: 400,
		});
	}

	const images = value.map((image) => {
		const url = typeof image?.url === "string" ? image.url.trim() : "";
		const alt = typeof image?.alt === "string" ? image.alt.trim() : "";
		if (!url || (!url.startsWith("/images/") && !/^https?:\/\//i.test(url))) {
			throw Object.assign(new Error("Egy termékkép URL-je érvénytelen."), {
				status: 400,
			});
		}
		if (alt.length > 200) {
			throw Object.assign(
				new Error("A kép leírása legfeljebb 200 karakter lehet."),
				{
					status: 400,
				},
			);
		}

		return {
			url,
			alt: alt || fallbackAlt || "Termékkép",
			isHero: image?.isHero === true,
			isShowcase: image?.isShowcase === true,
		};
	});

	const heroIndex = images.findIndex((image) => image.isHero);
	const showcaseIndex = images.findIndex((image) => image.isShowcase);
	images.forEach((image, index) => {
		image.isHero = index === heroIndex;
		image.isShowcase = index === showcaseIndex;
		image.orderIndex = index;
	});
	return images;
}

const includeImages = {
	images: { orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }] },
};

function responseProduct(product, { includeImages = true } = {}) {
	const hero = product.images.find((image) => image.isHero) || null;
	const showcase = product.images.find((image) => image.isShowcase) || null;
	const galleryPrimary =
		product.images.find((image) => !image.isHero && !image.isShowcase) ||
		showcase ||
		hero ||
		null;
	const base = {
		id: product.id,
		name: product.name,
		slug: product.slug,
		desc: product.desc,
		price1kg: product.price1kg,
		price500g: product.price500g,
		orderIndex: product.orderIndex,
		themeColor: product.themeColor || null,
		image: galleryPrimary?.url || null,
		heroImage: hero?.url || null,
		showcaseImage: showcase?.url || null,
	};
	if (includeImages) {
		base.images = product.images;
	}
	return base;
}

function routeError(res, error) {
	if (error?.status) {
		return res.status(error.status).json({ message: error.message });
	}
	if (error?.code === "P2002") {
		return res.status(409).json({ message: "Ilyen nevű termék már létezik." });
	}
	if (error?.code === "P2025") {
		return res
			.status(404)
			.json({ message: "A keresett termék nem található." });
	}
	console.error(error);
	return res.status(500).json({ message: "Szerverhiba történt." });
}

export async function getAll(req, res) {
	try {
		const includeAllImages = req.query.includeImages === "1";
		const products = await prisma.products.findMany({
			orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
			include: includeAllImages
				? includeImages
				: {
						images: {
							orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
							select: { url: true, isHero: true, isShowcase: true },
						},
				  },
		});
		res.status(200).json(
			products.map((product) =>
				responseProduct(product, { includeImages: includeAllImages }),
			),
		);
	} catch (error) {
		return routeError(res, error);
	}
}

export async function getBySlug(req, res) {
	try {
		const product = await prisma.products.findUnique({
			where: { slug: req.params.slug },
			include: {
				images: {
					orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
					select: {
						id: true,
						url: true,
						alt: true,
						isHero: true,
						isShowcase: true,
					},
				},
			},
		});
		res.status(200).json(product ? responseProduct(product) : null);
	} catch (error) {
		return routeError(res, error);
	}
}

export async function create(req, res) {
	try {
		const images = productImages(req.body.images || [], req.body.name);
		const lastProduct = await prisma.products.findFirst({
			orderBy: { orderIndex: "desc" },
			select: { orderIndex: true },
		});
		const nextOrder = (lastProduct?.orderIndex ?? -1) + 1;

		const baseData = productData(req.body);
		if (!baseData.themeColor) {
			const sourceUrl = pickPrimaryColorImageUrl(images);
			if (sourceUrl) {
				baseData.themeColor = await extractHoneyHexColor(sourceUrl);
			}
		}

		const data = {
			...baseData,
			orderIndex: nextOrder,
			slug: slugify(req.body.name, { lower: true, strict: true }),
			images: { create: images },
		};
		const product = await prisma.products.create({
			data,
			include: includeImages,
		});
		res.status(201).json(responseProduct(product));
	} catch (error) {
		return routeError(res, error);
	}
}

export async function reorder(req, res) {
	try {
		const orderedIds = Array.isArray(req.body?.orderedIds)
			? req.body.orderedIds
			: [];
		if (orderedIds.length === 0) {
			return res
				.status(400)
				.json({ message: "Hiányzik a termékek sorrendje." });
		}

		await prisma.$transaction(
			orderedIds.map((id, index) =>
				prisma.products.update({
					where: { id: String(id) },
					data: { orderIndex: index },
				}),
			),
		);

		const products = await prisma.products.findMany({
			orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
			include: includeImages,
		});
		res.status(200).json(products.map(responseProduct));
	} catch (error) {
		return routeError(res, error);
	}
}

export async function update(req, res) {
	try {
		const data = productData(req.body);
		if (req.body.name) {
			data.slug = slugify(req.body.name, { lower: true, strict: true });
		}
		const images = Object.hasOwn(req.body, "images")
			? productImages(req.body.images, req.body.name)
			: null;

		if (Object.hasOwn(data, "themeColor") && !data.themeColor) {
			let sourceImages = images;
			if (!sourceImages) {
				sourceImages = await prisma.productImage.findMany({
					where: { productId: req.params.id },
					orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
				});
			}
			const sourceUrl = pickPrimaryColorImageUrl(sourceImages);
			if (sourceUrl) {
				data.themeColor = await extractHoneyHexColor(sourceUrl);
			}
		}

		let removedUrls = [];
		const updated = await prisma.$transaction(async (transaction) => {
			if (images) {
				const previous = await transaction.productImage.findMany({
					where: { productId: req.params.id },
					select: { url: true },
				});
				const nextUrls = new Set(images.map((img) => img.url));
				removedUrls = previous
					.map((img) => img.url)
					.filter((url) => !nextUrls.has(url));

				await transaction.productImage.deleteMany({
					where: { productId: req.params.id },
				});
				if (images.length > 0) {
					await Promise.all(
						images.map((image) =>
							transaction.productImage.create({
								data: {
									...image,
									productId: req.params.id,
								},
							}),
						),
					);
				}
			}

			await transaction.products.update({
				where: { id: req.params.id },
				data,
			});

			return transaction.products.findUniqueOrThrow({
				where: { id: req.params.id },
				include: includeImages,
			});
		});

		await deleteOrphanImages(removedUrls);
		res.status(200).json(responseProduct(updated));
	} catch (error) {
		return routeError(res, error);
	}
}

export async function remove(req, res) {
	try {
		const existing = await prisma.products.findUnique({
			where: { id: req.params.id },
			include: { images: { select: { url: true } } },
		});
		if (!existing) {
			return res
				.status(404)
				.json({ message: "A keresett termék nem található." });
		}

		await prisma.products.delete({ where: { id: req.params.id } });
		await deleteOrphanImages(existing.images.map((img) => img.url));
		res.status(200).json("Termék törölve.");
	} catch (error) {
		return routeError(res, error);
	}
}

export async function backfillMissingProductColors() {
	try {
		const missing = await prisma.products.findMany({
			where: { themeColor: null },
			include: includeImages,
		});
		for (const product of missing) {
			const sourceUrl = pickPrimaryColorImageUrl(product.images);
			if (!sourceUrl) continue;
			const hex = await extractHoneyHexColor(sourceUrl);
			if (hex) {
				await prisma.products.update({
					where: { id: product.id },
					data: { themeColor: hex },
				});
			}
		}
	} catch (err) {
		console.error("Meglévő mézek színfeltöltési hiba:", err);
	}
}
