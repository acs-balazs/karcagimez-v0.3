import {
	IconClock,
	IconMail,
	IconMapPin,
	IconPhone,
} from "@tabler/icons-react";
import { Link } from "react-router-dom";
import Brand from "./Brand.jsx";

function FooterHeading({ children }) {
	return (
		<p className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-system-white-100">
			<span className="inline-block size-1.5 rounded-full bg-primary-400" />
			{children}
		</p>
	);
}

function Footer() {
	const currentYear = new Date().getFullYear();

	return (
		<footer className="mt-20 w-full border-t border-system-grey-200/60 bg-system-grey-100/90 text-system-grey-700 backdrop-blur-md font-sans">
			<div className="mx-auto max-w-7xl px-6 pb-12 pt-16 sm:px-8 lg:px-12">
				<div className="grid grid-cols-1 gap-x-10 gap-y-10 sm:grid-cols-2 md:grid-cols-7 lg:grid-cols-12">
					{/* Brand és rövid bemutatkozás */}
					<div className="flex flex-col gap-5 sm:col-span-2 md:col-span-3 lg:col-span-5">
						<Brand footer />
						<p className="m-0 max-w-[390px] text-sm leading-relaxed text-system-grey-600">
							Hagyományos hideg pergetéssel készülő, tiszta magyar termelői
							mézek a Nagykunság szívéből. Minden üveg méz a természet és a
							méhek tiszteletének záloga.
						</p>
						<div className="flex items-center gap-2 text-xs text-primary-400 font-semibold uppercase tracking-wider">
							<IconClock size={15} />
							<span>Hétfőtől szombatig rendelhető</span>
						</div>
					</div>

					{/* Gyors navigáció */}
					<div className="sm:col-span-1 md:col-span-2 lg:col-span-3">
						<FooterHeading>Fedezd fel</FooterHeading>
						<nav aria-label="Lábléc navigáció">
							<ul className="flex flex-col gap-2.5">
								<li>
									<Link
										className="text-sm text-system-grey-600 transition-colors duration-200 hover:text-primary-300 no-underline"
										to="/"
									>
										Főoldal
									</Link>
								</li>
								<li>
									<Link
										className="text-sm text-system-grey-600 transition-colors duration-200 hover:text-primary-300 no-underline"
										to="/termekek"
									>
										Mézkülönlegességeink
									</Link>
								</li>
								<li>
									<Link
										className="text-sm text-system-grey-600 transition-colors duration-200 hover:text-primary-300 no-underline"
										to="/tortenet"
									>
										Történetünk & Méhészet
									</Link>
								</li>
								<li>
									<Link
										className="text-sm text-system-grey-600 transition-colors duration-200 hover:text-primary-300 no-underline"
										to="/kapcsolat"
									>
										Kapcsolat & Rendelés
									</Link>
								</li>
							</ul>
						</nav>
					</div>

					{/* Kapcsolati elérhetőségek Tabler ikonokkal */}
					<div className="sm:col-span-1 md:col-span-2 lg:col-span-4">
						<FooterHeading>Elérhetőség</FooterHeading>
						<ul className="flex flex-col gap-3.5 text-sm text-system-grey-600">
							<li className="flex items-start gap-3">
								<IconMapPin
									className="mt-0.5 shrink-0 text-primary-400"
									size={18}
								/>
								<span className="leading-snug text-system-grey-700">
									5300 Karcag, Kazinczy u. 2/A.
								</span>
							</li>
							<li>
								<a
									className="flex items-center gap-3 transition-colors hover:text-primary-300 no-underline"
									href="mailto:karcagimez@gmail.com"
								>
									<IconMail className="shrink-0 text-primary-400" size={18} />
									<span className="break-all text-system-grey-700 hover:text-primary-300">
										karcagimez@gmail.com
									</span>
								</a>
							</li>
							<li>
								<a
									className="flex items-center gap-3 font-medium transition-colors hover:text-primary-300 no-underline"
									href="tel:+36302528741"
								>
									<IconPhone className="shrink-0 text-primary-400" size={18} />
									<span className="text-primary-300 font-semibold hover:text-primary-200">
										+36 30 252 8741
									</span>
								</a>
							</li>
						</ul>
					</div>
				</div>

				{/* Finom elválasztó sáv */}
				<div className="my-10 h-px w-full bg-system-grey-200/60" />

				{/* Alsó copyright és visszalépés */}
				<div className="flex flex-col items-center justify-between gap-4 text-xs text-system-grey-500 sm:flex-row">
					<p className="m-0 text-center sm:text-left">
						Copyright © {currentYear}{" "}
						<span className="font-medium text-system-white-100">
							Nagy Attila Csaba Őstermelő
						</span>
						. Minden jog fenntartva.
					</p>
					<Link
						className="transition-colors duration-200 text-system-grey-600 hover:text-primary-300 no-underline"
						to="/"
					>
						Vissza a lap tetejére ↑
					</Link>
				</div>
			</div>
		</footer>
	);
}

export default Footer;
