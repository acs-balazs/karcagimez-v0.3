import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
	IconDropletFilled,
	IconLeaf,
	IconPhone,
	IconPlant,
	IconShieldCheck,
} from "@tabler/icons-react";
import SiteLayout from "../components/layout/SiteLayout.jsx";
import Button from "../components/ui/Button/Button.jsx";
import { useFetchProducts } from "../features/products/hooks/useFetchProducts.js";
import { api, formatPrice, getImageUrl } from "../services/api.js";
import "../features/products/components/products.css";

/* ─── Kapcsolódó termék kártya ────────────────────────────── */

function RelatedProductCard({ product }) {
	const [imgError, setImgError] = useState(false);
	const imageUrl = getImageUrl(product.image);

	return (
		<Link
			className="group relative flex flex-col overflow-hidden rounded-3xl border border-primary-500/20 bg-gradient-to-b from-system-grey-100/90 via-system-grey-100/60 to-system-grey-50/90 no-underline backdrop-blur-md transition-all duration-500 hover:-translate-y-2 hover:border-primary-400/50 hover:shadow-[0_20px_45px_-15px_rgba(0,0,0,0.85),0_0_25px_rgba(245,158,11,0.14)]"
			to={`/termek/${encodeURIComponent(product.slug)}`}
		>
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

			<div className="flex flex-1 flex-col p-6">
				<h3 className="font-serif text-2xl font-normal tracking-tight text-system-white-100 transition-colors duration-300 group-hover:text-primary-300">
					{product.name}
				</h3>

				<p className="mt-2 line-clamp-2 text-sm leading-relaxed text-system-grey-600">
					{product.desc && product.desc.trim()
						? product.desc
						: "Tiszta, kíméletesen pergetett magyar termelői méz a Karcagi Méhészetből."}
				</p>

				<div className="mt-auto flex items-end justify-between border-t border-system-grey-200/50 pt-4">
					<div className="space-y-0.5">
						<div className="text-xs text-system-grey-500">500g / 1kg</div>
						<div className="font-serif text-xl font-normal text-primary-300">
							{formatPrice(product.price500g)} / {formatPrice(product.price1kg)}
						</div>
					</div>

					<span className="inline-flex items-center gap-1.5 text-xs font-bold text-primary-400 transition-transform duration-300 group-hover:translate-x-1">
						Megtekintés <span aria-hidden="true">→</span>
					</span>
				</div>
			</div>
		</Link>
	);
}

/* ─── Termék Részletes Oldal ─────────────────────────────── */

function ProductDetailPage() {
	const { slug } = useParams();
	const [product, setProduct] = useState(null);
	const [loadedSlug, setLoadedSlug] = useState("");
	const [error, setError] = useState("");
	const [imgError, setImgError] = useState(false);

	const loading = loadedSlug !== slug;
	const { products: allProducts } = useFetchProducts();

	// Mindig felgörgetünk a lap tetejére oldalváltáskor
	useEffect(() => {
		window.scrollTo({ top: 0, behavior: "smooth" });
	}, [slug]);

	useEffect(() => {
		let isCurrent = true;

		api
			.getProduct(slug)
			.then((result) => {
				if (isCurrent) {
					setProduct(result);
					setError("");
					setImgError(false);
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
	}, [slug]);

	const imageUrl = getImageUrl(product?.image);

	// További mézek ajánlása (kivéve az aktuálisat, maximum 3 darab)
	const relatedProducts = allProducts
		.filter((p) => p.slug !== slug)
		.slice(0, 3);

	return (
		<SiteLayout>
			<div className="relative min-h-screen py-8 sm:py-12">
				{/* Finom meleg háttérfények */}
				<div
					aria-hidden="true"
					className="pointer-events-none absolute left-0 top-1/4 -z-10 h-[500px] w-[500px] rounded-full bg-primary-500/10 blur-[130px]"
				/>
				<div
					aria-hidden="true"
					className="pointer-events-none absolute right-0 top-1/2 -z-10 h-[600px] w-[600px] rounded-full bg-primary-600/8 blur-[160px]"
				/>

				<div className="mx-auto w-[min(1280px,calc(100%-48px))] max-[680px]:w-[calc(100%-32px)]">
					{/* ── Navigáció / Vissza gomb ────────────────── */}
					<div className="mb-8 flex items-center justify-between border-b border-system-grey-200/40 pb-5">
						<Link
							className="group inline-flex items-center gap-2 text-sm font-semibold text-system-grey-600 transition-colors hover:text-primary-300 no-underline"
							to="/termekek"
						>
							<span
								aria-hidden="true"
								className="text-lg transition-transform duration-300 group-hover:-translate-x-1"
							>
								←
							</span>
							<span>Vissza az összes mézhez</span>
						</Link>

						<span className="hidden sm:inline-block text-xs uppercase tracking-widest text-primary-400 font-semibold">
							Karcagi Méhészet • 100% Termelői
						</span>
					</div>

					{/* ── Betöltés ───────────────────────────────── */}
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

					{/* ── Hibaállapot ────────────────────────────── */}
					{!loading && error && (
						<div className="my-12 rounded-3xl border border-system-red-200/80 bg-system-red-50/90 p-10 text-center text-system-red-900 shadow-xl">
							<p className="text-lg font-semibold">{error}</p>
							<Link
								className="mt-5 inline-block text-sm font-bold text-primary-900 underline underline-offset-4"
								to="/termekek"
							>
								Vissza a mézek listájához
							</Link>
						</div>
					)}

					{/* ── Termék nem található ───────────────────── */}
					{!loading && !error && !product && (
						<div className="my-12 rounded-3xl border border-system-grey-200/50 bg-system-grey-100/50 p-12 text-center text-system-grey-600 shadow-xl">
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

					{/* ── Termék Bemutató Tartalom ───────────────── */}
					{!loading && !error && product && (
						<div className="space-y-16 lg:space-y-24">
							{/* Fő Kétoszlopos Showcase Grid */}
							<div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-16">
								{/* BAL OLDAL: Méz Vizuális Színpad */}
								<div className="relative flex min-h-[420px] sm:min-h-[500px] lg:min-h-[580px] w-full flex-col items-center justify-center overflow-hidden rounded-[2.5rem] border border-primary-500/20 bg-gradient-to-b from-system-grey-100/90 via-system-grey-100/60 to-system-grey-50/95 p-8 shadow-2xl backdrop-blur-md">
									{/* Meleg arany fényudvar az üveg mögött */}
									<div
										aria-hidden="true"
										className="pointer-events-none absolute -inset-10 z-0 rounded-full bg-primary-500/15 blur-3xl"
									/>

									{/* Badge */}
									<div className="absolute left-6 top-6 z-20 flex items-center gap-2 rounded-full border border-primary-500/30 bg-black/40 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-primary-300 backdrop-blur-md">
										<span className="size-2 rounded-full bg-primary-400 animate-pulse" />
										Termelői Garancia
									</div>

									{/* A mézes üveg fotója (nem vágódik le, arányos) */}
									<div className="relative z-10 flex w-full flex-1 items-center justify-center py-6">
										{imageUrl && !imgError ? (
											<img
												alt={product.name}
												className="h-auto w-auto max-h-[340px] sm:max-h-[420px] lg:max-h-[480px] max-w-[min(100%,360px)] object-contain drop-shadow-[0_28px_36px_rgba(0,0,0,0.65)] transition-transform duration-700 hover:scale-[1.04]"
												onError={() => setImgError(true)}
												src={imageUrl}
											/>
										) : (
											<div className="flex h-[320px] w-[260px] flex-col items-center justify-center rounded-3xl border border-primary-500/20 bg-gradient-to-b from-system-grey-100 to-system-grey-50 text-center shadow-xl">
												<span className="font-serif text-4xl text-primary-300">
													Karcagi Méz
												</span>
												<span className="mt-2 text-xs uppercase tracking-widest text-system-grey-500">
													{product.name}
												</span>
											</div>
										)}
									</div>

									{/* Természetes padló-árnyék */}
									<div
										aria-hidden="true"
										className="pointer-events-none -mt-4 z-0 h-5 w-[60%] max-w-[260px] rounded-[50%] bg-black/60 blur-md"
									/>
								</div>

								{/* JOBB OLDAL: Adatok, árak, kiszerelések és megrendelés */}
								<div className="flex flex-col space-y-6 sm:space-y-8">
									<div className="space-y-2">
										<div className="flex items-center gap-3">
											<span className="text-xs sm:text-sm font-semibold uppercase tracking-[0.22em] text-primary-400">
												Fajtaméz • Karcag
											</span>
											<span className="text-system-grey-500">•</span>
											<span
												className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
													product.stock > 0
														? "text-emerald-400"
														: "text-system-red-400"
												}`}
											>
												<span
													className={`size-2 rounded-full ${
														product.stock > 0
															? "bg-emerald-400"
															: "bg-system-red-400"
													}`}
												/>
												{product.stock > 0
													? `Készleten (${product.stock} db)`
													: "Jelenleg nem elérhető"}
											</span>
										</div>

										<h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-normal leading-[1.1] tracking-tight text-system-white-100">
											{product.name}
										</h1>
									</div>

									{/* Leírás */}
									<p className="text-base sm:text-lg leading-relaxed text-system-grey-600">
										{product.desc && product.desc.trim()
											? product.desc
											: "Tiszta, kíméletesen pergetett magyar fajtaméz a Nagykunság virágos tájairól. Természetes tápanyagokban, ásványi anyagokban és enzimekben gazdag, közvetlenül a méhésztől."}
									</p>

									{/* Kiszerelések és Árak Dobozai */}
									<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
										{/* 500 g kiszerelés */}
										<div className="relative flex flex-col justify-between rounded-2xl border border-primary-500/20 bg-system-grey-100/70 p-5 backdrop-blur-sm transition-all hover:border-primary-400/40 hover:bg-system-grey-100/90">
											<div>
												<span className="block text-xs font-semibold uppercase tracking-wider text-system-grey-500">
													Kiszerelés
												</span>
												<strong className="mt-1 block text-lg font-medium text-system-white-100">
													500 g üveg
												</strong>
											</div>
											<div className="mt-4 pt-3 border-t border-system-grey-200/40">
												<span className="font-serif text-3xl font-normal text-primary-300">
													{formatPrice(product.price500g)}
												</span>
											</div>
										</div>

										{/* 1 kg kiszerelés (Kiemelt) */}
										<div className="relative flex flex-col justify-between rounded-2xl border border-primary-500/40 bg-gradient-to-br from-system-grey-100/90 to-primary-950/25 p-5 shadow-[0_0_25px_rgba(245,158,11,0.08)] backdrop-blur-sm transition-all hover:border-primary-400/60">
											<span className="absolute right-3.5 top-3.5 rounded-full border border-primary-500/40 bg-primary-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary-300">
												Gazdaságos
											</span>
											<div>
												<span className="block text-xs font-semibold uppercase tracking-wider text-system-grey-500">
													Kiszerelés
												</span>
												<strong className="mt-1 block text-lg font-medium text-system-white-100">
													1 kg (1000 g)
												</strong>
											</div>
											<div className="mt-4 pt-3 border-t border-system-grey-200/40">
												<span className="font-serif text-3xl font-normal text-primary-300">
													{formatPrice(product.price1kg)}
												</span>
											</div>
										</div>
									</div>

									{/* Megrendelés és Kapcsolat Panel */}
									<div className="rounded-3xl border border-primary-500/25 bg-gradient-to-r from-primary-900/25 via-system-grey-100/70 to-primary-900/15 p-6 sm:p-7 backdrop-blur-md shadow-xl space-y-4">
										<div>
											<h2 className="text-base sm:text-lg font-semibold text-system-white-100">
												Hogyan juthatsz hozzá mézeinkhez?
											</h2>
											<p className="mt-1 text-sm text-system-grey-600 leading-relaxed">
												Mézeink közvetlenül Nagy Attila Csaba őstermelőtől
												vásárolhatók meg. Rendelésedet leadhatod telefonon vagy
												személyes átvétellel Karcagon:
											</p>
										</div>

										<div className="flex flex-wrap items-center gap-3.5 pt-1">
											<Button
												as="a"
												className="gap-2"
												href="tel:+36302528741"
											>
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

							{/* ── Minőségi Garanciák (4 USP kártya Tabler ikonokkal) ─────── */}
							<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 pt-8 border-t border-system-grey-200/40">
								<div className="rounded-2xl border border-system-grey-200/40 bg-system-grey-100/40 p-5 backdrop-blur-sm">
									<div className="mb-3 flex size-10 items-center justify-center rounded-xl bg-primary-500/15 text-primary-400">
										<IconDropletFilled size={22} />
									</div>
									<h3 className="text-base font-semibold text-system-white-100">
										100% Természetes
									</h3>
									<p className="mt-1 text-xs sm:text-sm text-system-grey-600 leading-relaxed">
										Hozzáadott cukor és adalékanyagok nélkül, közvetlenül a
										kaptárból.
									</p>
								</div>

								<div className="rounded-2xl border border-system-grey-200/40 bg-system-grey-100/40 p-5 backdrop-blur-sm">
									<div className="mb-3 flex size-10 items-center justify-center rounded-xl bg-primary-500/15 text-primary-400">
										<IconLeaf size={22} />
									</div>
									<h3 className="text-base font-semibold text-system-white-100">
										Kíméletes pergetés
									</h3>
									<p className="mt-1 text-xs sm:text-sm text-system-grey-600 leading-relaxed">
										Hidegen pergetve, megőrizve az értékes enzimeket és
										vitaminokat.
									</p>
								</div>

								<div className="rounded-2xl border border-system-grey-200/40 bg-system-grey-100/40 p-5 backdrop-blur-sm">
									<div className="mb-3 flex size-10 items-center justify-center rounded-xl bg-primary-500/15 text-primary-400">
										<IconPlant size={22} />
									</div>
									<h3 className="text-base font-semibold text-system-white-100">
										Nagykunsági tájak
									</h3>
									<p className="mt-1 text-xs sm:text-sm text-system-grey-600 leading-relaxed">
										Karcag és környékének tiszta, vadvirágos mezőiről gyűjtve.
									</p>
								</div>

								<div className="rounded-2xl border border-system-grey-200/40 bg-system-grey-100/40 p-5 backdrop-blur-sm">
									<div className="mb-3 flex size-10 items-center justify-center rounded-xl bg-primary-500/15 text-primary-400">
										<IconShieldCheck size={22} />
									</div>
									<h3 className="text-base font-semibold text-system-white-100">
										Őstermelői garancia
									</h3>
									<p className="mt-1 text-xs sm:text-sm text-system-grey-600 leading-relaxed">
										Nagy Attila Csaba őstermelő személyes minőségi garanciájával.
									</p>
								</div>
							</div>

							{/* ── További Fajtamézeink Ajánló ───────────── */}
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
											Összes méz <span aria-hidden="true">→</span>
										</Link>
									</div>

									<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
										{relatedProducts.map((relProduct) => (
											<RelatedProductCard
												key={relProduct.id}
												product={relProduct}
											/>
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
		</SiteLayout>
	);
}

export default ProductDetailPage;
