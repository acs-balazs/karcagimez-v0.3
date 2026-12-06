import { useEffect } from "react";

const SITE_URL = "https://karcagimez.hu";
const DEFAULT_IMAGE = `${SITE_URL}/fedelezett-keret.webp`;

function upsertMeta(selector, attrName, attrValue, content) {
	let element = document.head.querySelector(selector);
	if (!element) {
		element = document.createElement("meta");
		element.setAttribute(attrName, attrValue);
		document.head.appendChild(element);
	}
	element.setAttribute("content", content);
}

function upsertCanonical(href) {
	let link = document.head.querySelector('link[rel="canonical"]');
	if (!link) {
		link = document.createElement("link");
		link.setAttribute("rel", "canonical");
		document.head.appendChild(link);
	}
	link.setAttribute("href", href);
}

export default function SeoHead({
	title,
	description,
	path = "/",
	image = DEFAULT_IMAGE,
	type = "website",
	noindex = false,
	schema = null,
}) {
	const cleanPath = path.startsWith("/") ? path : `/${path}`;
	const canonicalUrl = `${SITE_URL}${cleanPath === "/" ? "/" : cleanPath.replace(/\/+$/, "")}`;
	const resolvedImage = image?.startsWith("http")
		? image
		: `${SITE_URL}${image?.startsWith("/") ? "" : "/"}${image || "fedelezett-keret.webp"}`;

	useEffect(() => {
		if (title) {
			document.title = title;
		}
		if (description) {
			upsertMeta('meta[name="description"]', "name", "description", description);
			upsertMeta('meta[property="og:description"]', "property", "og:description", description);
			upsertMeta('meta[name="twitter:description"]', "name", "twitter:description", description);
		}
		if (title) {
			upsertMeta('meta[property="og:title"]', "property", "og:title", title);
			upsertMeta('meta[name="twitter:title"]', "name", "twitter:title", title);
		}

		upsertMeta('meta[property="og:type"]', "property", "og:type", type);
		upsertMeta('meta[property="og:url"]', "property", "og:url", canonicalUrl);
		upsertMeta('meta[property="og:image"]', "property", "og:image", resolvedImage);
		upsertMeta('meta[name="twitter:image"]', "name", "twitter:image", resolvedImage);
		upsertMeta(
			'meta[name="robots"]',
			"name",
			"robots",
			noindex ? "noindex, nofollow" : "index, follow, max-image-preview:large",
		);
		upsertCanonical(canonicalUrl);

		document.head
			.querySelectorAll('script[data-km-seo="true"]')
			.forEach((node) => node.remove());

		if (schema) {
			const schemas = Array.isArray(schema) ? schema : [schema];
			for (const entry of schemas) {
				const script = document.createElement("script");
				script.type = "application/ld+json";
				script.setAttribute("data-km-seo", "true");
				script.textContent = JSON.stringify(entry);
				document.head.appendChild(script);
			}
		}
	}, [canonicalUrl, description, noindex, resolvedImage, schema, title, type]);

	return null;
}
