import SeoHead from "../components/common/SeoHead.jsx";
import BgSvg from "../features/home/components/BgSvg.jsx";
import ThreeDCarousel from "../features/home/components/3dCrausel/3dCrausel.jsx";
import { useFetchProducts } from "../features/products/hooks/useFetchProducts.js";

const HERO_LINES = ["Minőségi fajtamézekkel,", "a vásárlók kedvéért!"];

function HeroTitle() {
	const sharedClasses =
		"flex w-max max-w-[calc(100%-2rem)] flex-col items-center justify-center text-center font-serif text-[clamp(1.75rem,4.8vw,3.4rem)] leading-[1.1] pointer-events-none absolute left-1/2 top-[calc(50%-32px)] -translate-x-1/2 -translate-y-1/2 max-[680px]:left-0 max-[680px]:top-0 max-[680px]:w-full max-[680px]:max-w-full max-[680px]:translate-x-0 max-[680px]:translate-y-0 max-[680px]:items-start max-[680px]:px-4 max-[680px]:text-left max-[680px]:text-[clamp(0.8rem,12vw,2.8rem)]";

	const lineClasses =
		"pointer-events-auto whitespace-nowrap max-[680px]:whitespace-normal";

	const renderLines = () =>
		HERO_LINES.map((line) => (
			<span className={lineClasses} key={line}>
				{line}
			</span>
		));

	return (
		<div className="absolute inset-0 max-[680px]:relative max-[680px]:inset-auto max-[680px]:h-fit max-[680px]:w-full">
			<div
				aria-hidden="true"
				className={`${sharedClasses} z-10 select-none text-white max-[680px]:static`}
			>
				{renderLines()}
			</div>

			<h1
				className={`${sharedClasses} z-30 selection:bg-primary-400 selection:text-white! max-[680px]:inset-0`}
				style={{ color: "transparent" }}
			>
				{renderLines()}
			</h1>
		</div>
	);
}

function HomePage() {
	const { products, loading, error, retry } = useFetchProducts();
	const hasFeaturedProducts = products.some((product) => product.heroImage);

	return (
		<>
			<SeoHead
				description="Fedezd fel Nagy Attila Csaba őstermelő saját termelésű, termelői fajtamézeit Karcagról. Karcagi és mezőtúri piaci átvétel, valamint heti budapesti kiszállítás."
				path="/"
				title="Karcagi Méz — Termelői fajtamézek Karcagon"
			/>
			<BgSvg>
				<section className="relative flex h-full flex-col items-center justify-center py-8 text-white">
					<div className="relative z-1 mx-auto grid h-full w-full items-center max-[680px]:h-auto">
						<HeroTitle />
						<div className="relative z-20 mt-8 md:-mt-10">
							{loading && (
								<p
									className="py-8 text-center text-system-grey-600"
									role="status"
								>
									A mézek betöltése…
								</p>
							)}
							{error && (
								<div className="mx-auto max-w-xl rounded-2xl bg-black/70 p-6 text-center">
									<p className="mb-4" role="alert">
										{error}
									</p>
									<button
										className="rounded-full border border-white/60 px-5 py-2 text-sm font-semibold text-white hover:bg-white/10"
										onClick={retry}
										type="button"
									>
										Újrapróbálom
									</button>
								</div>
							)}
							{!loading && !error && hasFeaturedProducts && (
								<ThreeDCarousel works={products} />
							)}
							{!loading && !error && !hasFeaturedProducts && (
								<p className="py-8 text-center text-system-grey-600">
									Jelenleg nincs kiemelt méz.
								</p>
							)}
						</div>
						{/* <div className="relative z-30 mt-8 flex w-full flex-wrap justify-center gap-3">
							<Button as={Link} to="/termekek">
								Fedezd fel mézeinket
							</Button>
							<Button as={Link} to="/tortenet" variant="secondary">
								Ismerd meg történetem
							</Button>
						</div> */}
					</div>
				</section>
			</BgSvg>
		</>
	);
}

export default HomePage;
