import SeoHead from "../components/common/SeoHead.jsx";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
	animate,
	motion,
	useMotionValue,
	useReducedMotion,
} from "motion/react";
import {
	IconPhone,
	IconArrowUpLeft,
	IconArrowUpRight,
	IconChevronLeft,
	IconChevronRight,
} from "@tabler/icons-react";
import OrderDeliveryInfo from "../components/common/OrderDeliveryInfo.jsx";
import Button from "../components/ui/Button/Button.jsx";
import ProductCard from "../features/products/components/ProductCard.jsx";
import { useFetchProducts } from "../features/products/hooks/useFetchProducts.js";
import { api, formatPrice, getImageUrl } from "../services/api.js";

const EASE = [0.23, 1, 0.32, 1];
const SETTLE = { type: "spring", duration: 0.35, bounce: 0.2 };
const SWIPE_SPEED = 0.42;
const AXIS_LOCK = 6;

const QUALITY_GUARANTEES = [
	{
		title: "Saját termelésű",
		description: "A mézeket Nagy Attila Csaba őstermelő készíti és értékesíti.",
		borderClass:
			"border-b border-system-grey-200/30 py-5 sm:border-r sm:pr-6 lg:border-b-0 lg:px-6 lg:pl-0",
	},
	{
		title: "Kíméletes pergetés",
		description: "A mézet kíméletes pergetéssel dolgozom fel.",
		borderClass:
			"border-b border-system-grey-200/30 py-5 sm:pl-6 lg:border-r lg:border-b-0 lg:px-6",
	},
	{
		title: "Nagykunsági tájak",
		description: "Karcag és környékének tiszta, vadvirágos mezőiről gyűjtve.",
		borderClass:
			"border-b border-system-grey-200/30 py-5 sm:border-b-0 sm:border-r sm:pr-6 lg:px-6",
	},
	{
		title: "Méhészi odafigyelés",
		description:
			"Nagy Attila Csaba őstermelő gondoskodik a méhészeti termékekről.",
		borderClass: "py-5 sm:pl-6 lg:px-6 lg:pr-0",
	},
];

function ProductDetailPage() {
	const { slug } = useParams();
	const [product, setProduct] = useState(null);
	const [loadedSlug, setLoadedSlug] = useState("");
	const [error, setError] = useState("");
	const [imgError, setImgError] = useState(false);
	const [selectedImage, setSelectedImage] = useState(0);

	const loading = loadedSlug !== slug;
	const { products: allProducts } = useFetchProducts();

	const stageRef = useRef(null);
	const dragRef = useRef(null);
	const reduceMotion = useReducedMotion();
	const x = useMotionValue(0);
	const alpha = useMotionValue(1);

	useEffect(() => {
		let isCurrent = true;

		api
			.getProduct(slug)
			.then((result) => {
				if (isCurrent) {
					setProduct(result);
					setError("");
					setImgError(false);
					setSelectedImage(0);
					x.set(0);
					alpha.set(1);
				}
			})
			.catch((requestError) => {
				if (isCurrent) {
					setError(requestError.message || "A termék betöltése nem sikerült.");
				}
			})
			.finally(() => {
				if (isCurrent) {
					setLoadedSlug(slug);
				}
			});

		return () => {
			isCurrent = false;
		};
	}, [slug, x, alpha]);

	const detailImages = useMemo(() => {
		if (!product) return [];
		const galleryImages = (product.images || []).filter(
			(image) => !image.isHero && !image.isShowcase,
		);
		if (galleryImages.length > 0) return galleryImages;

		const showcaseImageUrl = product.showcaseImage || null;
		const heroImageUrl = product.heroImage || null;
		const fallbackImages = [
			showcaseImageUrl
				? { id: "showcase", url: showcaseImageUrl, alt: product.name }
				: null,
			heroImageUrl && heroImageUrl !== showcaseImageUrl
				? { id: "hero", url: heroImageUrl, alt: product.name }
				: null,
		].filter(Boolean);

		if (fallbackImages.length > 0) return fallbackImages;
		return product.image
			? [{ id: product.id, url: product.image, alt: product.name }]
			: [];
	}, [product]);

	const totalImages = detailImages.length;
	const hasPrev = selectedImage > 0;
	const hasNext = selectedImage < totalImages - 1;
	const imageUrl = getImageUrl(
		detailImages[selectedImage]?.url || detailImages[0]?.url,
	);

	useEffect(() => {
		if (totalImages <= 1) return;
		const adjacentIndices = [selectedImage - 1, selectedImage + 1].filter(
			(idx) => idx >= 0 && idx < totalImages,
		);
		for (const idx of adjacentIndices) {
			const url = getImageUrl(detailImages[idx]?.url);
			if (url) {
				const preloader = new Image();
				preloader.src = url;
			}
		}
	}, [detailImages, selectedImage, totalImages]);

	const goToImage = useCallback(
		(nextIndex) => {
			if (
				nextIndex < 0 ||
				nextIndex >= totalImages ||
				nextIndex === selectedImage
			) {
				return;
			}
			const direction = nextIndex > selectedImage ? 1 : -1;
			setSelectedImage(nextIndex);
			setImgError(false);

			if (reduceMotion) {
				x.set(0);
				alpha.set(1);
				return;
			}

			x.set(direction * 56);
			alpha.set(0.35);
			animate(x, 0, { duration: 0.32, ease: EASE });
			animate(alpha, 1, { duration: 0.24, ease: EASE });
		},
		[alpha, reduceMotion, selectedImage, totalImages, x],
	);

	function handlePointerDown(event) {
		if (totalImages <= 1 || event.button !== 0) return;
		if (event.target.closest("button")) return;
		event.currentTarget.setPointerCapture(event.pointerId);
		dragRef.current = {
			id: event.pointerId,
			startX: event.clientX,
			startY: event.clientY,
			axis: null,
			samples: [{ x: event.clientX, t: event.timeStamp }],
		};
	}

	function handlePointerMove(event) {
		const d = dragRef.current;
		if (!d || d.id !== event.pointerId) return;
		const dx = event.clientX - d.startX;
		const dy = event.clientY - d.startY;

		if (!d.axis) {
			if (Math.hypot(dx, dy) < AXIS_LOCK) return;
			d.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
		}

		if (d.axis !== "x") return;

		d.samples.push({ x: event.clientX, t: event.timeStamp });
		if (d.samples.length > 5) d.samples.shift();

		const blocked = (dx > 0 && !hasPrev) || (dx < 0 && !hasNext);
		x.set(blocked ? dx * 0.22 : dx);
	}

	function handlePointerUp(event) {
		const d = dragRef.current;
		if (!d || d.id !== event.pointerId) return;
		dragRef.current = null;

		if (d.axis !== "x") {
			animate(x, 0, SETTLE);
			return;
		}

		const first = d.samples[0];
		const last = d.samples.at(-1) ?? first;
		const dt = Math.max(1, last.t - first.t);
		const velocityX = (last.x - first.x) / dt;
		const dx = event.clientX - d.startX;
		const stageWidth = stageRef.current?.offsetWidth || 420;
		const far =
			Math.abs(dx) > stageWidth * 0.18 || Math.abs(velocityX) > SWIPE_SPEED;

		if (far && dx < 0 && hasNext) {
			goToImage(selectedImage + 1);
		} else if (far && dx > 0 && hasPrev) {
			goToImage(selectedImage - 1);
		} else {
			animate(x, 0, SETTLE);
		}
	}

	function handleGalleryKeyDown(event) {
		if (totalImages <= 1) return;
		if (event.key === "ArrowRight" && hasNext) {
			event.preventDefault();
			goToImage(selectedImage + 1);
		} else if (event.key === "ArrowLeft" && hasPrev) {
			event.preventDefault();
			goToImage(selectedImage - 1);
		}
	}

	const relatedProducts = useMemo(
		() => allProducts.filter((p) => p.slug !== slug).slice(0, 3),
		[allProducts, slug],
	);

	return (
		<>
			<SeoHead
				description={
					product
						? (product.desc && product.desc.trim()) ||
						  `${product.name} közvetlenül Nagy Attila Csaba karcagi őstermelőtől. Elérhető 500 g (${product.price500g} Ft) és 1000 g (${product.price1kg} Ft) kiszerelésben.`
						: "Termelői fajtamézek közvetlenül a karcagi méhésztől."
				}
				image={imageUrl || undefined}
				noindex={!loading && !product}
				path={`/termek/${slug}`}
				title={
					product
						? `${product.name} — Termelői fajtaméz | Karcagi Méz`
						: "Termelői fajtaméz — Karcagi Méz"
				}
				type="product"
			/>
			<div className="relative min-h-svh overflow-x-hidden py-8 sm:py-12">
				<div className="mx-auto w-[min(1280px,calc(100%-48px))] max-[680px]:w-[calc(100%-32px)]">
					<div className="mb-8 flex items-center justify-between border-b border-system-grey-200/40 pb-5">
						<Link
							className="group inline-flex items-center gap-2 text-sm font-semibold text-system-grey-600 transition-colors hover:text-primary-300 no-underline"
							to="/termekek"
						>
							<span
								aria-hidden="true"
								className="text-lg transition-transform duration-300 group-hover:-translate-x-1"
							>
								<IconArrowUpLeft size={22} />
							</span>
							<span>Vissza az összes mézhez</span>
						</Link>

						<span className="hidden sm:inline-block text-xs tracking-widest text-primary-400 font-semibold">
							Karcagi Méhészet • 100% Termelői méz
						</span>
					</div>

					{loading && (
						<div className="flex min-h-[450px] items-center justify-center py-24">
							<div className="flex flex-col items-center gap-4 text-system-grey-600">
								<div className="h-10 w-10 animate-spin rounded-full border-2 border-primary-500 border-t-transparent" />
								<span className="text-base font-medium">
									Mézkülönlegesség betöltése…
								</span>
							</div>
						</div>
					)}

					{!loading && error && (
						<div className="my-12 rounded-3xl border border-system-red-200/80 bg-system-red-50/90 p-10 text-center text-system-red-900">
							<p className="text-lg font-semibold">{error}</p>
							<Link
								className="mt-5 inline-block text-sm font-bold text-primary-900 underline underline-offset-4"
								to="/termekek"
							>
								Vissza a mézek listájához
							</Link>
						</div>
					)}

					{!loading && !error && !product && (
						<div className="my-12 rounded-3xl border border-system-grey-200/50 bg-system-grey-100/50 p-12 text-center text-system-grey-600">
							<p className="font-serif text-3xl text-system-white-100">
								A keresett méz nem található.
							</p>
							<p className="mt-2 text-sm text-system-grey-500">
								Lehet, hogy a termék neve megváltozott, vagy átmenetileg nem
								elérhető.
							</p>
							<div className="mt-6">
								<Button as={Link} to="/termekek">
									Vissza a kínálathoz
								</Button>
							</div>
						</div>
					)}

					{!loading && !error && product && (
						<div className="space-y-16 lg:space-y-24">
							<div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-2 lg:gap-16">
								<div
									aria-label={`${product.name} termékképek (${selectedImage + 1} / ${Math.max(1, totalImages)})`}
									aria-roledescription="képgaléria"
									className={`group/gallery relative isolate flex min-h-[420px] sm:min-h-[500px] lg:min-h-[580px] w-full flex-col justify-between overflow-hidden rounded-[2.5rem] bg-[#1C1B17] select-none focus-visible:outline-2 focus-visible:outline-primary-400 ${
										totalImages > 1
											? "cursor-grab touch-pan-y active:cursor-grabbing"
											: ""
									}`}
									onKeyDown={handleGalleryKeyDown}
									onLostPointerCapture={handlePointerUp}
									onPointerCancel={handlePointerUp}
									onPointerDown={handlePointerDown}
									onPointerMove={handlePointerMove}
									onPointerUp={handlePointerUp}
									ref={stageRef}
									role="region"
									tabIndex={totalImages > 1 ? 0 : undefined}
								>
									<div className="pointer-events-none relative z-20 flex items-center justify-between gap-3 p-6">
										{totalImages > 1 && (
											<span className="rounded-full border border-white/10 bg-black/70 px-3 py-1 text-xs font-medium text-white/90">
												{selectedImage + 1} / {totalImages}
											</span>
										)}
									</div>

									<motion.div
										className="pointer-events-none absolute inset-0 overflow-hidden rounded-[2.5rem]"
										style={{
											x,
											opacity: alpha,
											willChange: "transform, opacity",
										}}
									>
										{imageUrl && !imgError ? (
											<img
												alt={detailImages[selectedImage]?.alt || product.name}
												className="size-full object-cover transition-transform duration-700 will-change-transform group-hover/gallery:scale-[1.03]"
												decoding="async"
												draggable={false}
												fetchPriority="high"
												onError={() => setImgError(true)}
												src={imageUrl}
											/>
										) : (
											<div className="flex size-full flex-col items-center justify-center bg-[#1C1B17] text-center">
												<span className="font-serif text-4xl text-primary-300">
													Karcagi Méz
												</span>
												<span className="mt-2 text-xs uppercase tracking-widest text-system-grey-500">
													{product.name}
												</span>
											</div>
										)}
									</motion.div>

									{totalImages > 1 && (
										<>
											<button
												aria-label="Előző kép"
												className="absolute top-1/2 left-4 z-20 flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-black/70 text-white transition-all duration-200 hover:border-primary-400/50 hover:bg-black/85 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-primary-400 disabled:pointer-events-none disabled:opacity-0 sm:opacity-0 sm:group-hover/gallery:opacity-100 [@media(hover:none)]:opacity-100"
												disabled={!hasPrev}
												onClick={(e) => {
													e.stopPropagation();
													goToImage(selectedImage - 1);
												}}
												type="button"
											>
												<IconChevronLeft
													aria-hidden="true"
													size={20}
													stroke={2}
												/>
											</button>

											<button
												aria-label="Következő kép"
												className="absolute top-1/2 right-4 z-20 flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-black/70 text-white transition-all duration-200 hover:border-primary-400/50 hover:bg-black/85 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-primary-400 disabled:pointer-events-none disabled:opacity-0 sm:opacity-0 sm:group-hover/gallery:opacity-100 [@media(hover:none)]:opacity-100"
												disabled={!hasNext}
												onClick={(e) => {
													e.stopPropagation();
													goToImage(selectedImage + 1);
												}}
												type="button"
											>
												<IconChevronRight
													aria-hidden="true"
													size={20}
													stroke={2}
												/>
											</button>
										</>
									)}

									<div
										aria-hidden="true"
										className="pointer-events-none absolute inset-0 z-30 rounded-[2.5rem] ring-1 ring-inset ring-white/10"
									/>

									{totalImages > 1 && (
										<div
											aria-label="Termékképek"
											className="relative z-20 m-5 flex max-w-full gap-2 self-center overflow-x-auto"
										>
											{detailImages.map((image, index) => {
												const isActive = selectedImage === index;
												return (
													<button
														aria-label={`${index + 1}. termékkép megnyitása`}
														aria-pressed={isActive}
														className={`relative size-14 shrink-0 cursor-pointer overflow-hidden rounded-lg transition-opacity ${
															isActive
																? "opacity-100"
																: "opacity-65 hover:opacity-95"
														}`}
														key={image.id}
														onClick={(e) => {
															e.stopPropagation();
															goToImage(index);
														}}
														type="button"
													>
														<img
															alt=""
															className="size-full object-cover"
															decoding="async"
															draggable={false}
															height={56}
															loading="lazy"
															src={getImageUrl(image.url)}
															width={56}
														/>
														{isActive && (
															<motion.span
																aria-hidden="true"
																className="pointer-events-none absolute inset-0 rounded-lg ring-2 ring-inset ring-primary-400"
																layoutId="active-detail-thumb"
																transition={{
																	type: "spring",
																	duration: 0.35,
																	bounce: 0.15,
																}}
															/>
														)}
													</button>
												);
											})}
										</div>
									)}
								</div>

								<div className="flex flex-col space-y-6 sm:space-y-8">
									<div className="space-y-2">
										<div className="flex items-center gap-3">
											<span className="text-xs sm:text-sm font-semibold uppercase tracking-[0.22em] text-primary-400">
												Fajtaméz • Karcag
											</span>
										</div>

										<h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-normal leading-[1.1] tracking-tight text-system-white-100">
											{product.name}
										</h1>
									</div>

									<p className="text-base sm:text-lg leading-relaxed text-system-grey-600">
										{product.desc && product.desc.trim()
											? product.desc
											: "Termelői fajtaméz a Nagykunság vidékéről, közvetlenül a méhésztől."}
									</p>

									<div className="border-y border-system-grey-200/50">
										<div className="flex items-center justify-between gap-6 border-b border-system-grey-200/40 py-5">
											<div className="min-w-0">
												<span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-system-grey-500">
													Kiszerelés
												</span>
												<strong className="mt-1 block text-base font-medium text-system-white-100 sm:text-lg">
													500 g
												</strong>
											</div>
											<span className="shrink-0 font-serif text-2xl font-normal text-primary-300 sm:text-3xl">
												{formatPrice(product.price500g)}
											</span>
										</div>

										<div className="flex items-center justify-between gap-6 py-5">
											<div className="min-w-0">
												<div className="flex flex-wrap items-center gap-x-3 gap-y-1">
													<span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-system-grey-500">
														Kiszerelés
													</span>
													<span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-primary-300">
														Gazdaságos
													</span>
												</div>
												<strong className="mt-1 block text-base font-medium text-system-white-100 sm:text-lg">
													1000 g (1 kg)
												</strong>
											</div>
											<span className="shrink-0 font-serif text-2xl font-normal text-primary-300 sm:text-3xl">
												{formatPrice(product.price1kg)}
											</span>
										</div>
									</div>

									<div className="rounded-3xl border border-primary-500/25 bg-[#1f1e1a]/95 p-6 sm:p-7 shadow-xl space-y-4">
										<h2 className="text-base sm:text-lg font-semibold text-system-white-100">
											Hogyan juthatsz hozzá mézeinkhez?
										</h2>
										<p className="mt-1 text-sm text-system-grey-600 leading-relaxed">
											Mézeink közvetlenül Nagy Attila Csaba őstermelőtől
											vásárolhatók meg telefonos rendeléssel, piaci átvétellel
											vagy budapesti kiszállítással:
										</p>

										<OrderDeliveryInfo variant="compact" />

										<div className="flex flex-wrap items-center gap-3.5 pt-1">
											<Button as="a" className="gap-2" href="tel:+36302528741">
												<IconPhone aria-hidden="true" size={18} stroke={2} />
												<span>+36 30 252 8741</span>
											</Button>
											<Button
												as={Link}
												className="gap-2"
												to="/kapcsolat"
												variant="secondary"
											>
												<span>Kapcsolatfelvétel</span>
												<span aria-hidden="true">→</span>
											</Button>
										</div>
									</div>
								</div>
							</div>

							<div className="grid grid-cols-1 border-y border-system-grey-200/40 py-2 sm:grid-cols-2 sm:py-4 lg:grid-cols-4">
								{QUALITY_GUARANTEES.map((item) => (
									<div className={item.borderClass} key={item.title}>
										<h3 className="text-sm font-semibold uppercase tracking-wider text-system-white-100 sm:text-base">
											{item.title}
										</h3>
										<p className="mt-2 text-sm leading-relaxed text-system-grey-600">
											{item.description}
										</p>
									</div>
								))}
							</div>

							{relatedProducts.length > 0 && (
								<div className="space-y-8 pt-8 border-t border-system-grey-200/40">
									<div className="flex items-center justify-between">
										<div>
											<span className="text-xs font-semibold uppercase tracking-widest text-primary-400">
												Kínálatunkból
											</span>
											<h2 className="mt-1 font-serif text-3xl sm:text-4xl text-system-white-100">
												Kóstold meg további mézeinket is
											</h2>
										</div>
										<Link
											className="hidden sm:inline-flex items-center gap-1.5 text-sm font-bold text-primary-400 hover:text-primary-300 no-underline transition-colors"
											to="/termekek"
										>
											Összes méz{" "}
											<span aria-hidden="true">
												<IconArrowUpRight size={22} />
											</span>
										</Link>
									</div>

									<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
										{relatedProducts.map((relProduct) => (
											<ProductCard key={relProduct.id} product={relProduct} />
										))}
									</div>

									<div className="text-center sm:hidden pt-4">
										<Button as={Link} to="/termekek" variant="secondary">
											Összes méz megtekintése →
										</Button>
									</div>
								</div>
							)}
						</div>
					)}
				</div>
			</div>
		</>
	);
}

export default ProductDetailPage;
