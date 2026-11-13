import { Link } from "react-router-dom";
import SiteLayout from "../components/layout/SiteLayout.jsx";
import Button from "../components/ui/Button/Button.jsx";
import BgSvg from "../features/home/components/BgSvg.jsx";
import ThreeDCarousel from "../features/home/components/3dCrausel/3dCrausel.jsx";
import Eyebrow from "../components/ui/Eyebrow/Eyebrow.jsx";
import ProductGrid from "../features/products/components/ProductGrid.jsx";
import { useFetchProducts } from "../features/products/hooks/useFetchProducts.js";
import "./HomePage.css";

const HERO_TEXT = {
	line1: "Nem hétköznapi ízek,",
	line2Prefix: "nem hétköznapi ",
	highlight: "ínyenceknek",
};

function HeroTitle({ interactive = false }) {
	const Tag = interactive ? "h1" : "div";

	const layoutClasses =
		"absolute left-1/2 top-[calc(50%-32px)] -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center w-max max-w-[calc(100%-2rem)] text-center pointer-events-none";

	const typographyClasses =
		"font-serif text-[clamp(1.75rem,4.8vw,3.8rem)] font-semibold leading-[1.02]";

	const responsiveClasses =
		"max-[680px]:static max-[680px]:w-full max-[680px]:max-w-full max-[680px]:translate-x-0 max-[680px]:translate-y-0 max-[680px]:text-[clamp(1.35rem,6vw,1.75rem)]";

	const stateClasses = interactive
		? "z-30 text-transparent selection:bg-primary-400 selection:text-white"
		: "z-10 select-none";

	const highlightColor = interactive ? "text-transparent" : "text-primary-400";

	const lineClasses =
		"pointer-events-auto whitespace-nowrap max-[680px]:whitespace-normal";

	return (
		<Tag
			aria-hidden={!interactive}
			className={`${layoutClasses} ${typographyClasses} ${responsiveClasses} ${stateClasses}`}
		>
			<span className={lineClasses}>{HERO_TEXT.line1}</span>
			<span className={lineClasses}>
				{HERO_TEXT.line2Prefix}
				<em className={`font-medium ${highlightColor}`}>
					{HERO_TEXT.highlight}
				</em>
			</span>
		</Tag>
	);
}

function HomePage() {
	const { products, loading, error } = useFetchProducts();
	const featuredProducts = products.slice(0, 3);

	return (
		<SiteLayout>
			<BgSvg>
				<section className="relative flex h-full flex-col items-center justify-center py-8 text-white">
					<div className="relative z-1 mx-auto grid h-full w-full items-center max-[680px]:h-auto">
						<div className="absolute inset-0 max-[680px]:relative max-[680px]:inset-auto max-[680px]:w-full">
							<HeroTitle />
							<HeroTitle interactive />
						</div>
						<div className="relative z-20 mt-8 md:-mt-10">
							<ThreeDCarousel works={products} />
						</div>
						<div className="relative z-30 mt-8 flex w-full flex-wrap justify-center gap-3">
							<Button as={Link} to="/termekek">
								Fedezd fel mézeinket
							</Button>
							<Button as={Link} to="/tortenet" variant="secondary">
								Ismerd meg történetem
							</Button>
						</div>
					</div>
				</section>
			</BgSvg>

			<section className="mx-auto w-[min(1160px,calc(100%_-_48px))] pt-[88px] max-[680px]:w-[calc(100%_-_32px)] max-[680px]:pt-[61px]">
				<div className="mx-auto mb-[37px] max-w-[660px] text-center max-[680px]:mb-[27px]">
					<Eyebrow>Fedezd fel</Eyebrow>
					<h2 className="mb-[10px] mt-[13px] font-serif text-[clamp(34px,4vw,47px)] font-semibold leading-[1.12] tracking-[-0.035em]">
						Válogass kedvedre
					</h2>
					<p className="m-0 text-body-b2-body leading-[1.7] text-system-grey-600">
						Találd meg azt a mézet, amelyik a legjobban illik a reggelihez, a
						teához vagy egy nyugodt pillanathoz.
					</p>
				</div>
				{loading && (
					<div className="px-[15px] py-[45px] text-center text-system-grey-600">
						Mézeink betöltése…
					</div>
				)}
				{!loading && error && (
					<div className="rounded-[13px] border border-system-red-200 bg-system-red-50 p-[27px] text-center text-system-red-900">
						{error}
					</div>
				)}
				{!loading && !error && <ProductGrid products={featuredProducts} />}
				<div className="mt-[30px] flex flex-wrap justify-center gap-3">
					<Button as={Link} to="/termekek" variant="secondary">
						Összes termék
					</Button>
				</div>
			</section>

			<section className="mt-[86px] bg-system-grey-100 py-[66px] max-[680px]:mt-[63px] max-[680px]:py-[50px]">
				<div className="mx-auto grid w-[min(970px,calc(100%_-_48px))] grid-cols-[0.8fr_1fr] items-center gap-[70px] max-[680px]:w-[calc(100%_-_32px)] max-[680px]:grid-cols-1 max-[680px]:gap-[37px]">
					<div
						aria-hidden="true"
						className="mx-auto grid aspect-square w-[250px] place-content-center gap-[6px] rounded-full border border-primary-700 bg-system-grey-100 text-center text-primary-300 outline outline-1 outline-primary-700 outline-offset-2 max-[680px]:w-[185px]"
					>
						<span className="text-[11px] uppercase tracking-[0.18em]">
							Ízek, melyek
						</span>
						<strong className="font-serif text-[32px]">összehoznak</strong>
						<span className="text-[11px] uppercase tracking-[0.18em]">
							egy kanálnyira
						</span>
					</div>
					<div>
						<Eyebrow>Történetünk</Eyebrow>
						<h2 className="my-[14px] font-serif text-[40px] font-semibold tracking-[-0.04em] max-[680px]:text-[33px]">
							Apró örömök, egy üveg mézben.
						</h2>
						<p className="my-4 text-body-b2-body leading-[1.8] text-system-grey-600">
							Hiszünk abban, hogy a természetes ízeknek helyük van a
							hétköznapokban. Ismerd meg a Karcagi Méz történetét, és azt,
							hogyan szeretnénk közelebb hozni hozzád a méz szeretetét.
						</p>
						<Button
							as={Link}
							className="mt-2"
							to="/tortenet"
							variant="secondary"
						>
							Tovább a történetünkhöz
						</Button>
					</div>
				</div>
			</section>
		</SiteLayout>
	);
}

export default HomePage;
