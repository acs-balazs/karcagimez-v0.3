import { api, getImageUrl } from "../services/api.js";

const preloadedImages = [];
if (typeof window !== "undefined") {
	window.__kmPreloadedImages = preloadedImages;
}

function runWhenIdle(fn) {
	if (typeof window !== "undefined" && typeof window.requestIdleCallback === "function") {
		window.requestIdleCallback(() => fn(), { timeout: 600 });
	} else {
		setTimeout(fn, 60);
	}
}

function decodeImage(src) {
	if (!src) return Promise.resolve();
	return new Promise((resolve) => {
		const img = new Image();
		img.decoding = "async";
		img.onload = () => {
			preloadedImages.push(img);
			runWhenIdle(() => {
				if (typeof img.decode === "function") {
					img.decode().then(resolve).catch(resolve);
				} else {
					resolve();
				}
			});
		};
		img.onerror = () => resolve();
		img.src = src;
	});
}

function isLowResourceMode() {
	if (typeof navigator === "undefined") return false;
	const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
	if (!conn) return false;
	if (conn.saveData) return true;
	if (conn.effectiveType === "slow-2g" || conn.effectiveType === "2g") return true;
	return false;
}

function resolveRawImage(item) {
	if (!item) return "";
	if (typeof item === "string") return getImageUrl(item);
	const raw = item.url || item.image_url || item.image || item.path || "";
	return raw ? getImageUrl(raw) : "";
}

function getFirstProductImageUrl(product) {
	if (!product) return "";
	const direct = resolveRawImage(product.heroImage || product.image_url || product.image);
	if (direct) return direct;
	if (Array.isArray(product.images) && product.images.length > 0) {
		return resolveRawImage(product.images[0]);
	}
	return "";
}

function getFirstStoryImageUrl(storyData) {
	const years = Array.isArray(storyData) ? storyData : storyData?.years;
	if (!Array.isArray(years) || years.length === 0) return "";

	for (const yearItem of years) {
		if (Array.isArray(yearItem?.album) && yearItem.album.length > 0) {
			const url = resolveRawImage(yearItem.album[0]);
			if (url) return url;
		}
		if (Array.isArray(yearItem?.blocks)) {
			for (const block of yearItem.blocks) {
				if (Array.isArray(block?.images) && block.images.length > 0) {
					const url = resolveRawImage(block.images[0]);
					if (url) return url;
				}
			}
		}
	}
	return "";
}

export async function preloadCriticalAndLightAssets() {
	const criticalPromise = Promise.all([
		decodeImage("/fedelezett-keret.webp"),
		decodeImage("/logo.svg"),
	]);

	if (!isLowResourceMode()) {
		import("../pages/StoryPage.jsx").catch(() => {});
		import("../pages/ProductDetailPage.jsx").catch(() => {});
		import("../pages/ContactPage.jsx").catch(() => {});

		api.getProducts()
			.then((data) => {
				const list = Array.isArray(data) ? data : data?.products || [];
				const topImages = list.slice(0, 6).map(getFirstProductImageUrl).filter(Boolean);
				return Promise.all(topImages.map((url) => decodeImage(url)));
			})
			.catch(() => {});

		api.getStory()
			.then((storyData) => {
				const firstStoryImg = getFirstStoryImageUrl(storyData);
				if (firstStoryImg) return decodeImage(firstStoryImg);
				return null;
			})
			.catch(() => {});
	}

	await criticalPromise;
}
