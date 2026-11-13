import { useId } from "react";

export default function BgSvg({ children, className = "" }) {
	const gradientId = `curve-grad-${useId()}`;

	return (
		<div className={`relative w-full overflow-x-clip ${className}`}>
			<div className="relative w-full h-[calc(100dvh-5.25rem)] min-h-[600px] bg-[#222222] max-[680px]:h-[calc(100dvh-4.625rem)] max-[680px]:min-h-[560px]">
				<div
					aria-hidden="true"
					className="absolute inset-0 pointer-events-none z-10"
				>
					<div className="absolute rounded-full bg-[#F2C855] top-[2%] -left-[12%] w-[32vw] h-[32vw] max-w-[130px] max-h-[130px] opacity-50 blur-[100px] md:top-[1.5%] md:-left-[6%] md:w-[160px] md:h-[160px] md:max-w-none md:max-h-none md:opacity-75 md:blur-[180px] lg:top-[1.1%] lg:-left-[3.8%] lg:w-[13.75vw] lg:h-[21.8dvh] lg:max-w-[198px] lg:max-h-[194px] lg:opacity-100 lg:blur-[250px] xl:blur-[300px]" />
					<div className="absolute rounded-full left-1/2 -translate-x-1/2 top-[26%] w-[85vw] h-[32dvh] bg-[#CFAA45]/10 blur-[110px] md:top-[24%] md:w-[75vw] md:h-[45dvh] md:bg-[#CFAA45]/15 md:blur-[200px] lg:top-[22.7%] lg:w-[67.3vw] lg:h-[54.3dvh] lg:max-w-[969px] lg:max-h-[483px] lg:bg-[#CFAA45]/20 lg:blur-[250px] xl:blur-[300px]" />
					<div className="absolute rounded-full rotate-[50.29deg] bottom-[4%] -left-[10%] w-[30vw] h-[45vw] max-w-[130px] max-h-[190px] bg-[#CFAA45]/12 blur-[90px] md:bottom-[0%] md:left-[2%] md:w-[165px] md:h-[250px] md:max-w-none md:max-h-none md:bg-[#CFAA45]/20 md:blur-[140px] lg:bottom-[-3%] lg:left-[3.8%] lg:w-[15.8vw] lg:h-[38.8dvh] lg:max-w-[227.39px] lg:max-h-[345px] lg:bg-[#CFAA45]/30 lg:blur-[200px]" />
					<div className="absolute rounded-full bg-[#F2C855] bottom-[5%] -right-[12%] w-[32vw] h-[32vw] max-w-[130px] max-h-[130px] opacity-45 blur-[100px] md:bottom-[4.5%] md:-right-[6%] md:w-[160px] md:h-[160px] md:max-w-none md:max-h-none md:opacity-70 md:blur-[180px] lg:bottom-[4.2%] lg:-right-[3.8%] lg:w-[13.8vw] lg:h-[22.5dvh] lg:max-w-[199px] lg:max-h-[200px] lg:opacity-100 lg:blur-[250px] xl:blur-[300px]" />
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
