import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import jwt from "jsonwebtoken";
import sharp from "sharp";

const rootDir = fileURLToPath(new URL("../..", import.meta.url));
const serverDir = path.join(rootDir, "server");
const clientDir = path.join(rootDir, "client");

const tempDir = mkdtempSync(path.join(os.tmpdir(), "karcagimez-audit-"));
const database = path.join(tempDir, "audit.db");
const imagesDir = path.join(tempDir, "images");
const secret = "audit-test-secret";

let server;
let prisma;
let baseUrl;

function authHeader() {
	return { Authorization: `Bearer ${jwt.sign({ id: 1, username: "admin" }, secret)}` };
}

before(async () => {
	process.env.DATABASE_URL = `file:${database}`;
	process.env.IMAGES_DIR = imagesDir;
	process.env.JWT_SECRET = secret;

	execFileSync("npx", ["prisma", "db", "push", "--skip-generate"], {
		cwd: serverDir,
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
	if (server) {
		await new Promise((resolve, reject) =>
			server.close((err) => (err ? reject(err) : resolve())),
		);
	}
	if (prisma) await prisma.$disconnect();
	rmSync(tempDir, { recursive: true, force: true });
});

test("1. Képfeltöltés WebP-be, immutable cache fejléc és árva fájlok automatikus törlése", async () => {
	const pngBuffer = await sharp({
		create: { width: 1600, height: 1200, channels: 3, background: { r: 242, g: 200, b: 85 } },
	})
		.png()
		.toBuffer();

	const form = new FormData();
	form.append("file", new Blob([pngBuffer], { type: "image/png" }), "teszt.png");

	const uploadRes = await fetch(`${baseUrl}/images`, {
		method: "POST",
		headers: authHeader(),
		body: form,
	});
	assert.equal(uploadRes.status, 201);
	const { url } = await uploadRes.json();
	assert.match(url, /^\/images\/[0-9a-f-]+\.webp$/);

	const savedFile = path.join(imagesDir, path.basename(url));
	assert.equal(existsSync(savedFile), true, "A feltöltött WebP fájlnak léteznie kell a lemezen");

	// Statikus kiszolgálás cache fejléceinek ellenőrzése
	const staticRes = await fetch(`${baseUrl}${url}`);
	assert.equal(staticRes.status, 200);
	assert.match(staticRes.headers.get("cache-control") || "", /immutable/);

	// Termék létrehozása ezzel a képpel, majd törlése -> a fájlnak is törlődnie kell
	const createRes = await fetch(`${baseUrl}/api/products`, {
		method: "POST",
		headers: { ...authHeader(), "Content-Type": "application/json" },
		body: JSON.stringify({
			name: "Audit Akácméz",
			price500g: 1500,
			price1kg: 2800,
			images: [{ url, alt: "Akác", isHero: true }],
		}),
	});
	assert.equal(createRes.status, 201);
	const created = await createRes.json();

	const deleteRes = await fetch(`${baseUrl}/api/products/${created.id}`, {
		method: "DELETE",
		headers: authHeader(),
	});
	assert.equal(deleteRes.status, 200);
	assert.equal(existsSync(savedFile), false, "Az árva képfájlnak törlődnie kell a lemezről");
});

test("2. Védett admin végpontok elutasítják a token nélküli kéréseket", async () => {
	const res = await fetch(`${baseUrl}/api/products`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ name: "Illegális", price500g: 100, price1kg: 200 }),
	});
	assert.equal(res.status, 401);
});

test("3. Kliens oldali függőségek tisztasága (nincs használatlan csomag)", async () => {
	const pkg = JSON.parse(await readFile(path.join(clientDir, "package.json"), "utf8"));
	const deps = Object.keys(pkg.dependencies || {});

	function walk(dir) {
		const entries = readdirSync(dir, { withFileTypes: true });
		return entries.flatMap((entry) => {
			const full = path.join(dir, entry.name);
			return entry.isDirectory() ? walk(full) : /\.(js|jsx|css)$/.test(entry.name) ? [full] : [];
		});
	}

	const sourceFiles = walk(path.join(clientDir, "src"));
	const allCode = (
		await Promise.all(sourceFiles.map((file) => readFile(file, "utf8")))
	).join("\n");

	const unused = deps.filter((dep) => {
		if (dep === "react-dom" || dep === "tailwindcss") return false;
		return !allCode.includes(dep);
	});

	assert.deepEqual(
		unused,
		[],
		`Használatlan függőségek a client/package.json-ban: ${unused.join(", ")}`,
	);
});

test("4. Admin session ellenőrzés (/api/admin/verify) és törölt fiók elutasítása", async () => {
        const okRes = await fetch(`${baseUrl}/api/admin/verify`, { headers: authHeader() });
        assert.equal(okRes.status, 200);
        const okBody = await okRes.json();
        assert.equal(okBody.authenticated, true);
        assert.equal(okBody.user.username, "admin");

        const ghostToken = jwt.sign({ id: 9999, username: "deleted" }, secret);
        const ghostRes = await fetch(`${baseUrl}/api/admin/verify`, {
                headers: { Authorization: `Bearer ${ghostToken}` },
        });
        assert.equal(ghostRes.status, 401);
});
