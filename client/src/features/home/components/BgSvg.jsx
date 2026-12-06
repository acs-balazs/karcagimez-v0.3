import { useId } from "react";

export default function BgSvg({ children, className = "" }) {
	const gradientId = `curve-grad-${useId()}`;

	return (
		<div className={`relative w-full overflow-x-clip ${className}`}>
			<div className="relative w-full h-[calc(100svh-5.25rem)] min-h-[600px] bg-[#222222] max-[680px]:h-[calc(100svh-4.625rem)] max-[680px]:min-h-[560px]">
				<div
					aria-hidden="true"
					className="pointer-events-none absolute -top-24 inset-x-0 -bottom-24 z-10"
				>
					<div
						className="absolute -top-[6%] -left-[26%] h-[88vw] w-[88vw] max-h-[420px] max-w-[420px] opacity-65 md:-top-[10%] md:-left-[16%] md:h-[620px] md:w-[620px] md:max-h-none md:max-w-none md:opacity-85 lg:-top-[14%] lg:-left-[14%] lg:h-[78dvh] lg:w-[52vw] lg:max-h-[820px] lg:max-w-[820px] lg:opacity-100"
						style={{
							background:
								"radial-gradient(circle closest-side, rgba(242, 200, 85, 0.24) 0%, rgba(242, 200, 85, 0.13) 32%, rgba(242, 200, 85, 0.04) 64%, rgba(242, 200, 85, 0) 100%)",
						}}
					/>
					<div
						className="absolute left-1/2 top-[12%] h-[64dvh] w-[140vw] -translate-x-1/2 opacity-70 md:top-[10%] md:h-[78dvh] md:w-[125vw] md:opacity-85 lg:top-[8%] lg:h-[88dvh] lg:w-[105vw] lg:max-h-[880px] lg:max-w-[1600px] lg:opacity-100"
						style={{
							background:
								"radial-gradient(ellipse closest-side, rgba(207, 170, 69, 0.14) 0%, rgba(207, 170, 69, 0.075) 36%, rgba(207, 170, 69, 0.02) 68%, rgba(207, 170, 69, 0) 100%)",
						}}
					/>
					<div
						className="absolute -bottom-[6%] -left-[22%] h-[105vw] w-[85vw] max-h-[520px] max-w-[400px] rotate-[50.29deg] opacity-60 md:-bottom-[10%] md:-left-[10%] md:h-[700px] md:w-[540px] md:max-h-none md:max-w-none md:opacity-80 lg:-bottom-[14%] lg:-left-[8%] lg:h-[80dvh] lg:w-[46vw] lg:max-h-[920px] lg:max-w-[700px] lg:opacity-100"
						style={{
							background:
								"radial-gradient(ellipse closest-side, rgba(207, 170, 69, 0.17) 0%, rgba(207, 170, 69, 0.09) 35%, rgba(207, 170, 69, 0.025) 66%, rgba(207, 170, 69, 0) 100%)",
						}}
					/>
					<div
						className="absolute -bottom-[8%] -right-[26%] h-[88vw] w-[88vw] max-h-[420px] max-w-[420px] opacity-60 md:-bottom-[12%] md:-right-[16%] md:h-[620px] md:w-[620px] md:max-h-none md:max-w-none md:opacity-80 lg:-bottom-[16%] lg:-right-[14%] lg:h-[78dvh] lg:w-[52vw] lg:max-h-[820px] lg:max-w-[820px] lg:opacity-100"
						style={{
							background:
								"radial-gradient(circle closest-side, rgba(242, 200, 85, 0.22) 0%, rgba(242, 200, 85, 0.11) 32%, rgba(242, 200, 85, 0.035) 64%, rgba(242, 200, 85, 0) 100%)",
						}}
					/>
				</div>
				<div className="relative z-20 w-full h-full">{children}</div>
			</div>
			<div
				aria-hidden="true"
				className="relative w-full aspect-[1440/140] -mt-px pointer-events-none z-0"
			>
				<svg
					viewBox="0 0 1440 140"
					fill="none"
					xmlns="http://www.w3.org/2000/svg"
					className="w-full h-full block overflow-visible"
					preserveAspectRatio="none"
				>
					<path
						d="M1440 0C1167.68 94.15 951.93 140.49 731.86 140C511.8 139.51 288.126 92.18 0 0H1440Z"
						fill="#222222"
						fillRule="evenodd"
						clipRule="evenodd"
					/>
					<defs>
						<linearGradient
							id={gradientId}
							x1="1440"
							y1="70"
							x2="0"
							y2="70"
							gradientUnits="userSpaceOnUse"
						>
							<stop stopColor="#2D2D2D" stopOpacity="0.2" />
							<stop offset="0.5" stopColor="#FFFFFF" />
							<stop offset="1" stopColor="#2D2D2D" stopOpacity="0.2" />
						</linearGradient>
					</defs>
					<path
						d="M1440 0C1167.68 94.15 951.93 140.49 731.86 140C511.8 139.51 288.126 92.18 0 0"
						stroke={`url(#${gradientId})`}
						strokeWidth="8"
					/>
				</svg>
			</div>
		</div>
	);
}
