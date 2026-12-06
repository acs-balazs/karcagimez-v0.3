import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import prisma from "../config/prisma.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SITE_URL = (process.env.SITE_URL || "https://karcagimez.hu").replace(/\/+$/, "");
const SITE_NAME = "Karcagi Méz";
const DEFAULT_OG_IMAGE = `${SITE_URL}/fedelezett-keret.webp`;
const SLUG_REGEX = /^[a-z0-9-]+$/;

const INDEX_HTML_CANDIDATES = [
	process.env.CLIENT_INDEX_PATH,
	path.resolve(__dirname, "../../../client/dist/index.html"),
	"/app/public-dist/index.html",
].filter(Boolean);

let cachedTemplate = null;
let cachedTemplateMtime = 0;

function getIndexHtmlTemplate() {
	for (const candidate of INDEX_HTML_CANDIDATES) {
		try {
			const stat = fs.statSync(candidate);
			if (stat.isFile()) {
				if (!cachedTemplate || stat.mtimeMs !== cachedTemplateMtime) {
					cachedTemplate = fs.readFileSync(candidate, "utf8");
					cachedTemplateMtime = stat.mtimeMs;
				}
				return cachedTemplate;
			}
		} catch {
			// Tovább lépünk a következő lehetséges elérési útra
		}
	}
	return null;
}

function escapeHtml(value) {
	return String(value ?? "")
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#39;");
}

function escapeXml(value) {
	return String(value ?? "")
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&apos;");
}

function safeJsonLd(data) {
	return JSON.stringify(data)
		.replace(/</g, "\\u003c")
		.replace(/>/g, "\\u003e")
		.replace(/&/g, "\\u0026")
		.replace(/\u2028/g, "\\u2028")
		.replace(/\u2029/g, "\\u2029");
}

function stripHtmlTags(html) {
	return String(html ?? "")
		.replace(/<[^>]*>/g, " ")
		.replace(/\s+/g, " ")
		.trim();
}

function truncateText(text, maxLen = 158) {
	const clean = String(text ?? "").replace(/\s+/g, " ").trim();
	if (clean.length <= maxLen) return clean;
	return `${clean.slice(0, maxLen - 1).trimEnd()}…`;
}

function toAbsoluteUrl(maybeRelativeUrl) {
	if (!maybeRelativeUrl) return DEFAULT_OG_IMAGE;
	if (/^https?:\/\//i.test(maybeRelativeUrl)) return maybeRelativeUrl;
	return `${SITE_URL}${maybeRelativeUrl.startsWith("/") ? "" : "/"}${maybeRelativeUrl}`;
}

function buildLocalBusinessSchema() {
	return {
		"@context": "https://schema.org",
		"@type": ["LocalBusiness", "FoodEstablishment"],
		"@id": `${SITE_URL}/#organization`,
		name: "Karcagi Méz — Nagy Attila Csaba Őstermelő",
		alternateName: "Karcagi Méhészet",
		description:
			"Termelői fajtamézek közvetlenül a méhésztől Karcagról és a Nagykunság vidékéről. Akácméz, hársméz, repceméz, napraforgóméz, vegyes virágméz és mézkülönlegességek.",
		url: SITE_URL,
		logo: `${SITE_URL}/logo.svg`,
		image: DEFAULT_OG_IMAGE,
		telephone: "+36302528741",
		email: "karcagimez@gmail.com",
		priceRange: "$$",
		founder: {
			"@type": "Person",
			name: "Nagy Attila Csaba",
			jobTitle: "Méhész őstermelő",
		},
		address: {
			"@type": "PostalAddress",
			streetAddress: "Kazinczy utca 2/A.",
			addressLocality: "Karcag",
			postalCode: "5300",
			addressRegion: "Jász-Nagykun-Szolnok",
			addressCountry: "HU",
		},
		geo: {
			"@type": "GeoCoordinates",
			latitude: 47.3145,
			longitude: 20.9234,
		},
		areaServed: [
			{ "@type": "City", name: "Karcag" },
			{ "@type": "City", name: "Mezőtúr" },
			{ "@type": "City", name: "Budapest" },
			{ "@type": "Country", name: "Magyarország" },
		],
		openingHoursSpecification: [
			{
				"@type": "OpeningHoursSpecification",
				dayOfWeek: ["Thursday", "Saturday"],
				opens: "07:00",
				closes: "12:00",
				description: "Karcagi piac",
			},
			{
				"@type": "OpeningHoursSpecification",
				dayOfWeek: ["Sunday"],
				opens: "07:00",
				closes: "12:00",
				description: "Mezőtúri piac",
			},
		],
	};
}

function buildBreadcrumbSchema(items) {
	return {
		"@context": "https://schema.org",
		"@type": "BreadcrumbList",
		itemListElement: items.map((item, idx) => ({
			"@type": "ListItem",
			position: idx + 1,
			name: item.name,
			item: item.url,
		})),
	};
}

function pickProductImage(product) {
	const images = product.images || [];
	const gallery = images.find((img) => !img.isHero && !img.isShowcase);
	const showcase = images.find((img) => img.isShowcase);
	const hero = images.find((img) => img.isHero);
	const chosen = gallery || showcase || hero || images[0];
	return chosen ? toAbsoluteUrl(chosen.url) : DEFAULT_OG_IMAGE;
}

function renderHtmlWithMeta(template, meta) {
	const title = escapeHtml(meta.title);
	const description = escapeHtml(meta.description);
	const canonical = escapeHtml(meta.canonical);
	const ogType = escapeHtml(meta.ogType || "website");
	const ogImage = escapeHtml(meta.ogImage || DEFAULT_OG_IMAGE);
	const ogImageAlt = escapeHtml(meta.ogImageAlt || meta.title);
	const robots = escapeHtml(meta.robots || "index, follow, max-image-preview:large");

	const seoBlock = [
		`<title>${title}</title>`,
		`<meta name="description" content="${description}" />`,
		`<meta name="robots" content="${robots}" />`,
		`<link rel="canonical" href="${canonical}" />`,
		`<link rel="alternate" hreflang="hu" href="${canonical}" />`,
		`<meta property="og:type" content="${ogType}" />`,
		`<meta property="og:locale" content="hu_HU" />`,
		`<meta property="og:site_name" content="${SITE_NAME}" />`,
		`<meta property="og:title" content="${title}" />`,
		`<meta property="og:description" content="${description}" />`,
		`<meta property="og:url" content="${canonical}" />`,
		`<meta property="og:image" content="${ogImage}" />`,
		`<meta property="og:image:alt" content="${ogImageAlt}" />`,
		`<meta name="twitter:card" content="summary_large_image" />`,
		`<meta name="twitter:title" content="${title}" />`,
		`<meta name="twitter:description" content="${description}" />`,
		`<meta name="twitter:image" content="${ogImage}" />`,
		...(meta.schemas || []).map(
			(schema) =>
				`<script type="application/ld+json" data-km-seo="true">${safeJsonLd(schema)}</script>`,
		),
	].join("\n\t\t");

	// Eltávolítjuk az alapértelmezett statikus SEO tageket és beillesztjük az adott oldalét
	let html = template
		.replace(/<title>[\s\S]*?<\/title>/i, "")
		.replace(/<meta\s+name="description"[^>]*>/gi, "")
		.replace(/<meta\s+name="robots"[^>]*>/gi, "")
		.replace(/<link\s+rel="canonical"[^>]*>/gi, "")
		.replace(/<meta\s+property="og:[^"]*"[^>]*>/gi, "")
		.replace(/<meta\s+name="twitter:[^"]*"[^>]*>/gi, "");

	html = html.replace("</head>", `\t\t${seoBlock}\n\t</head>`);
	return html;
}

export function getRobotsTxt(req, res) {
	res.setHeader("Content-Type", "text/plain; charset=utf-8");
	res.setHeader("Cache-Control", "public, max-age=3600");
	return res.send(
		[
			"User-agent: *",
			"Allow: /",
			"Disallow: /admin",
			"Disallow: /admin/",
			"Disallow: /api/",
			"",
			`Sitemap: ${SITE_URL}/sitemap.xml`,
			"",
		].join("\n"),
	);
}

export async function getSitemapXml(req, res, next) {
	try {
		const products = await prisma.products.findMany({
			select: { slug: true, updatedAt: true, name: true, images: { select: { url: true, alt: true }, orderBy: { orderIndex: "asc" } } },
			orderBy: { orderIndex: "asc" },
		});

		const latestStory = await prisma.storyYear.findFirst({
			select: { updatedAt: true },
			orderBy: { updatedAt: "desc" },
		});

		const nowIso = new Date().toISOString();
		const latestProductIso =
			products.reduce((latest, p) => (p.updatedAt > latest ? p.updatedAt : latest), new Date(0)) > new Date(0)
				? products.reduce((latest, p) => (p.updatedAt > latest ? p.updatedAt : latest), new Date(0)).toISOString()
				: nowIso;

		const staticEntries = [
			{ loc: `${SITE_URL}/`, lastmod: latestProductIso, changefreq: "weekly", priority: "1.0" },
			{ loc: `${SITE_URL}/termekek`, lastmod: latestProductIso, changefreq: "weekly", priority: "0.9" },
			{
				loc: `${SITE_URL}/tortenet`,
				lastmod: latestStory?.updatedAt ? latestStory.updatedAt.toISOString() : nowIso,
				changefreq: "monthly",
				priority: "0.7",
			},
			{ loc: `${SITE_URL}/kapcsolat`, lastmod: nowIso, changefreq: "monthly", priority: "0.8" },
			{ loc: `${SITE_URL}/adatvedelmi-tajekoztato`, lastmod: nowIso, changefreq: "yearly", priority: "0.3" },
		];

		const staticXml = staticEntries
			.map(
				(entry) => `  <url>
    <loc>${escapeXml(entry.loc)}</loc>
    <lastmod>${escapeXml(entry.lastmod)}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`,
			)
			.join("\n");

		const productXml = products
			.map((product) => {
				const imageTags = (product.images || [])
					.slice(0, 6)
					.map(
						(img) => `    <image:image>
      <image:loc>${escapeXml(toAbsoluteUrl(img.url))}</image:loc>
      <image:title>${escapeXml(img.alt || `${product.name} — Karcagi Méz`)}</image:title>
    </image:image>`,
					)
					.join("\n");

				return `  <url>
    <loc>${escapeXml(`${SITE_URL}/termek/${product.slug}`)}</loc>
    <lastmod>${escapeXml(product.updatedAt.toISOString())}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.85</priority>
${imageTags}
  </url>`;
			})
			.join("\n");

		const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${staticXml}
${productXml}
</urlset>`;

		res.setHeader("Content-Type", "application/xml; charset=utf-8");
		res.setHeader("Cache-Control", "public, max-age=300, stale-while-revalidate=600");
		return res.send(xml);
	} catch (error) {
		return next(error);
	}
}

export async function getLlmsTxt(req, res, next) {
	try {
		const products = await prisma.products.findMany({
			select: { name: true, slug: true, desc: true, price500g: true, price1kg: true },
			orderBy: { orderIndex: "asc" },
		});

		const productLines = products.length
			? products
					.map(
						(p) =>
							`- [${p.name}](${SITE_URL}/termek/${p.slug}): 500 g — ${p.price500g} Ft | 1000 g — ${p.price1kg} Ft. ${truncateText(p.desc || "Termelői fajtaméz Karcagról.", 140)}`,
					)
					.join("\n")
			: "- Aktuális kínálatunk a weboldalon érhető el.";

		const content = [
			"# Karcagi Méz — Termelői fajtamézek Karcagról",
			"",
			"> Nagy Attila Csaba méhész őstermelő saját termelésű, kíméletes pergetéssel készített termelői fajtamézei a Nagykunság vidékéről (Karcag, Magyarország).",
			"",
			"## Fő oldalak",
			`- [Főoldal](${SITE_URL}/): Bemutatkozás, kiemelt fajtamézek és a méhészet története.`,
			`- [Mézeink / Kínálat](${SITE_URL}/termekek): Teljes termelői mézkínálat árakkal (500 g és 1000 g kiszerelésben).`,
			`- [Történetünk](${SITE_URL}/tortenet): A karcagi méhészet története évszámokra bontva.`,
			`- [Kapcsolat és átvétel](${SITE_URL}/kapcsolat): Rendelés, piaci átvételi napok és elérhetőségek.`,
			`- [Részletes AI-katalógus](${SITE_URL}/llms-full.txt): Teljes termékleírások és a méhészet részletes története egyetlen szöveges dokumentumban.`,
			"",
			"## Aktuális mézkínálat és árak",
			productLines,
			"",
			"## Rendelés és átvételi lehetőségek",
			"- Rendelés felvétele: egész héten (hétfőtől vasárnapig) telefonon (+36 30 252 8741) vagy e-mailben (karcagimez@gmail.com).",
			"- Karcagi piac (5300 Karcag): minden csütörtökön és szombaton.",
			"- Mezőtúri piac (5400 Mezőtúr): minden vasárnap.",
			"- Budapesti kiszállítás: heti 1 alkalommal, előzetes telefonos vagy e-mailes egyeztetéssel.",
			"- Telephely: 5300 Karcag, Kazinczy utca 2/A.",
			"",
		].join("\n");

		res.setHeader("Content-Type", "text/plain; charset=utf-8");
		res.setHeader("Cache-Control", "public, max-age=300, stale-while-revalidate=600");
		return res.send(content);
	} catch (error) {
		return next(error);
	}
}

export async function getLlmsFullTxt(req, res, next) {
	try {
		const [products, storyYears] = await Promise.all([
			prisma.products.findMany({
				select: { name: true, slug: true, desc: true, price500g: true, price1kg: true },
				orderBy: { orderIndex: "asc" },
			}),
			prisma.storyYear.findMany({
				include: { blocks: { orderBy: { orderIndex: "asc" } } },
				orderBy: { year: "asc" },
			}),
		]);

		const productSection = products.length
			? products
					.map((p) =>
						[
							`### ${p.name}`,
							`- URL: ${SITE_URL}/termek/${p.slug}`,
							`- 500 g kiszerelés ára: ${p.price500g} Ft`,
							`- 1000 g (1 kg) kiszerelés ára: ${p.price1kg} Ft`,
							`- Leírás: ${p.desc?.trim() || "Termelői fajtaméz a Nagykunság vidékéről, közvetlenül a méhésztől."}`,
						].join("\n"),
					)
					.join("\n\n")
			: "Jelenleg nincs feltöltött termék.";

		const storySection = storyYears.length
			? storyYears
					.map((sy) => {
						const blocksText = sy.blocks
							.map((b) => `${b.title ? `#### ${b.title}\n` : ""}${stripHtmlTags(b.content)}`)
							.join("\n\n");
						return `### ${sy.year}\n${blocksText}`;
					})
					.join("\n\n")
			: "";

		const content = [
			"# Karcagi Méz — Teljes körű termék- és méhészeti ismertető",
			"",
			"Üzemeltető és őstermelő: Nagy Attila Csaba",
			"Cím: 5300 Karcag, Kazinczy utca 2/A., Magyarország",
			"Telefon: +36 30 252 8741",
			"E-mail: karcagimez@gmail.com",
			`Weboldal: ${SITE_URL}`,
			"",
			"## Vásárlás és átvétel",
			"- Telefonos és e-mailes rendelés: hétfőtől vasárnapig.",
			"- Személyes átvétel Karcagon: csütörtökön és szombaton a karcagi piacon, valamint előzetes egyeztetéssel Karcagon.",
			"- Személyes átvétel Mezőtúron: vasárnap a mezőtúri piacon.",
			"- Budapesti házhozszállítás / átadás: hetente egy alkalommal, előzetes egyeztetés alapján.",
			"",
			"## Termelői mézek részletes katalógusa",
			"",
			productSection,
			...(storySection ? ["", "## A karcagi méhészet története", "", storySection] : []),
			"",
		].join("\n");

		res.setHeader("Content-Type", "text/plain; charset=utf-8");
		res.setHeader("Cache-Control", "public, max-age=300, stale-while-revalidate=600");
		return res.send(content);
	} catch (error) {
		return next(error);
	}
}

export async function renderSeoPage(req, res, next) {
	try {
		const template = getIndexHtmlTemplate();
		if (!template) {
			return next();
		}

		const pathname = req.path.replace(/\/+$/, "") || "/";
		let statusCode = 200;
		let meta = {
			title: "Karcagi Méz — Termelői fajtamézek Karcagon",
			description:
				"Fedezd fel Nagy Attila Csaba őstermelő saját termelésű, termelői fajtamézeit Karcagról. Karcagi és mezőtúri piaci átvétel, valamint heti budapesti kiszállítás.",
			canonical: `${SITE_URL}/`,
			ogType: "website",
			ogImage: DEFAULT_OG_IMAGE,
			ogImageAlt: "Karcagi Méz — termelői fajtamézek Karcagon",
			schemas: [buildLocalBusinessSchema()],
		};

		if (pathname === "/termekek") {
			const products = await prisma.products.findMany({
				select: { name: true, slug: true, price500g: true, price1kg: true, images: true },
				orderBy: { orderIndex: "asc" },
			});

			meta = {
				title: "Termelői mézeink — Karcagi Méz",
				description:
					"Válogass saját termelésű, termelői fajtamézeink közül 500 g-os és 1 kg-os kiszerelésben, közvetlenül Nagy Attila Csaba karcagi méhésztől.",
				canonical: `${SITE_URL}/termekek`,
				ogType: "website",
				ogImage: DEFAULT_OG_IMAGE,
				ogImageAlt: "Karcagi Méz teljes termékkínálata",
				schemas: [
					buildBreadcrumbSchema([
						{ name: "Főoldal", url: `${SITE_URL}/` },
						{ name: "Mézeink", url: `${SITE_URL}/termekek` },
					]),
					{
						"@context": "https://schema.org",
						"@type": "ItemList",
						name: "Karcagi Méz fajtamézek",
						itemListElement: products.map((p, index) => ({
							"@type": "ListItem",
							position: index + 1,
							url: `${SITE_URL}/termek/${p.slug}`,
							name: p.name,
						})),
					},
				],
			};
		} else if (pathname.startsWith("/termek/")) {
			const slug = pathname.slice("/termek/".length);
			const product =
				SLUG_REGEX.test(slug)
					? await prisma.products.findUnique({
							where: { slug },
							include: { images: { orderBy: { orderIndex: "asc" } } },
					  })
					: null;

			if (product) {
				const productImage = pickProductImage(product);
				const allProductImages = (product.images || []).map((img) => toAbsoluteUrl(img.url));
				const cleanDesc = truncateText(
					product.desc?.trim() ||
						`${product.name} közvetlenül Nagy Attila Csaba karcagi őstermelőtől. Elérhető 500 g (${product.price500g} Ft) és 1000 g (${product.price1kg} Ft) kiszerelésben.`,
				);

				meta = {
					title: `${product.name} — Termelői fajtaméz | Karcagi Méz`,
					description: cleanDesc,
					canonical: `${SITE_URL}/termek/${product.slug}`,
					ogType: "product",
					ogImage: productImage,
					ogImageAlt: `${product.name} — Karcagi Méz`,
					schemas: [
						buildBreadcrumbSchema([
							{ name: "Főoldal", url: `${SITE_URL}/` },
							{ name: "Mézeink", url: `${SITE_URL}/termekek` },
							{ name: product.name, url: `${SITE_URL}/termek/${product.slug}` },
						]),
						{
							"@context": "https://schema.org",
							"@type": "Product",
							name: product.name,
							description:
								product.desc?.trim() ||
								"Termelői fajtaméz a Nagykunság vidékéről, közvetlenül a méhésztől.",
							image: allProductImages.length > 0 ? allProductImages : [productImage],
							brand: {
								"@type": "Brand",
								name: "Karcagi Méz",
							},
							offers: [
								{
									"@type": "Offer",
									name: `${product.name} — 500 g`,
									price: product.price500g,
									priceCurrency: "HUF",
									availability: "https://schema.org/InStock",
									url: `${SITE_URL}/termek/${product.slug}`,
									seller: { "@id": `${SITE_URL}/#organization` },
								},
								{
									"@type": "Offer",
									name: `${product.name} — 1000 g (1 kg)`,
									price: product.price1kg,
									priceCurrency: "HUF",
									availability: "https://schema.org/InStock",
									url: `${SITE_URL}/termek/${product.slug}`,
									seller: { "@id": `${SITE_URL}/#organization` },
								},
							],
						},
					],
				};
			} else {
				statusCode = 404;
				meta = {
					title: "A keresett méz nem található — Karcagi Méz",
					description: "A keresett termelői méz jelenleg nem érhető el kínálatunkban.",
					canonical: `${SITE_URL}/termekek`,
					robots: "noindex, follow",
					schemas: [],
				};
			}
		} else if (pathname === "/tortenet") {
			meta = {
				title: "Történetünk — A karcagi méhészet története | Karcagi Méz",
				description:
					"Ismerd meg Nagy Attila Csaba karcagi méhészetének történetét, a vándorméhészet mindennapjait és a kíméletes mézpergetés hagyományát.",
				canonical: `${SITE_URL}/tortenet`,
				ogType: "article",
				ogImage: DEFAULT_OG_IMAGE,
				ogImageAlt: "A Karcagi Méz méhészeti története",
				schemas: [
					buildBreadcrumbSchema([
						{ name: "Főoldal", url: `${SITE_URL}/` },
						{ name: "Történetünk", url: `${SITE_URL}/tortenet` },
					]),
				],
			};
		} else if (pathname === "/kapcsolat") {
			meta = {
				title: "Kapcsolat, rendelés és piaci átvétel — Karcagi Méz",
				description:
					"Rendelj termelői mézet telefonon (+36 30 252 8741) egész héten! Személyes átvétel csütörtökön és szombaton a karcagi piacon, vasárnap a mezőtúri piacon, valamint heti budapesti kiszállítással.",
				canonical: `${SITE_URL}/kapcsolat`,
				ogType: "website",
				ogImage: DEFAULT_OG_IMAGE,
				ogImageAlt: "Karcagi Méz kapcsolat és piaci átvételi pontok",
				schemas: [
					buildLocalBusinessSchema(),
					buildBreadcrumbSchema([
						{ name: "Főoldal", url: `${SITE_URL}/` },
						{ name: "Kapcsolat", url: `${SITE_URL}/kapcsolat` },
					]),
				],
			};
		} else if (pathname === "/adatvedelmi-tajekoztato") {
			meta = {
				title: "Adatvédelmi tájékoztató — Karcagi Méz",
				description: "A Karcagi Méz weboldal adatkezelési és adatvédelmi tájékoztatója.",
				canonical: `${SITE_URL}/adatvedelmi-tajekoztato`,
				ogType: "website",
				schemas: [
					buildBreadcrumbSchema([
						{ name: "Főoldal", url: `${SITE_URL}/` },
						{ name: "Adatvédelmi tájékoztató", url: `${SITE_URL}/adatvedelmi-tajekoztato` },
					]),
				],
			};
		} else if (pathname.startsWith("/admin")) {
			meta = {
				title: "Adminisztráció — Karcagi Méz",
				description: "Karcagi Méz adminisztrációs felület.",
				canonical: `${SITE_URL}/admin`,
				robots: "noindex, nofollow",
				schemas: [],
			};
		} else if (pathname !== "/") {
			statusCode = 404;
			meta = {
				title: "Az oldal nem található — Karcagi Méz",
				description: "A keresett oldal nem található.",
				canonical: `${SITE_URL}/`,
				robots: "noindex, follow",
				schemas: [],
			};
		}

		const rendered = renderHtmlWithMeta(template, meta);
		res.setHeader("Content-Type", "text/html; charset=utf-8");
		res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
		return res.status(statusCode).send(rendered);
	} catch (error) {
		return next(error);
	}
}
