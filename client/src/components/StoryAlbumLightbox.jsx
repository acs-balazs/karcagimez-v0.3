import {
	AnimatePresence,
	animate,
	motion,
	useMotionValue,
	useReducedMotion,
	useTransform,
} from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const EASE = [0.22, 1, 0.36, 1];
const OPEN = { type: "spring", duration: 0.5, bounce: 0.12 };
const CLOSE = { type: "spring", duration: 0.42, bounce: 0.08 };
const SLIDE_SPRING = { type: "spring", stiffness: 360, damping: 34, mass: 0.85 };
const SETTLE = { type: "spring", stiffness: 400, damping: 32 };

const MARGIN = 48;
const MARGIN_SMALL = 12;
const CAPTION_ROOM = 56;
const SLIDE_GAP = 24;
const OPEN_RADIUS = 10;
const DISMISS_DISTANCE = 110;
const DISMISS_SPEED = 0.55;
const SWIPE_SPEED = 0.38;
const AXIS_LOCK = 6;

function fitRect(naturalW = 1600, naturalH = 1067, vw = window.innerWidth, vh = window.innerHeight) {
	const margin = vw < 640 ? MARGIN_SMALL : MARGIN;
	const maxW = vw - margin * 2;
	const maxH = vh - margin * 2 - CAPTION_ROOM;
	const scale = Math.min(maxW / naturalW, maxH / naturalH);
	const width = naturalW * scale;
	const height = naturalH * scale;
	return {
		left: (vw - width) / 2,
		top: (vh - CAPTION_ROOM - height) / 2,
		width,
		height,
	};
}

function IconButton({ label, onClick, className = "", children, buttonRef, disabled }) {
	return (
		<button
			aria-label={label}
			className={`flex size-10 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white transition-colors duration-150 hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white/70 disabled:pointer-events-none disabled:opacity-30 ${className}`}
			disabled={disabled}
			onClick={onClick}
			ref={buttonRef}
			type="button"
		>
			{children}
		</button>
	);
}

function Chevron({ flip }) {
	return (
		<svg
			aria-hidden="true"
			className={`size-4 ${flip ? "rotate-180" : ""}`}
			fill="none"
			viewBox="0 0 16 16"
		>
			<path
				d="m6 3.5 4.5 4.5L6 12.5"
				stroke="currentColor"
				strokeLinecap="round"
				strokeLinejoin="round"
				strokeWidth="1.6"
			/>
		</svg>
	);
}

export default function StoryAlbumLightbox({ images, initialIndex = 0, originRect, onClose }) {
	const [index, setIndex] = useState(initialIndex);
	const [dimensions, setDimensions] = useState({});
	const [viewport, setViewport] = useState(() => ({
		width: window.innerWidth,
		height: window.innerHeight,
	}));
	const [settled, setSettled] = useState(false);
	const [closing, setClosing] = useState(false);

	const closeRef = useRef(null);
	const dialogRef = useRef(null);
	const drag = useRef(null);
	const slideAnimRef = useRef(null);

	const reduceMotion = useReducedMotion();
	const x = useMotionValue(0);
	const y = useMotionValue(0);
	const scale = useMotionValue(1);
	const alpha = useMotionValue(1);
	const fade = useMotionValue(0);
	const backdrop = useTransform(fade, (v) => v * 0.92);

	const image = images[index];
	const hasPrev = index > 0;
	const hasNext = index < images.length - 1;
	const stepStride = viewport.width + SLIDE_GAP;

	const getRectFor = useCallback(
		(img) => {
			const dim = (img && dimensions[img.src]) || { width: 1600, height: 1067 };
			return fitRect(dim.width, dim.height, viewport.width, viewport.height);
		},
		[dimensions, viewport.height, viewport.width],
	);

	const rect = getRectFor(image);

	const recordDimensions = useCallback((src, width, height) => {
		if (!src || !width || !height) return;
		setDimensions((prev) =>
			prev[src]?.width === width && prev[src]?.height === height
				? prev
				: { ...prev, [src]: { width, height } },
		);
	}, []);

	useEffect(() => {
		for (let offset = -2; offset <= 2; offset += 1) {
			if (offset === 0) continue;
			const neighbor = images[index + offset];
			if (!neighbor?.src) continue;
			const preloader = new Image();
			preloader.src = neighbor.src;
			if (preloader.complete && preloader.naturalWidth) {
				queueMicrotask(() =>
					recordDimensions(neighbor.src, preloader.naturalWidth, preloader.naturalHeight),
				);
			} else {
				preloader.onload = () => {
					recordDimensions(neighbor.src, preloader.naturalWidth, preloader.naturalHeight);
				};
			}
		}
	}, [images, index, recordDimensions]);

	useEffect(() => {
		closeRef.current?.focus({ preventScroll: true });
		const target = getRectFor(image);

		if (!originRect || reduceMotion) {
			x.set(0);
			y.set(0);
			scale.set(1);
			alpha.set(0);
			fade.set(0);
			animate(alpha, 1, { duration: 0.2 });
			animate(fade, 1, { duration: 0.2 }).then(() => setSettled(true));
			return;
		}

		const startX = originRect.left + originRect.width / 2 - (target.left + target.width / 2);
		const startY = originRect.top + originRect.height / 2 - (target.top + target.height / 2);
		const startScale = Math.max(0.12, originRect.width / target.width);

		x.set(startX);
		y.set(startY);
		scale.set(startScale);
		alpha.set(0);
		fade.set(0);

		animate(x, 0, OPEN);
		animate(y, 0, OPEN);
		animate(scale, 1, OPEN);
		animate(alpha, 1, { duration: 0.22, ease: EASE });
		animate(fade, 1, { duration: 0.3, ease: EASE }).then(() => setSettled(true));
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	const handleClose = useCallback(
		(velocity) => {
			if (closing) return;
			setClosing(true);
			slideAnimRef.current?.stop();

			if (!originRect || reduceMotion) {
				animate(alpha, 0, { duration: 0.16 });
				animate(fade, 0, { duration: 0.16 }).then(onClose);
				return;
			}

			const endX = originRect.left + originRect.width / 2 - (rect.left + rect.width / 2);
			const endY = originRect.top + originRect.height / 2 - (rect.top + rect.height / 2);
			const endScale = Math.max(0.1, originRect.width / rect.width);

			const vx = (velocity?.x ?? 0) * 1000;
			const vy = (velocity?.y ?? 0) * 1000;

			animate(x, endX, { ...CLOSE, velocity: vx });
			animate(y, endY, { ...CLOSE, velocity: vy });
			animate(scale, endScale, CLOSE);
			animate(alpha, 0, { duration: 0.24, ease: EASE });
			animate(fade, 0, { duration: 0.28, ease: EASE });
			window.setTimeout(onClose, 320);
		},
		[alpha, closing, fade, onClose, originRect, rect, reduceMotion, scale, x, y],
	);

	const step = useCallback(
		(direction, velocityX = 0) => {
			const next = index + direction;
			if (next < 0 || next >= images.length || closing) return;

			slideAnimRef.current?.stop();
			setSettled(true);
			y.set(0);
			scale.set(1);
			fade.set(1);
			alpha.set(1);

			if (reduceMotion) {
				setIndex(next);
				x.set(0);
				return;
			}

			const currentX = x.get();
			setIndex(next);
			x.set(currentX + direction * stepStride);

			slideAnimRef.current = animate(x, 0, {
				...SLIDE_SPRING,
				velocity: velocityX * 1000,
			});
		},
		[alpha, closing, fade, images.length, index, reduceMotion, scale, stepStride, x, y],
	);

	useEffect(() => {
		const root = document.documentElement;
		const previous = root.style.overflow;
		root.style.overflow = "hidden";
		const onResize = () =>
			setViewport({ width: window.innerWidth, height: window.innerHeight });
		window.addEventListener("resize", onResize);
		return () => {
			root.style.overflow = previous;
			window.removeEventListener("resize", onResize);
		};
	}, []);

	const handlePointerDown = (event) => {
		if (!settled || closing || event.button !== 0) return;
		slideAnimRef.current?.stop();
		event.currentTarget.setPointerCapture(event.pointerId);
		drag.current = {
			id: event.pointerId,
			startX: event.clientX,
			startY: event.clientY,
			baseX: x.get(),
			axis: null,
			samples: [{ x: event.clientX, y: event.clientY, t: event.timeStamp }],
		};
	};

	const handlePointerMove = (event) => {
		const d = drag.current;
		if (!d || d.id !== event.pointerId) return;
		const dx = event.clientX - d.startX;
		const dy = event.clientY - d.startY;
		if (!d.axis) {
			if (Math.hypot(dx, dy) < AXIS_LOCK) return;
			d.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
		}
		d.samples.push({ x: event.clientX, y: event.clientY, t: event.timeStamp });
		if (d.samples.length > 5) d.samples.shift();

		if (d.axis === "y") {
			const pull = Math.min(Math.abs(dy) / window.innerHeight, 1);
			x.set(d.baseX + dx);
			y.set(dy);
			scale.set(1 - pull * 0.45);
			fade.set(1 - Math.min(Math.abs(dy) / 360, 1) * 0.85);
		} else {
			const totalX = d.baseX + dx;
			const blocked = (totalX > 0 && !hasPrev) || (totalX < 0 && !hasNext);
			x.set(blocked ? totalX * 0.22 : totalX);
		}
	};

	const handlePointerUp = (event) => {
		const d = drag.current;
		if (!d || d.id !== event.pointerId) return;
		drag.current = null;
		const first = d.samples[0];
		const last = d.samples.at(-1) ?? first;
		const dt = Math.max(1, last.t - first.t);
		const velocity = { x: (last.x - first.x) / dt, y: (last.y - first.y) / dt };

		if (d.axis === "y") {
			const dy = event.clientY - d.startY;
			if (Math.abs(dy) > DISMISS_DISTANCE || Math.abs(velocity.y) > DISMISS_SPEED) {
				handleClose(velocity);
				return;
			}
			slideAnimRef.current = animate(x, 0, SETTLE);
			animate(y, 0, SETTLE);
			animate(scale, 1, SETTLE);
			animate(fade, 1, { duration: 0.2, ease: EASE });
		} else if (d.axis === "x") {
			const dx = event.clientX - d.startX;
			const totalX = x.get();
			const far =
				Math.abs(totalX) > viewport.width * 0.15 ||
				Math.abs(dx) > viewport.width * 0.15 ||
				Math.abs(velocity.x) > SWIPE_SPEED;
			if (far && (totalX < 0 || dx < 0) && hasNext) {
				step(1, velocity.x);
			} else if (far && (totalX > 0 || dx > 0) && hasPrev) {
				step(-1, velocity.x);
			} else {
				slideAnimRef.current = animate(x, 0, SETTLE);
			}
		} else if (Math.abs(x.get()) > 0.5) {
			slideAnimRef.current = animate(x, 0, SETTLE);
		}
	};

	const handleKeyDown = (event) => {
		if (event.key === "Escape") {
			event.preventDefault();
			handleClose();
		} else if (event.key === "ArrowRight" && hasNext) {
			step(1);
		} else if (event.key === "ArrowLeft" && hasPrev) {
			step(-1);
		} else if (event.key === "Tab") {
			const focusable = Array.from(
				dialogRef.current?.querySelectorAll("button:not(:disabled)") ?? [],
			);
			const first = focusable[0];
			const last = focusable.at(-1);
			if (event.shiftKey && document.activeElement === first) {
				event.preventDefault();
				last?.focus();
			} else if (!event.shiftKey && document.activeElement === last) {
				event.preventDefault();
				first?.focus();
			}
		}
	};

	if (!image) return null;

	const visibleOffsets = settled && !closing ? [-2, -1, 0, 1, 2] : [0];

	return createPortal(
		<div
			aria-label={image.caption ?? image.alt}
			aria-modal="true"
			className="fixed inset-0 z-[100] overflow-hidden"
			onKeyDown={handleKeyDown}
			ref={dialogRef}
			role="dialog"
		>
			<motion.div
				aria-hidden="true"
				className="absolute inset-0 bg-zinc-950"
				onClick={() => handleClose()}
				style={{ opacity: backdrop }}
			/>

			<motion.div
				className="absolute inset-0 cursor-grab touch-none select-none active:cursor-grabbing"
				onLostPointerCapture={handlePointerUp}
				onPointerCancel={handlePointerUp}
				onPointerDown={handlePointerDown}
				onPointerMove={handlePointerMove}
				onPointerUp={handlePointerUp}
				style={{
					x,
					y,
					scale,
					opacity: alpha,
					willChange: "transform",
				}}
			>
				{visibleOffsets.map((offset) => {
					const slideIndex = index + offset;
					const slideImage = images[slideIndex];
					if (!slideImage) return null;
					const slideRect = getRectFor(slideImage);
					const isCurrent = offset === 0;

					return (
						<div
							aria-hidden={!isCurrent}
							className="pointer-events-none absolute overflow-hidden"
							key={`${slideIndex}-${slideImage.src}`}
							style={{
								left: slideRect.left + offset * stepStride,
								top: slideRect.top,
								width: slideRect.width,
								height: slideRect.height,
								borderRadius: OPEN_RADIUS,
							}}
						>
							<img
								alt={isCurrent ? slideImage.alt : ""}
								className="h-full w-full object-contain"
								draggable={false}
								onLoad={(e) => {
									const { naturalWidth, naturalHeight } = e.currentTarget;
									recordDimensions(slideImage.src, naturalWidth, naturalHeight);
								}}
								src={slideImage.src}
							/>
						</div>
					);
				})}
			</motion.div>

			<motion.div className="pointer-events-none absolute inset-0" style={{ opacity: fade }}>
				<div className="pointer-events-auto absolute top-3 right-3 flex items-center gap-3 sm:top-4 sm:right-4">
					<span className="text-sm text-white/60 tabular-nums">
						{index + 1} / {images.length}
					</span>
					<IconButton buttonRef={closeRef} label="Bezárás" onClick={() => handleClose()}>
						<svg aria-hidden="true" className="size-4" fill="none" viewBox="0 0 16 16">
							<path
								d="m4 4 8 8M12 4l-8 8"
								stroke="currentColor"
								strokeLinecap="round"
								strokeWidth="1.6"
							/>
						</svg>
					</IconButton>
				</div>

				<IconButton
					className="pointer-events-auto absolute top-1/2 left-4 hidden -translate-y-1/2 sm:flex"
					disabled={!hasPrev}
					label="Előző kép"
					onClick={() => hasPrev && step(-1)}
				>
					<Chevron flip />
				</IconButton>

				<IconButton
					className="pointer-events-auto absolute top-1/2 right-4 hidden -translate-y-1/2 sm:flex"
					disabled={!hasNext}
					label="Következő kép"
					onClick={() => hasNext && step(1)}
				>
					<Chevron />
				</IconButton>

				<AnimatePresence mode="wait">
					{image.caption ? (
						<motion.p
							animate={{ opacity: 1, y: 0 }}
							className="absolute inset-x-4 text-center text-sm text-white/85"
							exit={{ opacity: 0, y: -4 }}
							initial={{ opacity: 0, y: 6 }}
							key={`${index}-${image.caption}`}
							style={{ top: rect.top + rect.height + 18 }}
							transition={{ duration: 0.22, ease: EASE }}
						>
							{image.caption}
						</motion.p>
					) : null}
				</AnimatePresence>
			</motion.div>
		</div>,
		document.body,
	);
}
