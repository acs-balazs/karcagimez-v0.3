import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import SiteLayout from "../components/layout/SiteLayout.jsx";
import Button from "../components/ui/Button/Button.jsx";
import HoneySearchBar from "../features/products/components/HoneySearchBar.jsx";
import { useFetchProducts } from "../features/products/hooks/useFetchProducts.js";
import { formatPrice, getImageUrl } from "../services/api.js";

/* ─── Scroll-reveal Hook (25% viewport küszöb) ───────────── */

function useScrollReveal(threshold = 0.25) {
	const ref = useRef(null);
	const [revealed, setRevealed] = useState(false);

	useEffect(() => {
		const el = ref.current;
		if (!el) return undefined;

		const observer = new IntersectionObserver(
			([entry]) => {
				setRevealed(entry.isIntersecting);
			},
			{
				threshold,
				rootMargin: "0px 0px -5% 0px",
			},
		);

		observer.observe(el);
		return () => observer.disconnect();
	}, [threshold]);

	return [ref, revealed];
}

/* ─── Teljes képernyős méz szekció ───────────────────────── */

function ProductSection({ product, index }) {
	const [ref, revealed] = useScrollReveal(0.25);
	const [imgError, setImgError] = useState(false);
	const imageUrl = getImageUrl(product.image);

	// Páros index: kép balra, szöveg jobbra | Páratlan: szöveg balra, kép jobbra
	const imageOnLeft = index % 2 === 0;

	// Kép blokk (szélek levágása nélkül, overflow-visible)
	const imageBlock = (
		<div
			key="image"
			className="relative flex h-full w-full flex-col items-center justify-center max-[900px]:order-first overflow-visible"
		>
			<div className="relative flex w-full items-center justify-center overflow-visible">
				{/* Meleg arany fényudvar a mézes üveg mögött */}
				<div
					aria-hidden="true"
					className="pointer-events-none absolute -inset-10 z-0 rounded-full bg-primary-500/15 blur-3xl transition-opacity duration-700"
					style={{ opacity: revealed ? 1 : 0.4 }}
				/>

				{imageUrl && !imgError ? (
					<img
						alt={product.name}
						className="relative z-10 h-auto w-auto max-h-[32vh] sm:max-h-[40vh] md:max-h-[52vh] lg:max-h-[58vh] max-w-full object-contain drop-shadow-[0_24px_32px_rgba(0,0,0,0.6)] transition-all duration-700 hover:scale-[1.03]"
						loading="lazy"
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

			{/* Természetes elliptikus padló-árnyék az üveg alatt */}
			<div
				aria-hidden="true"
				className="pointer-events-none -mt-2.5 sm:-mt-3.5 z-0 h-4 sm:h-5 w-[65%] max-w-[240px] rounded-[50%] bg-black/60 blur-md transition-opacity duration-700"
				style={{ opacity: revealed ? 0.9 : 0.3 }}
			/>
		</div>
	);

	// Szöveges tartalom blokk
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
				{product.desc && product.desc.trim()
					? product.desc
					: "Tiszta, kíméletesen pergetett magyar termelői méz a Nagykunság virágzó tájairól, gondosan válogatva a legmagasabb minőségért."}
			</p>

			{/* Árak megjelenítése mint a mezek.html-ben */}
			<div className="flex flex-wrap items-baseline gap-x-8 gap-y-2 pt-2 border-t border-system-grey-200/50 w-full sm:w-auto">
				<div className="flex items-baseline gap-1.5 font-serif text-2xl sm:text-3xl lg:text-4xl font-normal text-primary-300">
					<span>{formatPrice(product.price500g)}</span>
					<span className="font-sans text-xs sm:text-sm font-medium uppercase tracking-wider text-system-grey-500">
						/ 500g
					</span>
				</div>
				<div className="flex items-baseline gap-1.5 font-serif text-2xl sm:text-3xl lg:text-4xl font-normal text-primary-300">
					<span>{formatPrice(product.price1kg)}</span>
					<span className="font-sans text-xs sm:text-sm font-medium uppercase tracking-wider text-system-grey-500">
						/ kg
					</span>
				</div>
			</div>

			{/* Készlet és gomb */}
			<div className="flex items-center gap-4 pt-1">
				<Button
					as={Link}
					className="group inline-flex items-center gap-2"
					to={`/termek/${encodeURIComponent(product.slug)}`}
				>
					<span>Bővebben</span>
					<span
						aria-hidden="true"
						className="transition-transform duration-300 group-hover:translate-x-1"
					>
						→
					</span>
				</Button>

				{product.stock <= 0 && (
					<span className="text-xs sm:text-sm font-medium text-system-red-400">
						Jelenleg nincs készleten
					</span>
				)}
			</div>
		</div>
	);

	// Desktopon a sorrend változik (bal-jobb váltakozva), mobilon mindig a kép van felül
	const content = imageOnLeft ? [imageBlock, textBlock] : [textBlock, imageBlock];

	return (
		<section
			ref={ref}
			className="relative flex min-h-[100svh] w-full items-center justify-center overflow-visible"
			style={{
				opacity: revealed ? 1 : 0.35,
				transform: revealed
					? "translateY(0) scale(1)"
					: "translateY(24px) scale(0.985)",
				transition:
					"opacity 0.75s cubic-bezier(0.16, 1, 0.3, 1), transform 0.75s cubic-bezier(0.16, 1, 0.3, 1)",
			}}
		>
			{/* Háttérdíszítés a mezek.html stílusában (arany gradient a megfelelő oldalon) */}
			<div
				aria-hidden="true"
				className={`pointer-events-none absolute inset-y-0 z-0 w-full sm:w-[60%] lg:w-[48%] overflow-visible ${
					imageOnLeft ? "right-0" : "left-0"
				}`}
				style={{
					background: imageOnLeft
						? "radial-gradient(ellipse 90% 80% at 100% 50%, rgba(245, 158, 11, 0.11), rgba(217, 119, 6, 0.04) 55%, transparent 80%)"
						: "radial-gradient(ellipse 90% 80% at 0% 50%, rgba(245, 158, 11, 0.11), rgba(217, 119, 6, 0.04) 55%, transparent 80%)",
				}}
			/>

			{/* Belső kétoszlopos elrendezés (levágás nélkül) */}
			<div className="relative z-10 mx-auto flex h-full w-[min(1280px,calc(100%-48px))] flex-col items-center justify-center gap-8 py-16 sm:py-20 md:grid md:grid-cols-2 md:gap-12 lg:gap-16 md:py-20 max-[680px]:w-[calc(100%-32px)] overflow-visible">
				{content}
			</div>
		</section>
	);
}

/* ─── Luxus keresési kártya ──────────────────────────────── */

function SearchCard({ product }) {
	const [imgError, setImgError] = useState(false);
	const imageUrl = getImageUrl(product.image);

	return (
		<Link
			className="group relative flex flex-col overflow-hidden rounded-[1.75rem] border border-primary-500/20 bg-gradient-to-b from-system-grey-100/90 via-system-grey-100/60 to-system-grey-50/90 no-underline backdrop-blur-md transition-all duration-500 hover:-translate-y-2 hover:border-primary-400/50 hover:shadow-[0_20px_45px_-15px_rgba(0,0,0,0.85),0_0_25px_rgba(245,158,11,0.14)]"
			to={`/termek/${encodeURIComponent(product.slug)}`}
		>
			{/* Kép mező prémium megvilágítással */}
			<div className="relative aspect-[4/3] w-full overflow-hidden bg-gradient-to-b from-system-grey-50/60 to-system-grey-100/40 p-6 flex items-center justify-center">
				<div
					aria-hidden="true"
					className="pointer-events-none absolute inset-0 bg-radial from-primary-500/10 to-transparent"
				/>

				{imageUrl && !imgError ? (
					<img
						alt={product.name}
						className="relative z-10 max-h-full max-w-full object-contain drop-shadow-[0_15px_20px_rgba(0,0,0,0.45)] transition-transform duration-500 group-hover:scale-105 group-hover:-translate-y-1"
						loading="lazy"
						onError={() => setImgError(true)}
						src={imageUrl}
					/>
				) : (
					<div className="grid size-full place-items-center text-center">
						<span className="font-serif text-2xl text-primary-300">
							Karcagi Méz
						</span>
					</div>
				)}

				<span className="absolute left-4 top-4 z-20 rounded-full border border-primary-500/25 bg-black/40 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-primary-300 backdrop-blur-md">
					Fajtaméz
				</span>
			</div>

			{/* Szöveges adatok */}
			<div className="flex flex-1 flex-col p-6">
				<h3 className="font-serif text-2xl font-normal tracking-tight text-system-white-100 transition-colors duration-300 group-hover:text-primary-300">
					{product.name}
				</h3>

				<p className="mt-2 line-clamp-2 text-sm leading-relaxed text-system-grey-600">
					{product.desc && product.desc.trim()
						? product.desc
						: "Tiszta, kíméletesen pergetett magyar termelői méz a Karcagi Méhészetből."}
				</p>

				{/* Árak és akciógomb */}
				<div className="mt-auto flex items-end justify-between border-t border-system-grey-200/50 pt-4">
					<div className="space-y-0.5">
						<div className="text-xs text-system-grey-500">500g / 1kg</div>
						<div className="font-serif text-xl font-normal text-primary-300">
							{formatPrice(product.price500g)} / {formatPrice(product.price1kg)}
						</div>
					</div>

					<span className="inline-flex items-center gap-1.5 text-xs font-bold text-primary-400 transition-transform duration-300 group-hover:translate-x-1">
						Bővebben <span aria-hidden="true">→</span>
					</span>
				</div>
			</div>
		</Link>
	);
}

/* ─── ShopPage főkomponens ───────────────────────────────── */

function ShopPage() {
	const [search, setSearch] = useState("");
	const [debouncedSearch, setDebouncedSearch] = useState("");
	const [isFiltering, setIsFiltering] = useState(false);
	const { products, loading, error } = useFetchProducts();

	// Debounce a gépeléshez: amíg gépel a felhasználó és a szűrés le nem fut, pörög a betöltő ikon
	useEffect(() => {
		if (search !== debouncedSearch) {
			setIsFiltering(true);
			const timer = setTimeout(() => {
				setDebouncedSearch(search);
				setIsFiltering(false);
			}, 300);
			return () => clearTimeout(timer);
		}
		setIsFiltering(false);
	}, [search, debouncedSearch]);

	const isSearching = search.trim().length > 0;

	const filteredProducts = useMemo(() => {
		const query = (debouncedSearch || search).trim().toLocaleLowerCase("hu");
		if (!query) return products;

		return products.filter((product) =>
			`${product.name} ${product.desc || ""}`
				.toLocaleLowerCase("hu")
				.includes(query),
		);
	}, [products, debouncedSearch, search]);

	return (
		<SiteLayout>
			{/* ── Hero Section a keresővel (Minden bal szélre igazítva) ── */}
			<section className="flex w-full items-center justify-center px-4 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
				<div className="relative flex h-[calc(100svh-140px)] min-h-[520px] w-full max-w-[1320px] flex-col items-start justify-center overflow-hidden rounded-[2.5rem] px-6 py-10 text-white shadow-2xl sm:px-12 md:px-16 lg:px-20 text-left">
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

						{/* Teljesen átalakított keresőmező (balra igazítva) */}
						<div className="w-full max-w-[460px] text-left">
							<HoneySearchBar
								inputSize="md"
								isLoading={isFiltering || loading}
								onChange={(event) => setSearch(event.target.value)}
								onClear={() => {
									setSearch("");
									setDebouncedSearch("");
									setIsFiltering(false);
								}}
								placeholder="Keress a mézek között…"
								value={search}
							/>
						</div>
					</div>

					{/* Háttérkép és sötétítő réteg */}
					<div className="absolute -z-1 inset-0 bg-black/55 backdrop-blur-[2px]" />
					<img
						alt="Háttér"
						className="absolute -z-2 inset-0 h-full w-full object-cover object-center"
						src="/fedelezett-keret.jpg"
					/>
				</div>
			</section>

			{/* ── Betöltés és Hibaállapotok ───────────────── */}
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

			{/* ── Keresési találatok (Luxus kártyák) ──────── */}
			{!loading && !error && isSearching && (
				<section className="mx-auto w-[min(1280px,calc(100%-48px))] py-12 max-[680px]:w-[calc(100%-32px)]">
					<div className="mb-8 flex items-center justify-between border-b border-system-grey-200/50 pb-4">
						<h2 className="text-xl sm:text-2xl font-semibold text-system-white-100">
							Keresési találatok:{" "}
							<span className="font-serif text-primary-300">"{search}"</span>
						</h2>
						<span className="text-sm text-system-grey-600">
							{filteredProducts.length} termék
						</span>
					</div>

					{filteredProducts.length === 0 ? (
						<div className="rounded-2xl border border-system-grey-200/50 bg-system-grey-100/50 p-10 text-center text-system-grey-600">
							<p className="text-lg">Nincs a keresésnek megfelelő méz.</p>
							<button
								className="mt-4 text-sm font-semibold text-primary-400 underline hover:text-primary-300"
								onClick={() => setSearch("")}
								type="button"
							>
								Összes méz megtekintése
							</button>
						</div>
					) : (
						<div className="grid grid-cols-3 gap-6 max-[1024px]:grid-cols-2 max-[680px]:grid-cols-1 max-[680px]:gap-5">
							{filteredProducts.map((product) => (
								<SearchCard key={product.id} product={product} />
							))}
						</div>
					)}
				</section>
			)}

			{/* ── Teljes képernyős Méz Szekciók (Keresés nélkül) ─ */}
			{!loading &&
				!error &&
				!isSearching &&
				products.length > 0 &&
				products.map((product, index) => (
					<ProductSection
						key={product.id}
						index={index}
						product={product}
					/>
				))}

			{/* ── Üres állapot ─────────────────────────────── */}
			{!loading && !error && !isSearching && products.length === 0 && (
				<div className="mx-auto w-[min(1160px,calc(100%-48px))] py-20">
					<div className="rounded-2xl border border-system-grey-200/50 bg-system-grey-100/50 p-10 text-center text-system-grey-600">
						Jelenleg nincs megjeleníthető termék az adatbázisban.
					</div>
				</div>
			)}
		</SiteLayout>
	);
}

export default ShopPage;
