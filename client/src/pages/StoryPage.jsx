import SeoHead from "../components/common/SeoHead.jsx";
import { Link } from "react-router-dom";
import {
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
	useSyncExternalStore,
} from "react";
import {
	AnimatePresence,
	motion,
	useMotionValue,
	useSpring,
} from "motion/react";
import { IconArrowUpRight } from "@tabler/icons-react";
import Button from "../components/ui/Button/Button.jsx";
import StoryAlbumLightbox from "../components/StoryAlbumLightbox.jsx";
import { api, getImageUrl } from "../services/api.js";


function useIsMobile(query = "(max-width: 680px)") {
	const subscribe = useCallback(
		(callback) => {
			const mql = window.matchMedia(query);
			mql.addEventListener("change", callback);
			return () => mql.removeEventListener("change", callback);
		},
		[query],
	);
	const getSnapshot = useCallback(
		() => (typeof window !== "undefined" ? window.matchMedia(query).matches : false),
		[query],
	);

	return useSyncExternalStore(subscribe, getSnapshot, () => false);
}


const mobileYearEntries = new Set();
let sharedRafId = 0;
let sharedRunning = false;
let sharedLastWidth = 0;
let sharedStableHeight = 0;
let sharedListenersBound = false;

function measureMobileEntry(entry) {
	const { column, label } = entry;
	if (!column || !label) return;
	const rect = column.getBoundingClientRect();
	entry.colTop = rect.top + window.scrollY;
	entry.colHeight = column.offsetHeight;
	entry.labelHeight = label.offsetHeight;
}

function computeMobileEntryTargets(entry) {
	const { colTop, colHeight, labelHeight } = entry;
	const maxOffset = Math.max(0, colHeight - labelHeight);
	const pageCenterY = window.scrollY + sharedStableHeight / 2;

	const desiredOffset = pageCenterY - labelHeight / 2 - colTop;
	entry.targetY = Math.max(0, Math.min(maxOffset, desiredOffset));

	const labelPageCenter = colTop + entry.targetY + labelHeight / 2;
	const distanceFromCenter = Math.abs(pageCenterY - labelPageCenter);
	const fadeZone = sharedStableHeight * 0.35;
	const progress = Math.min(1, distanceFromCenter / fadeZone);
	entry.targetOpacity = 1 - progress * 0.68;
}

function runSharedMobileTick() {
	let needsAnotherFrame = false;

	for (const entry of mobileYearEntries) {
		if (!entry.visible || !entry.label) continue;

		entry.currentY += (entry.targetY - entry.currentY) * 0.24;
		entry.currentOpacity += (entry.targetOpacity - entry.currentOpacity) * 0.16;

		if (
			Math.abs(entry.targetY - entry.currentY) > 0.1 ||
			Math.abs(entry.targetOpacity - entry.currentOpacity) > 0.005
		) {
			needsAnotherFrame = true;
		} else {
			entry.currentY = entry.targetY;
			entry.currentOpacity = entry.targetOpacity;
		}

		entry.label.style.transform = `translate3d(0, ${entry.currentY.toFixed(2)}px, 0)`;
		entry.label.style.opacity = entry.currentOpacity.toFixed(3);
	}

	if (needsAnotherFrame) {
		sharedRafId = requestAnimationFrame(runSharedMobileTick);
	} else {
		sharedRunning = false;
	}
}

function scheduleSharedMobileUpdate() {
	let hasVisible = false;
	for (const entry of mobileYearEntries) {
		if (!entry.visible) continue;
		hasVisible = true;
		computeMobileEntryTargets(entry);
	}
	if (hasVisible && !sharedRunning) {
		sharedRunning = true;
		sharedRafId = requestAnimationFrame(runSharedMobileTick);
	}
}

function handleSharedMobileResize() {
	const currentWidth = window.innerWidth;
	if (currentWidth !== sharedLastWidth) {
		sharedLastWidth = currentWidth;
		sharedStableHeight =
			document.documentElement.clientHeight || window.innerHeight;
	}
	for (const entry of mobileYearEntries) {
		measureMobileEntry(entry);
	}
	scheduleSharedMobileUpdate();
}

function bindSharedMobileListeners() {
	if (sharedListenersBound || typeof window === "undefined") return;
	sharedListenersBound = true;
	sharedLastWidth = window.innerWidth;
	sharedStableHeight =
		document.documentElement.clientHeight || window.innerHeight;
	window.addEventListener("scroll", scheduleSharedMobileUpdate, { passive: true });
	window.addEventListener("resize", handleSharedMobileResize, { passive: true });
}

function unbindSharedMobileListenersIfEmpty() {
	if (!sharedListenersBound || mobileYearEntries.size > 0) return;
	sharedListenersBound = false;
	cancelAnimationFrame(sharedRafId);
	sharedRunning = false;
	window.removeEventListener("scroll", scheduleSharedMobileUpdate);
	window.removeEventListener("resize", handleSharedMobileResize);
}

async function fetchStory(signal) {
	const result = await api.getStory({ signal });
	if (!Array.isArray(result)) {
		throw new Error("A történet adatainak formátuma érvénytelen.");
	}
	return result;
}


function StoryPage() {
	const [years, setYears] = useState([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [activeAlbum, setActiveAlbum] = useState(null);
	const isMobile = useIsMobile("(max-width: 680px)");

	const retryStory = useCallback(() => {
		setLoading(true);
		setError("");
		fetchStory()
			.then(setYears)
			.catch((loadError) => {
				setError(loadError.message || "A történet betöltése nem sikerült.");
			})
			.finally(() => setLoading(false));
	}, []);

	useEffect(() => {
		const controller = new AbortController();
		let active = true;
		fetchStory(controller.signal)
			.then((result) => {
				if (active) setYears(result);
			})
			.catch((loadError) => {
				if (active) {
					setError(loadError.message || "A történet betöltése nem sikerült.");
				}
			})
			.finally(() => {
				if (active) setLoading(false);
			});
		return () => {
			active = false;
			controller.abort();
		};
	}, []);

	const openAlbum = useCallback((year, element, initialIndex = 0) => {
		const images = (year.albumImages || []).map((img) => ({
			src: getImageUrl(img.url),
			alt: img.alt || `${year.year} fotó`,
			caption: img.caption || undefined,
		}));
		if (images.length === 0) return;

		setActiveAlbum({
			images,
			initialIndex,
			originRect: element?.getBoundingClientRect() || null,
		});
	}, []);

	return (
		<>
			<SeoHead
				description="Ismerd meg Nagy Attila Csaba karcagi méhészetének történetét, a vándorméhészet mindennapjait és a kíméletes mézpergetés hagyományát."
				path="/tortenet"
				type="article"
				title="Történetünk — A karcagi méhészet története | Karcagi Méz"
			/>
			<section className="bg-system-grey-100 px-0 py-[72px] pb-[68px]">
				<div className="mx-auto w-[min(1160px,calc(100%_-_48px))] max-[680px]:w-[calc(100%_-_32px)]">
					<h1 className="my-[15px] font-serif text-[clamp(42px,6vw,65px)] font-semibold leading-[1.05] tracking-[-0.05em]">
						Egy kis természet
						<br />
						minden napra.
					</h1>
					<p className="my-4 max-w-[650px] text-body-b1-body leading-[1.8] text-system-grey-600">
						A Karcagi Méz mögött egy egyszerű gondolat áll: a természetes
						ízeknek legyen helyük a mindennapokban.
					</p>
				</div>
			</section>
			<section className="mx-auto w-[min(850px,calc(100%_-_48px))] pt-[65px] max-[680px]:w-[calc(100%_-_32px)] max-[680px]:pt-[35px]">
				{loading && (
					<p className="py-10 text-center text-system-grey-600">
						A történet betöltése…
					</p>
				)}
				{error && (
					<div
						className="my-6 rounded-xl border border-system-grey-200 bg-system-grey-100 p-5 text-center"
						role="alert"
					>
						<p className="mb-3 mt-0 text-system-grey-700">{error}</p>
						<Button onClick={retryStory} variant="secondary">
							Újrapróbálom
						</Button>
					</div>
				)}
				{!loading && !error && years.length === 0 && (
					<p className="py-10 text-center text-system-grey-600">
						A történet hamarosan bővül.
					</p>
				)}
				{!loading &&
					years.map((year) => (
						<StoryYearRow
							isMobile={isMobile}
							key={year.id}
							onOpenAlbum={openAlbum}
							year={year}
						/>
					))}
				<div className="mt-[45px] rounded-[15px] bg-system-grey-100 p-7 text-center">
					<h2 className="mb-[15px] mt-0 font-serif text-[25px] font-semibold">
						Fedezd fel mézeinket
					</h2>
					<Button as={Link} to="/termekek">
						Megnézem a termékeket <span aria-hidden="true">→</span>
					</Button>
				</div>
			</section>

			{activeAlbum && (
				<StoryAlbumLightbox
					images={activeAlbum.images}
					initialIndex={activeAlbum.initialIndex}
					onClose={() => setActiveAlbum(null)}
					originRect={activeAlbum.originRect}
				/>
			)}
		</>
	);
}

function StoryYearRow({ year, onOpenAlbum, isMobile }) {
	const columnRef = useRef(null);
	const yearRef = useRef(null);
	const albumImages = year.albumImages || [];

	useEffect(() => {
		const label = yearRef.current;
		const column = columnRef.current;

		if (!isMobile || !label || !column) {
			if (label) {
				label.style.transform = "";
				label.style.opacity = "";
			}
			return undefined;
		}

		bindSharedMobileListeners();

		const entry = {
			column,
			label,
			colTop: 0,
			colHeight: 0,
			labelHeight: 0,
			currentY: 0,
			targetY: 0,
			currentOpacity: 1,
			targetOpacity: 1,
			visible: true,
		};

		measureMobileEntry(entry);
		computeMobileEntryTargets(entry);
		entry.currentY = entry.targetY;
		entry.currentOpacity = entry.targetOpacity;
		label.style.transform = `translate3d(0, ${entry.currentY}px, 0)`;
		label.style.opacity = String(entry.currentOpacity);

		mobileYearEntries.add(entry);

		const io = new IntersectionObserver(
			([ioEntry]) => {
				if (!ioEntry) return;
				entry.visible = ioEntry.isIntersecting;
				if (entry.visible) {
					measureMobileEntry(entry);
					scheduleSharedMobileUpdate();
				}
			},
			{ rootMargin: "150px 0px" },
		);
		io.observe(column);

		const ro = new ResizeObserver(() => {
			measureMobileEntry(entry);
			scheduleSharedMobileUpdate();
		});
		ro.observe(column);

		return () => {
			io.disconnect();
			ro.disconnect();
			mobileYearEntries.delete(entry);
			label.style.transform = "";
			label.style.opacity = "";
			unbindSharedMobileListenersIfEmpty();
		};
	}, [isMobile, year.blocks, albumImages.length]);

	return (
		<article className="grid grid-cols-[90px_1fr] gap-6 border-b border-system-grey-200 py-[34px] max-[680px]:grid-cols-[72px_1fr] max-[680px]:gap-[14px] max-[680px]:py-[24px]">
			<div className="relative" ref={columnRef}>
				<span
					aria-hidden="true"
					className="inline-block font-serif text-headline-h3-headline leading-none text-primary-700 max-[680px]:text-[26px] max-[680px]:will-change-transform"
					ref={yearRef}
				>
					{year.year}
				</span>
			</div>
			<div className="min-w-0 space-y-6">
				{year.blocks.map((block) => (
					<section key={block.id}>
						{block.title && (
							<h2 className="mb-[9px] mt-0 font-serif text-[26px] font-semibold max-[680px]:text-[22px]">
								{block.title}
							</h2>
						)}
						<StoryDocument block={block} />
					</section>
				))}

				{albumImages.length > 0 && (
					<StoryAlbumCollage
						images={albumImages}
						isMobile={isMobile}
						onSelect={(index, el) => onOpenAlbum(year, el, index)}
						yearLabel={year.year}
					/>
				)}
			</div>
		</article>
	);
}

function StoryAlbumCollage({ images, yearLabel, onSelect, isMobile }) {
	const maxVisible = isMobile ? 2 : 4;
	const visible = images.slice(0, maxVisible);
	const remaining = images.length - visible.length;

	const gridLayout =
		visible.length === 1
			? "grid-cols-1"
			: visible.length === 2
				? "grid-cols-2"
				: visible.length === 3
					? "grid-cols-3"
					: "grid-cols-4";

	return (
		<section aria-label={`${yearLabel}. évi fotóalbum`} className="pt-1">
			<div className={`grid gap-2 ${gridLayout}`}>
				{visible.map((image, idx) => {
					const aspectClass =
						visible.length === 1
							? "aspect-[16/9] max-h-[300px]"
							: "aspect-[4/3]";

					return (
						<button
							aria-label={`${image.alt || `${yearLabel} fotó`} megnyitása (${idx + 1}/${images.length})`}
							className={`group relative isolate overflow-hidden rounded-xl bg-system-grey-100 text-left focus-visible:outline-2 focus-visible:outline-primary-700 ${aspectClass}`}
							key={image.id}
							onClick={(e) => onSelect(idx, e.currentTarget)}
							type="button"
						>
							<div className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl">
								<CollageThumb
									alt={image.alt || `${yearLabel} fotó`}
									src={getImageUrl(image.url)}
								/>
							</div>

							<span className="pointer-events-none absolute inset-0 z-10 bg-black/0 transition-colors duration-200 group-hover:bg-black/15" />

							<span
								aria-hidden="true"
								className="pointer-events-none absolute inset-0 z-30 rounded-xl ring-1 ring-inset ring-white/10"
							/>

							{idx === visible.length - 1 && remaining > 0 ? (
								<span className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/55 px-2 text-center text-white backdrop-blur-[2px] transition-colors group-hover:bg-black/65">
									<span className="whitespace-nowrap font-serif text-xl font-semibold tabular-nums">
										+{remaining}
									</span>
									<span className="whitespace-nowrap text-[11px] text-white/80">
										további kép
									</span>
								</span>
							) : (
								<span
									aria-hidden="true"
									className="pointer-events-none absolute right-2 bottom-2 z-20 flex size-6 items-center justify-center rounded-full bg-black/45 text-white opacity-0 backdrop-blur-xs transition-opacity duration-150 group-hover:opacity-100"
								>
									<IconArrowUpRight size={13} />
								</span>
							)}
						</button>
					);
				})}
			</div>

			<div className="mt-2.5 flex items-center justify-between gap-1 text-xs text-system-grey-500 max-[680px]:flex-col max-[680px]:items-start">
				<span className="whitespace-nowrap">Pillanatképek · {yearLabel}</span>
				<button
					className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap font-medium text-system-grey-700 transition-colors hover:text-primary-700"
					onClick={(e) => onSelect(0, e.currentTarget)}
					type="button"
				>
					<span className="whitespace-nowrap">
						Összes megtekintése ({images.length})
					</span>
					<IconArrowUpRight aria-hidden="true" className="shrink-0" size={13} />
				</button>
			</div>
		</section>
	);
}

function CollageThumb({ src, alt }) {
	const [loaded, setLoaded] = useState(false);

	return (
		<img
			alt={alt}
			className={`size-full object-cover will-change-transform transition-all duration-300 group-hover:scale-[1.03] ${
				loaded ? "scale-100 opacity-100 blur-0" : "scale-105 opacity-0 blur-xs"
			}`}
			decoding="async"
			loading="lazy"
			onLoad={() => setLoaded(true)}
			src={src}
		/>
	);
}

function StoryDocument({ block }) {
	const document = useMemo(() => {
		try {
			const parsed = JSON.parse(block.content);
			if (!parsed || !Array.isArray(parsed.content)) {
				throw new TypeError("Story content must contain a paragraph list.");
			}
			return parsed;
		} catch (error) {
			console.error(`Unable to parse story block ${block.id}.`, error);
			return null;
		}
	}, [block.content, block.id]);

	if (!document) {
		return (
			<p className="text-sm text-system-red-900" role="alert">
				Ez a történetrész hibás formátum miatt nem jeleníthető meg.
			</p>
		);
	}

	return (
		<div className="space-y-2.5">
			{document.content?.map((paragraph, paragraphIndex) => (
				<p
					className="m-0 text-body-b3-body leading-[1.8] text-system-grey-600"
					key={`${block.id}-${paragraphIndex}`}
				>
					{paragraph.content?.map((node, nodeIndex) => {
						const imageMark = node.marks?.find(
							(mark) => mark.type === "storyImage",
						);
						const image =
							imageMark &&
							block.images?.find(
								(item) => item.id === imageMark.attrs?.imageId,
							);
						return image ? (
							<StoryImageReference
								image={image}
								key={`${block.id}-${paragraphIndex}-${nodeIndex}`}
							>
								{node.text}
							</StoryImageReference>
						) : (
							node.text
						);
					})}
				</p>
			))}
		</div>
	);
}

const PREVIEW_WIDTH = 224;
const PREVIEW_OFFSET_Y = 24;

function StoryImagePreview({ image, imageUrl, previewState }) {
	const { initialLeft, initialTop, isTouch, isBelow, moveRef } = previewState;

	const motionTop = useMotionValue(initialTop);
	const motionLeft = useMotionValue(initialLeft);
	const motionRotate = useMotionValue(0);
	const springTop = useSpring(motionTop, { stiffness: 300, damping: 30 });
	const springLeft = useSpring(motionLeft, { stiffness: 300, damping: 30 });
	const springRotate = useSpring(motionRotate, { stiffness: 300, damping: 20 });

	useEffect(() => {
		if (isTouch) return undefined;
		let prevX = null;

		moveRef.current = (x, y) => {
			const margin = 12;
			const clampedLeft = Math.min(
				Math.max(margin, x - PREVIEW_WIDTH / 2),
				Math.max(margin, window.innerWidth - PREVIEW_WIDTH - margin),
			);
			const targetY = y - PREVIEW_OFFSET_Y;
			motionLeft.set(clampedLeft);
			motionTop.set(targetY);
			if (prevX !== null) {
				motionRotate.set(
					Math.max(-15, Math.min(15, (x - prevX) * 1.2)),
				);
			}
			prevX = x;
		};

		return () => {
			moveRef.current = null;
		};
	}, [isTouch, motionLeft, motionRotate, motionTop, moveRef]);

	return (
		<motion.span
			className="pointer-events-none fixed left-0 top-0 z-50 block will-change-transform"
			style={{
				x: isTouch ? motionLeft : springLeft,
				y: isTouch ? motionTop : springTop,
				rotate: isTouch ? 0 : springRotate,
				width: PREVIEW_WIDTH,
			}}
		>
			<span className={`block ${isBelow ? "" : "-translate-y-full"}`}>
				<motion.span
					animate={{ opacity: 1, scale: 1, y: 0 }}
					className="block rounded-2xl border border-system-grey-200 bg-white p-2 text-left shadow-lg"
					exit={{ opacity: 0, scale: 0.85, y: isBelow ? 8 : -8 }}
					initial={{ opacity: 0, scale: 0.85, y: isBelow ? 8 : -8 }}
					transition={{ duration: 0.16, ease: "easeOut" }}
				>
					<img
						alt={image.alt}
						className="aspect-[3/2] w-full rounded-md object-cover"
						draggable={false}
						src={imageUrl}
					/>
					{image.caption && (
						<span className="mt-2 block text-xs leading-5 text-system-grey-700">
							{image.caption}
						</span>
					)}
				</motion.span>
			</span>
		</motion.span>
	);
}

function StoryImageReference({ image, children }) {
	const [previewState, setPreviewState] = useState(null);
	const pointerType = useRef("mouse");
	const buttonRef = useRef(null);
	const moveRef = useRef(null);
	const imageUrl = getImageUrl(image.url);

	const hide = useCallback(() => {
		setPreviewState(null);
	}, []);

	function showDesktop(x, y) {
		const margin = 12;
		const clampedLeft = Math.min(
			Math.max(margin, x - PREVIEW_WIDTH / 2),
			Math.max(margin, window.innerWidth - PREVIEW_WIDTH - margin),
		);
		setPreviewState({
			initialLeft: clampedLeft,
			initialTop: y - PREVIEW_OFFSET_Y,
			isTouch: false,
			isBelow: false,
			moveRef,
		});
	}

	function handleMove(event) {
		if (event.pointerType !== "mouse") return;
		moveRef.current?.(event.clientX, event.clientY);
	}

	function toggleTouchOrKeyboard() {
		if (previewState) {
			hide();
			return;
		}
		const rect = buttonRef.current?.getBoundingClientRect();
		if (!rect) return;

		const margin = 12;
		const gap = 10;
		const centerX = rect.left + rect.width / 2;
		const clampedLeft = Math.min(
			Math.max(margin, centerX - PREVIEW_WIDTH / 2),
			Math.max(margin, window.innerWidth - PREVIEW_WIDTH - margin),
		);
		const placeBelow = rect.top < 230;
		const targetY = placeBelow ? rect.bottom + gap : rect.top - gap;

		setPreviewState({
			initialLeft: clampedLeft,
			initialTop: targetY,
			isTouch: true,
			isBelow: placeBelow,
			moveRef,
		});
	}

	useEffect(() => {
		if (!previewState?.isTouch) return undefined;

		const handleOutside = (event) => {
			if (buttonRef.current?.contains(event.target)) return;
			hide();
		};

		window.addEventListener("pointerdown", handleOutside, true);
		window.addEventListener("scroll", hide, true);
		window.addEventListener("resize", hide);

		return () => {
			window.removeEventListener("pointerdown", handleOutside, true);
			window.removeEventListener("scroll", hide, true);
			window.removeEventListener("resize", hide);
		};
	}, [previewState, hide]);

	const open = previewState !== null;

	return (
		<>
			<button
				aria-expanded={open}
				aria-label={`${children}, kép: ${image.alt}`}
				className="relative cursor-pointer rounded-sm px-1 bg-primary-900 text-white font-semibold focus-visible:outline-2 focus-visible:outline-primary-700 after:content-[''] after:absolute after:left-1 after:right-1 after:bottom-0.5 after:h-0.5 after:bg-primary-400 after:rounded-full"
				onBlur={() => {
					if (!previewState?.isTouch) hide();
				}}
				onClick={(event) => {
					if (event.detail === 0 || pointerType.current !== "mouse") {
						toggleTouchOrKeyboard();
					}
				}}
				onPointerDown={(event) => {
					pointerType.current = event.pointerType || "touch";
				}}
				onPointerEnter={(event) => {
					pointerType.current = event.pointerType;
					if (event.pointerType === "mouse") showDesktop(event.clientX, event.clientY);
				}}
				onPointerLeave={(event) => {
					if (event.pointerType === "mouse") hide();
				}}
				onPointerMove={handleMove}
				ref={buttonRef}
				type="button"
			>
				{children}
			</button>
			<AnimatePresence>
				{open && imageUrl && (
					<StoryImagePreview
						image={image}
						imageUrl={imageUrl}
						previewState={previewState}
					/>
				)}
			</AnimatePresence>
		</>
	);
}

export default StoryPage;
