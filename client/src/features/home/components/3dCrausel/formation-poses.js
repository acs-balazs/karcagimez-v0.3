// Formation — adatkalkulációk, elrendezések és pózok (3D koordináták)
// Tiszta JavaScript (nem React), a 60 FPS rAF ciklus maximális teljesítményéért

export const MODES = [
	//{ id: "flat", label: "Flat" },
	//{ id: "tilt", label: "Tilt" },
	//{ id: "ring", label: "Ring" },
	{ id: "gallery", label: "Gallery" },
];

// ── Globális beállítások ────────────────────────────────────────────────────
export const SPRING = 0.12;
export const HOVER_EASE = 0.055;
export const HOVER_ZOOM = 0.26;
export const PARALLAX_MAX = 5;
export const PERSP = 1700;
export const MORPH_DUR = 680;
export const MORPH_STAGGER = 220;
export const SWAP_BAND = 64;
export const SWAP_SPEED_REF = 1.1;
export const SWAP_FLOOR = 0.6;
export const CARD_WIDTH_DESKTOP = 132;
export const CARD_WIDTH_MOBILE = 88;
export const AUTOPLAY_RESUME_DELAY_MS = 350;
export const AUTOPLAY_SPEED = 0.035;

//const DEG = Math.PI / 180;
const TWO_PI = Math.PI * 2;

// ── Matematikai segédfüggvények ─────────────────────────────────────────────
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
//const wrap = (x, p) => ((((x + p / 2) % p) + p) % p) - p / 2;
export const easeInOut = (t) =>
	t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;

export const copyPose = (dst, src) => {
	dst.x = src.x;
	dst.y = src.y;
	dst.z = src.z;
	dst.rx = src.rx;
	dst.ry = src.ry;
	dst.rz = src.rz;
	dst.s = src.s;
	dst.o = src.o;
};

export const lerpPose = (dst, a, b, t) => {
	dst.x = lerp(a.x, b.x, t);
	dst.y = lerp(a.y, b.y, t);
	dst.z = lerp(a.z, b.z, t);
	dst.rx = lerp(a.rx, b.rx, t);
	dst.ry = lerp(a.ry, b.ry, t);
	dst.rz = lerp(a.rz, b.rz, t);
	dst.s = lerp(a.s, b.s, t);
	dst.o = lerp(a.o, b.o, t);
};

export const focusScore = (p) => Math.abs(p.x) + Math.abs(p.y) - p.z;

export const poseTransform = (p) =>
	`translate3d(${p.x}px, ${p.y}px, ${p.z}px) rotateX(${p.rx}deg) rotateY(${p.ry}deg) rotateZ(${p.rz}deg) scale(${p.s})`;

// ── Elrendezés számítása (Mount és Resize esetén) ───────────────────────────
const buildFlatRing = (W, H, n, cardW, cardH, flatScale, portrait) => {
	const flatCY = portrait ? H * 0.015 : H * 0.045;
	const cw = cardW * flatScale;
	const ch = cardH * flatScale;
	const R0 = Math.min(W * 0.3, H * 0.38);

	const Rc = Math.min(
		W / 2 - cw * 0.5 - ch * 0.12 - 22,
		H / 2 - ch * 0.5 - flatCY - 22,
	);
	const Rx = portrait ? Rc : Math.min(R0, W / 2 - cardW * 0.6);
	const Ry = portrait ? Rc : Math.min(R0, H / 2 - cardH * 0.6);

	const M = 3000;
	const dphi = TWO_PI / M;
	const samples = Array.from({ length: M }, (_, k) => {
		const phi = k * dphi;
		const sp = Math.sin(phi);
		const cp = Math.cos(phi);
		return {
			ds: Math.sqrt(Rx * Rx * sp * sp + Ry * Ry * cp * cp) * dphi,
			fp: cw * Math.abs(cp) + ch * Math.abs(sp),
			phi,
		};
	});

	const count = (G) => {
		let s = 0;
		for (const sm of samples) {
			s += sm.ds / (sm.fp + G);
		}
		return s;
	};
	let lo = -0.85 * Math.min(cw, ch);
	let hi = Math.max(W, H);
	for (let it = 0; it < 60; it += 1) {
		const mid = (lo + hi) / 2;
		if (count(mid) > n) {
			lo = mid;
		} else {
			hi = mid;
		}
	}
	const G = (lo + hi) / 2;

	const flatAngles = [];
	let cum = 0;
	for (const sm of samples) {
		if (flatAngles.length >= n) {
			break;
		}
		while (flatAngles.length < n && cum >= flatAngles.length) {
			flatAngles.push(sm.phi);
		}
		cum += sm.ds / (sm.fp + G);
	}
	while (flatAngles.length < n) {
		flatAngles.push((TWO_PI * flatAngles.length) / n);
	}

	return { Rx, Ry, flatAngles, flatCY };
};

export const getLayout = (W, H, n) => {
	const mobile = W < 640;
	const portrait = H > W;
	const cardW = mobile ? CARD_WIDTH_MOBILE : CARD_WIDTH_DESKTOP;
	const cardH = Math.round(cardW * 1.34);
	const flatScale = mobile ? 0.42 : 0.62;
	const ring = buildFlatRing(W, H, n, cardW, cardH, flatScale, portrait);
	const galleryScale = mobile ? 0.82 : 1;
	const maxScale = galleryScale;
	const galleryRx = Math.max(0, W / 2 - (cardW * maxScale) / 2);
	const galleryRy = Math.max(0, H / 2 - (cardH * maxScale) / 2);
	return {
		H,
		W,
		cardH,
		cardW,
		flatScale,
		galleryScale,
		galleryRx,
		galleryRy,
		mobile,
		n,
		portrait,
		...ring,
	};
};

// ── Formációk: f(i, L, browse) → Pose ──────────────────────────────────────
/* const flatPose = (i, L, browse) => {
  const { n } = L;
  const slot = (((i + browse * 0.004) % n) + n) % n;
  const i0 = Math.floor(slot);
  const i1 = (i0 + 1) % n;
  const fr = slot - i0;
  const a0 = L.flatAngles.at(i0) ?? 0;
  let a1 = L.flatAngles.at(i1) ?? 0;
  if (a1 < a0) {
    a1 += TWO_PI;
  }
  const ang = lerp(a0, a1, fr);
  return {
    o: 1,
    rx: 0,
    ry: 0,
    rz: Math.sin(i * 3.1 + 1.2) * 7,
    s: L.flatScale,
    x: Math.cos(ang) * L.Rx,
    y: Math.sin(ang) * L.Ry + L.flatCY,
    z: 0,
  };
}; */

/* const tiltPose = (i, L, browse) => {
  const { n } = L;
  const unit = L.cardW * (L.mobile ? 1.12 : 1.5);
  const x = wrap((i - Math.floor(n / 2)) * unit + browse, n * unit);
  const Rarc = L.W * (L.mobile ? 1.5 : 1.2);
  const ax = Math.min(Math.abs(x), Rarc * 0.98);
  const y = -L.H * 0.05 + (Rarc - Math.sqrt(Rarc * Rarc - ax * ax));
  const rz = (Math.asin(clamp(x / Rarc, -1, 1)) / DEG) * 0.65;
  return {
    o: clamp((0.5 - Math.abs(x) / L.W) / 0.13, 0, 1),
    rx: 0,
    ry: 0,
    rz,
    s: L.mobile ? 0.92 : 1.18,
    x,
    y,
    z: 0,
  };
}; */

/* const ringPose = (i, L, browse) => {
  const t = (i / L.n) * TWO_PI + browse * 0.0016;
  const R = Math.min(L.W, L.H) * 0.38;
  const lx = Math.sin(t) * R * (L.portrait ? 1.04 : 1.46);
  const lz = Math.cos(t) * R;
  const A = 63 * DEG;
  const y0 = lz * Math.sin(A);
  const depth = lz * Math.cos(A);
  const B = -21 * DEG;
  const x = lx * Math.cos(B) - y0 * Math.sin(B);
  const y = lx * Math.sin(B) + y0 * Math.cos(B);
  const k = (lz / R + 1) / 2;
  return {
    o: 1,
    rx: 0,
    ry: 0,
    rz: (lx / R) * (L.mobile ? 3 : 6),
    s: (L.mobile ? 0.36 : 0.6) + k * (L.mobile ? 0.19 : 0.42),
    x,
    y,
    z: depth,
  };
}; */

const galleryPose = (i, L, browse) => {
	const theta = (i / L.n) * TWO_PI + browse * 0.0042;
	const c = Math.cos(theta);
	const front = (c + 1) / 2;
	const mobileOpacity = clamp((c + 0.65) / 0.5, 0, 1);
	return {
		o: L.mobile ? mobileOpacity : 1,
		rx: 0,
		ry: 0,
		rz: 0,
		s: L.galleryScale * (0.66 + front * 0.34),
		x: Math.sin(theta) * L.galleryRx,
		y: c * L.galleryRy,
		z: c * clamp(L.W * 0.18, 95, 150),
	};
};

export const poseFor = (mode, i, L, browse) => {
	//if (mode === "flat") {
	//  return flatPose(i, L, browse);
	//}
	//if (mode === "tilt") {
	//  return tiltPose(i, L, browse);
	//}
	//if (mode === "ring") {
	//  return ringPose(i, L, browse);
	//}
	return galleryPose(i, L, browse);
};
