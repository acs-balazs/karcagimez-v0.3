import SeoHead from "../components/common/SeoHead.jsx";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Link } from "react-router-dom";
import Button from "../components/ui/Button/Button.jsx";
import HoneySearchBar from "../features/products/components/HoneySearchBar.jsx";
import ProductCard from "../features/products/components/ProductCard.jsx";
import { useFetchProducts } from "../features/products/hooks/useFetchProducts.js";
import { formatPrice, getImageUrl } from "../services/api.js";


function useScrollReveal(threshold = 0.25) {
	const ref = useRef(null);
	const [revealed, setRevealed] = useState(false);

	useEffect(() => {
		if (revealed) return undefined;
		const el = ref.current;
		if (!el) return undefined;

		const observer = new IntersectionObserver(
			([entry]) => {
				if (entry.isIntersecting) {
					setRevealed(true);
					observer.disconnect();
				}
			},
			{
				threshold,
				rootMargin: "0px 0px -5% 0px",
			},
		);

		observer.observe(el);
		return () => observer.disconnect();
	}, [threshold, revealed]);

	return [ref, revealed];
}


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


function ProductSection({ product, index }) {
	const [ref, revealed] = useScrollReveal(0.3);
	const [imgError, setImgError] = useState(false);
	const imageUrl = getImageUrl(product.showcaseImage || product.image);

	const imageOnLeft = index % 2 === 0;

	const imageBlock = (
		<div
			key="image"
			className="relative flex h-full w-full flex-col items-center justify-center max-[900px]:order-first"
		>
			<div className="relative flex w-full items-center justify-center">
                                <div
                                        aria-hidden="true"
                                        className="pointer-events-none absolute inset-0 z-0 m-auto h-[82%] w-[56%] max-w-[340px] rounded-full blur-3xl transition-opacity duration-700"
                                        style={{
                                                backgroundColor: product.themeColor || "#d4a843",
                                                opacity: revealed ? 0.34 : 0.16,
                                        }}
                                />

				{imageUrl && !imgError ? (
					<img
						alt={`${product.name} — Karcagi Méz üveges kiszerelés`}
						className="relative z-10 h-auto w-auto max-h-[32vh] sm:max-h-[40vh] md:max-h-[52vh] lg:max-h-[58vh] max-w-full object-contain transition-transform duration-700 hover:scale-[1.03]"
						decoding="async"
						loading={index === 0 ? "eager" : "lazy"}
						onError={() => setImgError(true)}
						src={imageUrl}
					/>
				) : (
					<div className="relative z-10 flex h-[240px] w-[200px] sm:h-[300px] sm:w-[240px] md:h-[360px] md:w-[280px] flex-col items-center justify-center rounded-3xl border border-primary-500/20 bg-gradient-to-b from-system-grey-100 to-system-grey-50 text-center shadow-2xl">
						<span className="font-serif text-3xl text-primary-300">
							Karcagi Méz
						</span>
						<span className="mt-2 text-xs uppercase tracking-widest text-system-grey-500">
							{product.name}
						</span>
					</div>
				)}
			</div>
		</div>
	);

	const textBlock = (
		<div
			key="text"
			className="relative z-10 flex w-full flex-col justify-center items-start text-left space-y-4 sm:space-y-5 lg:space-y-6"
		>
			<div className="space-y-1.5 sm:space-y-2">
				<span className="inline-block text-xs sm:text-sm font-semibold uppercase tracking-[0.22em] text-primary-400">
					Termelői fajtaméz
				</span>
				<h2 className="font-serif text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-normal leading-[1.12] tracking-tight text-system-white-100">
					{product.name}
				</h2>
			</div>

			<p className="max-w-[500px] text-sm sm:text-base lg:text-lg leading-relaxed text-system-grey-600">
				{product.desc && product.desc.trim()}
			</p>

			<div className="flex flex-wrap items-baseline gap-x-8 gap-y-2 pt-2 border-t border-system-grey-200/50 w-full sm:w-auto">
				<div className="flex items-baseline gap-1.5 font-serif text-2xl sm:text-3xl lg:text-4xl font-normal text-primary-300">
					<span>{formatPrice(product.price500g)}</span>
					<span className="font-sans text-xs sm:text-sm font-medium tracking-wider text-system-grey-500">
						/ 500g
					</span>
				</div>
				<div className="flex items-baseline gap-1.5 font-serif text-2xl sm:text-3xl lg:text-4xl font-normal text-primary-300">
					<span>{formatPrice(product.price1kg)}</span>
					<span className="font-sans text-xs sm:text-sm font-medium tracking-wider text-system-grey-500">
						/ kg
					</span>
				</div>
			</div>

			<div className="flex w-full gap-4 pt-1">
				<Button
					as={Link}
					className="group inline-flex w-full md:w-auto items-center gap-2"
					to={`/termek/${encodeURIComponent(product.slug)}`}
				>
					<span>Bővebben</span>
				</Button>
			</div>
		</div>
	);

	const content = imageOnLeft
		? [imageBlock, textBlock]
		: [textBlock, imageBlock];

	return (
		<section
			ref={ref}
			className="relative flex min-h-[100svh] w-full items-center justify-center"
			style={{
				opacity: revealed ? 1 : 0.35,
				transform: revealed
					? "translate3d(0, 0, 0) scale(1)"
					: "translate3d(0, 24px, 0) scale(0.985)",
				transition:
					"opacity 0.75s cubic-bezier(0.16, 1, 0.3, 1), transform 0.75s cubic-bezier(0.16, 1, 0.3, 1)",
			}}
		>
			<div className="relative z-10 mx-auto flex h-full w-[min(1280px,calc(100%-48px))] flex-col items-center justify-center gap-8 py-16 sm:py-20 md:grid md:grid-cols-2 md:gap-12 lg:gap-16 md:py-20 max-[680px]:w-[calc(100%-32px)]">
				{content}
			</div>
		</section>
	);
}


function ShopPage() {
	const [search, setSearch] = useState("");
	const [debouncedSearch, setDebouncedSearch] = useState("");
	const { products, loading, error } = useFetchProducts();
	const isMobile = useIsMobile("(max-width: 680px)");

	useEffect(() => {
		if (search === debouncedSearch) return;
		const timer = setTimeout(() => {
			setDebouncedSearch(search);
		}, 300);
		return () => clearTimeout(timer);
	}, [search, debouncedSearch]);

	const isFiltering = search !== debouncedSearch;
	const isSearching = search.trim().length > 0;

	const filteredProducts = useMemo(() => {
		const query = debouncedSearch.trim().toLocaleLowerCase("hu");
		if (!query) return products;

		return products.filter((product) =>
			`${product.name} ${product.desc || ""}`
				.toLocaleLowerCase("hu")
				.includes(query),
		);
	}, [products, debouncedSearch]);

	return (
		<>
			<SeoHead
				description="Válogass saját termelésű, termelői fajtamézeink közül 500 g-os és 1 kg-os kiszerelésben, közvetlenül Nagy Attila Csaba karcagi méhésztől."
				path="/termekek"
				title="Termelői mézeink — Karcagi Méz"
			/>
			<section className="flex w-full items-center justify-center px-4 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
				<div className="relative flex h-[calc(100svh-140px)] min-h-[520px] w-full max-w-[1320px] flex-col items-start justify-center overflow-hidden rounded-[2.5rem] bg-[#1c1915] px-6 py-10 text-left text-white shadow-2xl sm:px-12 md:px-16 lg:px-20">
					<div className="z-10 flex max-w-[680px] flex-col items-start justify-center gap-6 text-left">
						<div className="space-y-4 text-left">
							<h1 className="font-serif text-4xl font-normal leading-[1.15] tracking-tight sm:text-5xl lg:text-6xl text-white">
								Minőségi fajtamézekkel, <br />
								<em className="italic text-white/95">a vásárlók kedvéért!</em>
							</h1>
							<p className="max-w-[480px] text-base leading-relaxed text-system-grey-800 sm:text-lg text-left">
								Válaszd ki a kedvencedet a Karcagi Méz tiszta, <br />
								gondosan válogatott kínálatából.
							</p>
						</div>

						<div className="w-full max-w-[460px] text-left">
							<HoneySearchBar
								inputSize="md"
								isLoading={isFiltering || loading}
								onChange={(event) => setSearch(event.target.value)}
								onClear={() => {
									setSearch("");
									setDebouncedSearch("");
								}}
								placeholder="Keress a mézek között…"
								value={search}
							/>
						</div>
					</div>

					<img
						alt="Fedelezett lépes mézkeret a karcagi méhészetből"
						className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover object-center"
						decoding="sync"
						fetchPriority="high"
						src="/fedelezett-keret.webp"
					/>
					<div className="pointer-events-none absolute inset-0 z-[1] bg-black/60" />
				</div>
			</section>

			{loading && (
				<div className="flex min-h-[300px] items-center justify-center px-6 py-20 text-center text-system-grey-600">
					<div className="flex flex-col items-center gap-3">
						<div className="h-8 w-8 animate-spin rounded-full border-2 border-primary-500 border-t-transparent" />
						<span>Termékek betöltése…</span>
					</div>
				</div>
			)}

			{!loading && error && (
				<div className="mx-auto w-[min(1160px,calc(100%-48px))] py-12">
					<div className="rounded-2xl border border-system-red-200 bg-system-red-50 p-7 text-center text-system-red-900">
						{error}
					</div>
				</div>
			)}

			{!loading && !error && isSearching && (
				<>
					<section className="mx-auto w-[min(1280px,calc(100%-48px))] pt-12 pb-6 max-[680px]:w-[calc(100%-32px)]">
						<div className="flex items-center justify-between border-b border-system-grey-200/50 pb-4">
							<h2 className="text-xl sm:text-2xl font-semibold text-system-white-100">
								Keresési találatok:{" "}
								<span className="font-serif text-primary-300">"{search}"</span>
							</h2>
							<span className="text-sm text-system-grey-600">
								{filteredProducts.length} termék
							</span>
						</div>

						{filteredProducts.length === 0 && (
							<div className="mt-[30px] p-10 flex flex-col justify-center">
								<p className="text-lg">Nincs a keresésnek megfelelő méz.</p>
								<Button
									className="mt-4 text-sm w-max"
									onClick={() => setSearch("")}
									variant="secondary"
								>
									Összes méz megtekintése
								</Button>
							</div>
						)}
					</section>

					{filteredProducts.length > 0 &&
						(isMobile ? (
							<div>
								{filteredProducts.map((product, index) => (
									<ProductSection
										key={product.id}
										index={index}
										product={product}
									/>
								))}
							</div>
						) : (
							<section className="mx-auto w-[min(1280px,calc(100%-48px))] pb-12">
								<div className="grid grid-cols-3 gap-6 max-[1024px]:grid-cols-2">
									{filteredProducts.map((product) => (
										<ProductCard key={product.id} product={product} />
									))}
								</div>
							</section>
						))}
				</>
			)}

			{!loading &&
				!error &&
				!isSearching &&
				products.length > 0 &&
				products.map((product, index) => (
					<ProductSection key={product.id} index={index} product={product} />
				))}

			{!loading && !error && !isSearching && products.length === 0 && (
				<div className="mx-auto w-[min(1160px,calc(100%-48px))] py-20">
					<div className="rounded-2xl border border-system-grey-200/50 bg-system-grey-100/50 p-10 text-center text-system-grey-600">
						Jelenleg nincs megjeleníthető termék az adatbázisban.
					</div>
				</div>
			)}
		</>
	);
}

export default ShopPage;
