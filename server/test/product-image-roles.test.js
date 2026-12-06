import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, rmdirSync, unlinkSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import jwt from "jsonwebtoken";

const tempDir = mkdtempSync(path.join(os.tmpdir(), "product-image-roles-"));
const database = path.join(tempDir, "test.db");
const secret = "product-image-test-secret";
let server;
let prisma;
let baseUrl;

before(async () => {
	process.env.DATABASE_URL = `file:${database}`;
	process.env.JWT_SECRET = secret;
	execFileSync("npx", ["prisma", "db", "push", "--skip-generate"], {
		cwd: fileURLToPath(new URL("..", import.meta.url)),
		env: process.env,
		stdio: "pipe",
	});

	const { default: app } = await import("../src/app.js");
	({ default: prisma } = await import("../src/config/prisma.js"));
        await prisma.admins.create({ data: { id: 1, username: "admin", passwordHash: "test-hash" } });
	server = await new Promise((resolve) => {
		const listener = app.listen(0, "127.0.0.1", () => resolve(listener));
	});
	baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
	if (server) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
	if (prisma) await prisma.$disconnect();
	for (const suffix of ["", "-journal", "-wal", "-shm"]) {
		if (existsSync(database + suffix)) unlinkSync(database + suffix);
	}
	rmdirSync(tempDir);
});

async function request(pathname, { method = "GET", body } = {}) {
	const response = await fetch(`${baseUrl}${pathname}`, {
		method,
		headers: {
			Authorization: `Bearer ${jwt.sign({ id: 1 }, secret)}`,
			"Content-Type": "application/json",
		},
		body: body && JSON.stringify(body),
	});
	const result = await response.json();
	assert.ok(response.ok, JSON.stringify(result));
	return result;
}

test("showcase and hero selections persist across updates and reads", async () => {
	const product = await request("/api/products", {
		method: "POST",
		body: {
			name: "Teszt méz",
			price500g: 1000,
			price1kg: 2000,
			images: [
				{ url: "/images/hero.webp", alt: "Hero", isHero: true },
				{ url: "/images/showcase.webp", alt: "Bemutató", isShowcase: true },
				{ url: "/images/one.webp", alt: "Első" },
				{ url: "/images/two.webp", alt: "Második" },
			],
		},
	});
	assert.equal(product.heroImage, "/images/hero.webp");
	assert.equal(product.showcaseImage, "/images/showcase.webp");
	assert.equal(product.image, "/images/one.webp");

	const updated = await request(`/api/products/${product.id}`, {
		method: "PUT",
		body: {
			images: [
				{ url: "/images/two.webp", alt: "Második" },
				{ url: "/images/hero.webp", alt: "Hero", isHero: true },
				{ url: "/images/one.webp", alt: "Első", isShowcase: true },
				{ url: "/images/showcase.webp", alt: "Korábbi bemutató" },
			],
		},
	});
	assert.equal(updated.heroImage, "/images/hero.webp");
	assert.equal(updated.showcaseImage, "/images/one.webp");
	assert.equal(updated.image, "/images/two.webp");

	const reloaded = await request(`/api/products/${product.slug}`);
	assert.deepEqual(
		reloaded.images.map(({ url, isHero, isShowcase }) => ({ url, isHero, isShowcase })),
		[
			{ url: "/images/two.webp", isHero: false, isShowcase: false },
			{ url: "/images/hero.webp", isHero: true, isShowcase: false },
			{ url: "/images/one.webp", isHero: false, isShowcase: true },
			{ url: "/images/showcase.webp", isHero: false, isShowcase: false },
		],
	);
	assert.equal(reloaded.showcaseImage, "/images/one.webp");

	const showcaseOnly = await request(`/api/products/${product.id}`, {
		method: "PUT",
		body: { images: [{ url: "/images/one.webp", isShowcase: true }] },
	});
	assert.equal(showcaseOnly.showcaseImage, "/images/one.webp");
	assert.equal(showcaseOnly.image, "/images/one.webp");
	assert.equal(showcaseOnly.heroImage, null);

	const heroOnly = await request(`/api/products/${product.id}`, {
		method: "PUT",
		body: { images: [{ url: "/images/hero.webp", isHero: true }] },
	});
	assert.equal(heroOnly.showcaseImage, null);
	assert.equal(heroOnly.image, "/images/hero.webp");
	assert.equal(heroOnly.heroImage, "/images/hero.webp");
});
