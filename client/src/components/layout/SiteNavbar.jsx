import { motion, useAnimationControls } from "motion/react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Brand from "./Brand.jsx";

const navItems = [
	{ label: "Főoldal", to: "/", end: true },
	{ label: "Termékeink", to: "/termekek" },
	{ label: "Történetünk", to: "/tortenet" },
];

function getLinkPosition(link) {
	return {
		x: link.offsetLeft - 6,
		width: link.offsetWidth,
	};
}

function isEditableElement(el) {
	if (!el) return false;
	const tag = el.tagName;
	return (
		tag === "INPUT" ||
		tag === "TEXTAREA" ||
		tag === "SELECT" ||
		el.isContentEditable
	);
}

export function SiteNavbar() {
	const { pathname } = useLocation();
	const navRef = useRef(null);
	const hoverControls = useAnimationControls();
	const hasMountedRef = useRef(false);

	const [hoveredLink, setHoveredLink] = useState(null);
	const [keyboardOpen, setKeyboardOpen] = useState(false);

	const currentPath = pathname.startsWith("/termek/") ? "/termekek" : pathname;

	useEffect(() => {
		const handleFocusIn = (e) => {
			if (isEditableElement(e.target)) {
				setKeyboardOpen(true);
			}
		};
		const handleFocusOut = () => {
			requestAnimationFrame(() => {
				if (!isEditableElement(document.activeElement)) {
					setKeyboardOpen(false);
				}
			});
		};

		document.addEventListener("focusin", handleFocusIn);
		document.addEventListener("focusout", handleFocusOut);
		return () => {
			document.removeEventListener("focusin", handleFocusIn);
			document.removeEventListener("focusout", handleFocusOut);
		};
	}, []);

	const moveHighlight = useCallback(
		(link) => {
			hoverControls.start({
				...getLinkPosition(link),
				opacity: 1,
				transition: {
					x: { type: "spring", stiffness: 300, damping: 30 },
					width: { type: "spring", stiffness: 300, damping: 30 },
					opacity: { duration: 0.12 },
				},
			});
		},
		[hoverControls],
	);

	function handleLinkHover(event, to) {
		setHoveredLink(to);
		moveHighlight(event.currentTarget);
	}

	const findActiveLink = useCallback(() => {
		return [...(navRef.current?.querySelectorAll("a") ?? [])].find(
			(link) => link.getAttribute("href") === currentPath,
		);
	}, [currentPath]);

	const updateActiveHighlight = useCallback(() => {
		const activeLink = findActiveLink();
		if (activeLink) {
			hoverControls.set(getLinkPosition(activeLink));
		}
	}, [findActiveLink, hoverControls]);

	useLayoutEffect(() => {
		const activeLink = findActiveLink();
		if (!activeLink) {
			hoverControls.start({ opacity: 0, transition: { duration: 0.12 } });
			hasMountedRef.current = true;
			return;
		}

		if (hasMountedRef.current) {
			moveHighlight(activeLink);
		} else {
			hoverControls.set({
				...getLinkPosition(activeLink),
				opacity: 1,
			});
			hasMountedRef.current = true;
		}
	}, [findActiveLink, hoverControls, moveHighlight]);

	useLayoutEffect(() => {
		const nav = navRef.current;
		if (!nav) {
			return undefined;
		}

		const observer = new ResizeObserver(updateActiveHighlight);

		observer.observe(nav);
		window.addEventListener("resize", updateActiveHighlight);

		return () => {
			observer.disconnect();
			window.removeEventListener("resize", updateActiveHighlight);
		};
	}, [updateActiveHighlight]);

	function handleNavLeave() {
		setHoveredLink(null);
		const activeLink = findActiveLink();
		if (activeLink) {
			moveHighlight(activeLink);
		} else {
			hoverControls.start({ opacity: 0, transition: { duration: 0.12 } });
		}
	}

	return (
		<header className="fixed inset-x-0 top-0 z-50 border-b border-system-grey-200/60 bg-transparent">
			<div
				aria-hidden="true"
				className="pointer-events-none absolute inset-0 bg-system-grey-50/75 backdrop-blur-md"
			/>
			<div className="relative z-1 mx-auto flex min-h-21 w-[min(1160px,calc(100%-48px))] items-center justify-between gap-7 max-[680px]:min-h-18.5 max-[680px]:w-[calc(100%-32px)] max-[680px]:flex-nowrap max-[680px]:gap-2.5 max-[680px]:py-3">
				<Brand />
				<div className="flex items-center gap-5 max-[680px]:min-w-0 max-[680px]:flex-1 max-[680px]:justify-end max-[680px]:gap-3">
					<Link
						className="group relative flex shrink-0 items-center text-sm font-semibold text-primary-800 transition-colors hover:text-primary-600 before:pointer-events-none before:absolute before:left-0 before:top-[1.5em] before:h-[0.05em] before:w-full before:bg-current before:content-[''] before:origin-right before:scale-x-0 before:transition-transform before:duration-300 before:ease-[cubic-bezier(0.4,0,0.2,1)] hover:before:origin-left hover:before:scale-x-100 max-[680px]:text-xs"
						to="/kapcsolat"
					>
						Kapcsolatfelvétel
						<svg
							aria-hidden="true"
							className="ml-[0.3em] mt-0 size-[0.55em] translate-y-1 opacity-0 transition-all duration-300 motion-reduce:transition-none group-hover:translate-y-0 group-hover:opacity-100"
							fill="none"
							viewBox="0 0 10 10"
							xmlns="http://www.w3.org/2000/svg"
						>
							<path
								d="M1.004 9.166 9.337.833m0 0v8.333m0-8.333H1.004"
								stroke="currentColor"
								strokeLinecap="round"
								strokeLinejoin="round"
								strokeWidth="1.25"
							/>
						</svg>
					</Link>
					<nav
						ref={navRef}
						aria-label="Main Navbar"
						className={`relative flex items-center gap-[8px] rounded-full border border-system-grey-200 bg-system-grey-100/85 p-1 backdrop-blur-md transition-[transform,opacity] duration-200 [--mobile-link-padding:16px] max-[339px]:[--mobile-link-padding:clamp(8px,4vw,16px)] max-[359px]:gap-1 max-[680px]:fixed max-[680px]:bottom-4 max-[680px]:left-1/2 max-[680px]:z-[60] max-[680px]:w-[calc(100%-32px)] max-[680px]:max-w-[520px] max-[680px]:-translate-x-1/2 max-[680px]:justify-between max-[680px]:shadow-[0_8px_30px_rgb(0_0_0_/_25%)] ${
							keyboardOpen
								? "max-[680px]:pointer-events-none max-[680px]:translate-y-24 max-[680px]:opacity-0"
								: ""
						}`}
						onMouseLeave={handleNavLeave}
					>
						<motion.span
							aria-hidden="true"
							className="pointer-events-none absolute inset-y-1 left-1.5 z-0 rounded-full border border-primary-500 bg-primary-500"
							animate={hoverControls}
						/>
						{navItems.map(({ label, to, end }) => {
							const isHighlighted = hoveredLink
								? hoveredLink === to
								: currentPath === to;

							return (
								<NavLink
									className={`relative z-1 flex min-w-0 items-center justify-center whitespace-nowrap rounded-full px-4 py-2.5 text-center text-sm font-semibold max-[680px]:flex-1 max-[680px]:px-[var(--mobile-link-padding)] ${
										isHighlighted ? "text-bg" : "text-system-grey-700"
									} no-underline transition-colors max-[680px]:text-xs`}
									end={end}
									key={to}
									onMouseEnter={(event) => handleLinkHover(event, to)}
									to={to}
								>
									<span className="relative z-1">{label}</span>
								</NavLink>
							);
						})}
					</nav>
				</div>
			</div>
		</header>
	);
}

export default SiteNavbar;
