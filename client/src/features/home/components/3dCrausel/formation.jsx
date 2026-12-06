import { useEffect, useRef } from "react";
import FloatingTooltip from "../Tooltip.jsx";

import {
	clamp,
	copyPose,
	easeInOut,
	focusScore,
	getLayout,
	HOVER_EASE,
	HOVER_ZOOM,
	lerpPose,
	MORPH_DUR,
	MORPH_STAGGER,
	PARALLAX_MAX,
	PERSP,
	poseFor,
	poseTransform,
	SPRING,
	SWAP_BAND,
	SWAP_FLOOR,
	SWAP_SPEED_REF,
	AUTOPLAY_RESUME_DELAY_MS,
	AUTOPLAY_SPEED,
} from "./formation-poses.js";

const EMPTY_WORKS = [];

const zeroPose = () => ({
	o: 0,
	rx: 0,
	ry: 0,
	rz: 0,
	s: 1,
	x: 0,
	y: 0,
	z: 0,
});

const createState = () => ({
	browse: 0,
	curTX: 0,
	curTY: 0,
	cursor: { inside: false, x: 0, y: 0 },
	hoverCard: null,
	lastFocused: null,
	lastTime: 0,
	lastX: 0,
	morphMs: 0,
	morphing: false,
	onScreen: true,
	press: null,
	raf: 0,
	reduced: false,
	seeded: false,
	vel: 0,
	visible: true,
	autoResumeAt: 0,
});

const makeCards = (works) =>
	works.map((work, index) => ({
		cur: zeroPose(),
		from: zeroPose(),
		hov: 0,
		tipScale: 1,
		index,
		inner: null,
		outer: null,
		prevZ: 0,
		swap: 0,
		work,
	}));

const pad = (n) => String(n).padStart(2, "0");

const isDragging = (s) => s.press?.committed === true;

const isUI = (target) =>
	target instanceof Element && target.closest("[data-fm-ui]") !== null;

export const Formation = ({ works = EMPTY_WORKS, onCardClick }) => {
	const rootRef = useRef(null);
        const dotRefs = useRef([]);
        const activeIndexRef = useRef(0);
	const parallaxRef = useRef(null);
	const counterRef = useRef(null);

	const sRef = useRef(null);
	if (sRef.current === null) {
		sRef.current = createState();
	}
	const cardsRef = useRef(null);
	if (cardsRef.current === null) {
		cardsRef.current = makeCards(works);
	}
	const cardElementsRef = useRef({ inner: [], outer: [] });
	const n = works.length;

	const layoutRef = useRef(null);
	const boxRef = useRef({ h: 0, left: 0, top: 0, w: 0 });
	const modeRef = useRef("flat");
	const firstMode = useRef(true);
	const renderStaticRef = useRef(() => {});
	const applyCardSizesRef = useRef(() => {});
	const hoverHitRef = useRef(() => null);

	const applyCardSizes = () => {
		const L = layoutRef.current;
		if (!L) return;
		for (const card of cardsRef.current) {
			const { outer } = card;
			if (!outer) continue;
			outer.style.width = `${L.cardW}px`;
			outer.style.height = `${L.cardH}px`;
			outer.style.marginLeft = `${-L.cardW / 2}px`;
			outer.style.marginTop = `${-L.cardH / 2}px`;
		}
	};

	const hoverHit = (px, py) => {
		const box = boxRef.current;
		const inRect = (el) => {
			const r = el.getBoundingClientRect();
			const l = r.left - box.left;
			const t = r.top - box.top;
			return px >= l && px <= l + r.width && py >= t && py <= t + r.height;
		};
		const stickyCard = sRef.current.hoverCard;
		if (
			stickyCard &&
			stickyCard.cur.o >= 0.5 &&
			stickyCard.outer &&
			inRect(stickyCard.outer)
		) {
			return stickyCard;
		}
		let best = null;
		let bestZ = -Infinity;
		for (const card of cardsRef.current) {
			if (card.cur.o < 0.5) continue;
			const el = card.outer;
			if (!el) continue;
			if (inRect(el) && card.cur.z > bestZ) {
				bestZ = card.cur.z;
				best = card;
			}
		}
		return best;
	};

	const renderStatic = () => {
		const L = layoutRef.current;
		if (!L) return;
		const m = modeRef.current;
		let focused = null;
		let best = Infinity;
		for (const card of cardsRef.current) {
			const p = poseFor(m, card.index, L, 0);
			copyPose(card.cur, p);
			if (card.outer) {
				card.outer.style.transform = poseTransform(p);
				card.outer.style.opacity = String(p.o);
			}
			card.inner?.style.setProperty("--hv", "0");
			const score = focusScore(p);
			if (score < best) {
				best = score;
				focused = card;
			}
		}
		if (parallaxRef.current) {
			parallaxRef.current.style.transform = "";
		}
		if (counterRef.current && focused) {
			counterRef.current.textContent = `${pad(focused.index + 1)} — ${pad(n)}`;
		}
	};

	const onPointerDown = (e) => {
		if (isUI(e.target)) return;
		if (sRef.current.press) return;
		const root = rootRef.current;
		if (!root) return;
		sRef.current.autoResumeAt =
			performance.now() + AUTOPLAY_RESUME_DELAY_MS;
		const box = boxRef.current;
		const rect = root.getBoundingClientRect();
		box.left = rect.left;
		box.top = rect.top;
		const lx = e.clientX - box.left;
		const ly = e.clientY - box.top;
		sRef.current.cursor.x = lx;
		sRef.current.cursor.y = ly;
		sRef.current.cursor.inside = true;
		sRef.current.lastX = lx;
		sRef.current.press = {
			card: sRef.current.morphing ? null : hoverHitRef.current(lx, ly),
			committed: false,
			id: e.pointerId,
			x: lx,
			y: ly,
		};
	};

	const onPointerMove = (e) => {
		const { press } = sRef.current;
		if (press && press.id !== e.pointerId) return;
		const box = boxRef.current;
		const lx = e.clientX - box.left;
		const ly = e.clientY - box.top;
		sRef.current.cursor.x = lx;
		sRef.current.cursor.y = ly;
		sRef.current.cursor.inside = true;
		if (press && !sRef.current.morphing) {
			if (!press.committed) {
				const dist = Math.hypot(lx - press.x, ly - press.y);
				if (dist > 8) {
					press.committed = true;
					rootRef.current?.setPointerCapture(press.id);
				}
			}
			if (press.committed) {
				const gain =
					modeRef.current === "flat" || modeRef.current === "ring" ? 1.4 : 1;
				const d = (lx - sRef.current.lastX) * gain;
				sRef.current.browse += d;
				sRef.current.vel = d;
			}
		}
		sRef.current.lastX = lx;
	};

	const endPress = (e) => {
		const { press } = sRef.current;
		if (!press || press.id !== e.pointerId) return;
		const root = rootRef.current;
		const rect = root?.getBoundingClientRect();
		if (rect) {
			boxRef.current.left = rect.left;
			boxRef.current.top = rect.top;
		}
		const box = boxRef.current;
		const lx = e.clientX - box.left;
		const ly = e.clientY - box.top;
		sRef.current.cursor.x = lx;
		sRef.current.cursor.y = ly;
		sRef.current.cursor.inside = true;
		if (root?.hasPointerCapture(press.id)) {
			root.releasePointerCapture(press.id);
		}
		sRef.current.press = null;
	};

	const onPointerLeave = () => {
		if (sRef.current.press && !sRef.current.press.committed) {
			sRef.current.press = null;
		}
		if (isDragging(sRef.current)) return;
		sRef.current.cursor.inside = false;
		sRef.current.hoverCard = null;
	};

	useEffect(() => {
		renderStaticRef.current = renderStatic;
		applyCardSizesRef.current = applyCardSizes;
		hoverHitRef.current = hoverHit;
	});

	useEffect(() => {
		const root = rootRef.current;
		if (!root) return;
		const st = sRef.current;
		cardsRef.current = makeCards(works);
		cardsRef.current.forEach((card, index) => {
			card.outer = cardElementsRef.current.outer[index] ?? null;
			card.inner = cardElementsRef.current.inner[index] ?? null;
		});

		st.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		const box = boxRef.current;
		const cards = cardsRef.current;

		const measure = () => {
			const r = root.getBoundingClientRect();
			box.left = r.left;
			box.top = r.top;
			if (r.width < 1 || r.height < 1) return false;
			const w = Math.round(r.width);
			const h = Math.round(r.height);
			const changed = w !== box.w || h !== box.h;
			box.w = w;
			box.h = h;
			return changed;
		};

		const relayout = () => {
			if (!measure()) return;
			layoutRef.current = getLayout(box.w, box.h, n);
			if (!st.cursor.inside) {
				st.cursor.x = box.w / 2;
				st.cursor.y = box.h / 2;
			}
			applyCardSizesRef.current();
			if (st.reduced) {
				renderStaticRef.current();
			}
		};

		relayout();

		const staggerDenom = Math.max(1, n - 1);

		const advancePoses = (L, mode2, dt) => {
			if (st.morphing) {
				st.morphMs += dt;
				let allDone = true;
				for (const card of cards) {
					const p = clamp(
						(st.morphMs - (MORPH_STAGGER * card.index) / staggerDenom) /
							MORPH_DUR,
						0,
						1,
					);
					if (p < 1) allDone = false;
					lerpPose(
						card.cur,
						card.from,
						poseFor(mode2, card.index, L, 0),
						easeInOut(p),
					);
				}
				if (allDone) {
					st.morphing = false;
				}
				return;
			}
			for (const card of cards) {
				const t2 = poseFor(mode2, card.index, L, st.browse);
				const { cur } = card;
				if (!st.seeded || (mode2 === "tilt" && Math.abs(t2.x - cur.x) > L.W)) {
					copyPose(cur, t2);
				} else {
					lerpPose(cur, cur, t2, SPRING);
				}
			}
			st.seeded = true;
		};

		const swapTarget = (card, L) => {
			let tgt = 0;
			const a = card.cur;
			for (const other of cards) {
				if (other === card) continue;
				const b = other.cur;
				if (
					Math.abs(a.x - b.x) < (L.cardW * a.s + L.cardW * b.s) / 2 &&
					Math.abs(a.y - b.y) < (L.cardH * a.s + L.cardH * b.s) / 2
				) {
					const gapNow = a.z - b.z;
					const prox = Math.max(0, 1 - Math.abs(gapNow) / SWAP_BAND);
					const gapPrev = card.prevZ - other.prevZ;
					const cross = Math.min(
						1,
						Math.abs(gapNow - gapPrev) / SWAP_SPEED_REF,
					);
					const v = prox * cross;
					if (v > tgt) tgt = v;
				}
			}
			return tgt;
		};

		const frame = (now) => {
			const L = layoutRef.current;
			if (!L) {
				st.raf = requestAnimationFrame(frame);
				return;
			}
			const dt = Math.min(50, now - (st.lastTime || now));
			st.lastTime = now;
			const mode2 = modeRef.current;
			const dragging = isDragging(st);



			if (dragging || st.morphing) {
				st.hoverCard = null;
			} else if (st.cursor.inside) {
				st.hoverCard = hoverHitRef.current(st.cursor.x, st.cursor.y);
			}

			root.style.cursor = dragging
				? "grabbing"
				: st.hoverCard?.work.slug
					? "pointer"
					: "grab";

			if (!dragging && !st.morphing) {
				st.browse += st.vel;
				st.vel *= 0.92;
				if (Math.abs(st.vel) < 0.02) st.vel = 0;
				const openTooltipEl = cards.some(
					(card) => card.outer?.dataset.tooltipOpen === "true",
				);
				if (st.hoverCard || openTooltipEl) {
					st.autoResumeAt = now + AUTOPLAY_RESUME_DELAY_MS;
				} else if (now >= st.autoResumeAt) {
					st.browse += dt * AUTOPLAY_SPEED;
				}
			}

			const ty = (st.cursor.x / L.W - 0.5) * PARALLAX_MAX;
			const tx = (0.5 - st.cursor.y / L.H) * PARALLAX_MAX;
			st.curTX += (tx - st.curTX) * 0.06;
			st.curTY += (ty - st.curTY) * 0.06;
			if (parallaxRef.current) {
				parallaxRef.current.style.transform = `rotateX(${st.curTX}deg) rotateY(${st.curTY}deg)`;
			}

			advancePoses(L, mode2, dt);

			let focusedIndex = 0;
			let focusedZ = -Infinity;
			for (const card of cards) {
				if (card.cur.z > focusedZ) {
					focusedZ = card.cur.z;
					focusedIndex = card.index;
				}
			}
			if (activeIndexRef.current !== focusedIndex) {
                                activeIndexRef.current = focusedIndex;
                                dotRefs.current.forEach((btn, idx) => {
                                        if (!btn) return;
                                        const isAct = idx === focusedIndex;
                                        const rawColor = btn.dataset.themeColor || "";
                                        btn.style.width = isAct ? "24px" : "6px";
                                        btn.style.backgroundColor = isAct && rawColor
                                                ? `color-mix(in srgb, ${rawColor} 84%, white)`
                                                : "";
                                        btn.style.filter = isAct ? "brightness(1.15) saturate(1.2)" : "";
                                        if (isAct) {
                                                btn.setAttribute("aria-current", "true");
                                                btn.classList.remove("bg-system-grey-400");
                                                if (!btn.dataset.themeColor) btn.classList.add("bg-primary-400");
                                        } else {
                                                btn.removeAttribute("aria-current");
                                                btn.classList.remove("bg-primary-400");
                                                btn.classList.add("bg-system-grey-400");
                                        }
                                });
                        }

			for (const card of cards) {
				card.hov += ((card === st.hoverCard ? 1 : 0) - card.hov) * HOVER_EASE;
			}

			for (const card of cards) {
				card.swap += (swapTarget(card, L) - card.swap) * 0.3;
			}

			for (const card of cards) {
				const { cur } = card;
				const isTooltipOpen = card.outer?.dataset.tooltipOpen === "true";
				card.tipScale += ((isTooltipOpen ? 1.5 : 1) - card.tipScale) * 0.14;
				if (card.outer) {
					const scaledPose = card.tipScale !== 1 ? { ...cur, s: cur.s * card.tipScale } : cur;
					card.outer.style.transform = poseTransform(scaledPose, st.curTX, st.curTY);
					card.outer.style.opacity = String(
						cur.o * (1 - card.swap * (1 - SWAP_FLOOR)),
					);
				}
				card.inner?.style.setProperty("--hv", String(card.hov));
                                card.inner?.style.setProperty("--act", card.index === focusedIndex ? "1" : "0");
				card.prevZ = cur.z;
			}

			st.raf = requestAnimationFrame(frame);
		};

		const start = () => {
			if (!st.raf && !st.reduced) {
				st.lastTime = 0;
				st.raf = requestAnimationFrame(frame);
			}
		};
		const stop = () => {
			if (st.raf) {
				cancelAnimationFrame(st.raf);
				st.raf = 0;
			}
		};
		const evalRun = () => {
			if (st.onScreen && st.visible) start();
			else stop();
		};

		const io = new IntersectionObserver(
			(entries) => {
				const [entry] = entries;
				if (!entry) return;
				st.onScreen = entry.isIntersecting;
				evalRun();
			},
			{ threshold: 0 },
		);
		io.observe(root);

		const onVis = () => {
			st.visible = document.visibilityState === "visible";
			evalRun();
		};
		document.addEventListener("visibilitychange", onVis);

		const syncBoxOffset = () => {
			const r = root.getBoundingClientRect();
			box.left = r.left;
			box.top = r.top;
		};

		const ro = new ResizeObserver(() => relayout());
		ro.observe(root);
		window.addEventListener("resize", relayout);
		window.addEventListener("scroll", syncBoxOffset, { passive: true });

		const onWheel = (e) => {
			if (isUI(e.target)) return;
			if (st.reduced) return;
			st.autoResumeAt = performance.now() + AUTOPLAY_RESUME_DELAY_MS;
			e.preventDefault();
			if (st.morphing) return;
			const gain =
				modeRef.current === "flat" || modeRef.current === "ring" ? 0.6 : 0.8;
			const delta =
				Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
			const impulse = -delta * gain;
			st.browse += impulse;
			st.vel = impulse * 0.25;
		};
		root.addEventListener("wheel", onWheel, { passive: false });

		if (!st.reduced) {
			start();
		}

		return () => {
			stop();
			io.disconnect();
			ro.disconnect();
			document.removeEventListener("visibilitychange", onVis);
			window.removeEventListener("resize", relayout);
			window.removeEventListener("scroll", syncBoxOffset);
			root.removeEventListener("wheel", onWheel);
			st.seeded = false;
			firstMode.current = true;
			box.w = 0;
			box.h = 0;
		};
	}, [n, works]);

	useEffect(() => {
		const inners = cardsRef.current
			.map((c) => c.inner)
			.filter((el) => el !== null);
		if (!inners.length) return;
		if (sRef.current.reduced) {
			for (const el of inners) {
				el.style.filter = "none";
				el.style.opacity = "1";
				el.style.transform = "translate3d(0, 0%, 0) scale(1)";
			}
			return;
		}
		for (const el of inners) {
			el.style.filter = "blur(10px)";
			el.style.opacity = "0";
			el.style.transform = "translate3d(0, 8%, 0) scale(0.7)";
		}
		let cancelled = false;
		const animations = [];
		const total = inners.length;
		const play = () => {
			if (cancelled) return;
			inners.forEach((el, index) => {
				const edgeDist = Math.min(index, total - 1 - index);
				const anim = el.animate(
					[
						{
							filter: "blur(10px)",
							opacity: 0,
							transform: "translate3d(0, 8%, 0) scale(0.7)",
						},
						{
							filter: "blur(0px)",
							opacity: 1,
							transform: "translate3d(0, 0%, 0) scale(1)",
						},
					],
					{
						delay: 100 + edgeDist * 35,
						duration: 1000,
						easing: "cubic-bezier(0.16, 1, 0.3, 1)",
						fill: "forwards",
					},
				);
				anim.onfinish = () => {
					el.style.filter = "none";
					el.style.opacity = "1";
					el.style.transform = "translate3d(0, 0%, 0) scale(1)";
				};
				animations.push(anim);
			});
		};
		const playWhenReady = async () => {
			await document.fonts.ready;
			play();
		};
		void playWhenReady();
		return () => {
			cancelled = true;
			for (const anim of animations) anim.cancel();
		};
	}, [works]);

	const stageStyle = {
		touchAction: "pan-y",
	};

	return (
		<FloatingTooltip.Provider>
		<div className="relative flex h-full w-full flex-col">
		<section
				ref={rootRef}
				className="relative min-h-0 flex-1 select-none rounded-2xl"
				style={stageStyle}
				onPointerDown={onPointerDown}
				onPointerMove={onPointerMove}
				onPointerUp={endPress}
				onPointerCancel={endPress}
				onPointerLeave={onPointerLeave}
			>
				<div
					className="absolute inset-0"
					style={{ perspective: `${PERSP}px`, perspectiveOrigin: "50% 50%" }}
				>
					<div
						ref={parallaxRef}
						className="absolute inset-0"
						style={{ transformStyle: "preserve-3d" }}
					>
						{works.map((work, index) => (
							<FloatingTooltip.Trigger
								key={index}
								content={work.name}
								description={work.description}
								prices={work.prices}
								descriptionClassName="whitespace-pre-line"
								onActivate={
									work.slug ? () => onCardClick?.(work.slug) : undefined
								}
							>
								<div
									ref={(el) => {
										cardElementsRef.current.outer[index] = el;
										if (cardsRef.current[index]) {
											cardsRef.current[index].outer = el;
										}
									}}
									role={work.slug ? "link" : "img"}
									aria-label={
										work.slug
											? `Termék megtekintése, kép ${index + 1}`
											: `Kép ${index + 1}`
									}
									tabIndex={work.slug ? 0 : undefined}
									onKeyDown={(e) => {
										if (e.key === "Enter" && work.slug) {
											onCardClick?.(work.slug);
										}
									}}
									className="absolute left-1/2 top-1/2 focus-visible:outline focus-visible:outline-offset-4 focus-visible:outline-white"
									style={{ opacity: 0, transformStyle: "preserve-3d", willChange: "transform, opacity" }}
								>
									<div
										ref={(el) => {
											cardElementsRef.current.inner[index] = el;
											if (cardsRef.current[index]) {
												cardsRef.current[index].inner = el;
											}
										}}
										className="absolute inset-0"
										style={{
											opacity: 0,
										}}
									>
										{work.themeColor && (
                                                                                        <div
                                                                                                aria-hidden="true"
                                                                                                className="pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[320%] -translate-x-1/2 -translate-y-1/2 rounded-full"
                                                                                                style={{
                                                                                                        background: `radial-gradient(circle closest-side, ${work.themeColor}b8 0%, ${work.themeColor}66 24%, ${work.themeColor}24 46%, ${work.themeColor}08 64%, transparent 82%)`,
                                                                                                        opacity: "clamp(0.35, calc(0.30 + var(--hv, 0) * 0.55 + var(--act, 0) * 0.25), 0.95)",
                                                                                                        transform: "scale(calc(0.95 + var(--hv, 0) * 0.16 + var(--act, 0) * 0.08))",
                                                                                                        willChange: "opacity, transform",
                                                                                                }}
                                                                                        />
                                                                                )}
										<div
											className="absolute inset-0"
											style={{
												transform: `scale(calc(1 + ${HOVER_ZOOM} * var(--hv, 0)))`,
											}}
										>
											{work.image && (
												<img
													alt={work.title ? `${work.title} — termelői méz` : ""}
													draggable="false"
													src={work.image}
													className="absolute left-1/2 top-1/2 h-full w-auto max-w-full -translate-x-1/2 -translate-y-1/2 object-contain"
													style={{
														filter: "saturate(1.05) contrast(1.03)",
													}}
												/>
											)}
										</div>
									</div>
								</div>
							</FloatingTooltip.Trigger>
						))}
					</div>
				</div>
			</section>
			{n > 1 && (
				<div
					className="pointer-events-auto mt-4 flex shrink-0 items-center justify-center gap-1.5 md:hidden"
					data-fm-ui
					aria-label="Carousel navigáció"
				>
					{works.map((work, index) => {
                                                const isInitialActive = index === 0;
                                                return (
                                                        <button
                                                                key={work.slug || index}
                                                                ref={(el) => {
                                                                        dotRefs.current[index] = el;
                                                                }}
                                                                type="button"
                                                                data-fm-ui
                                                                data-theme-color={work.themeColor || ""}
                                                                aria-label={`${work.name} megjelenítése`}
                                                                aria-current={isInitialActive ? "true" : undefined}
                                                                className={`h-1.5 rounded-full transition-all duration-200 ${
                                                                        isInitialActive
                                                                                ? "w-6 bg-primary-400"
                                                                                : "w-1.5 bg-system-grey-400"
                                                                }`}
                                                                style={
                                                                        isInitialActive && work.themeColor
                                                                                ? {
                                                                                          backgroundColor: `color-mix(in srgb, ${work.themeColor} 84%, white)`,
                                                                                          filter: "brightness(1.15) saturate(1.2)",
                                                                                          width: "24px",
                                                                                  }
                                                                                : undefined
                                                                }
                                                                onClick={() => {
                                                                        sRef.current.browse =
                                                                                (-index * Math.PI * 2) / (n * 0.0042);
                                                                        sRef.current.vel = 0;
                                                                        sRef.current.autoResumeAt =
                                                                                performance.now() + AUTOPLAY_RESUME_DELAY_MS;
                                                                }}
                                                        />
                                                );
                                        })}
				</div>
			)}
			</div>
		</FloatingTooltip.Provider>
	);
};

export default Formation;
