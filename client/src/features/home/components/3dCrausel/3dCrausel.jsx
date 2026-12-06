import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { formatPrice, getImageUrl } from "../../../../services/api.js";
import Formation from "./formation.jsx";

export function ThreeDCarousel({ works = [] }) {
	const navigate = useNavigate();
	const formattedWorks = useMemo(() => {
		return works.filter((item) => item.heroImage).map((item, idx) => ({
			description: item.desc?.trim() || "",
			image: getImageUrl(item.heroImage),
			name: item.name || item.title || `Méz ${idx + 1}`,
			prices: [
				item.price500g != null && {
					label: "500 g",
					value: formatPrice(item.price500g),
				},
				item.price1kg != null && {
					label: "1 kg",
					value: formatPrice(item.price1kg),
				},
			].filter(Boolean),
			slug: item.slug,
			themeColor: item.themeColor || null,
		}));
	}, [works]);

	if (formattedWorks.length === 0) return null;

	return (
		<div className="relative mx-auto aspect-[4/5] min-h-[360px] w-full max-w-[1200px] max-h-[500px] max-[680px]:aspect-auto max-[680px]:mt-6 max-[680px]:h-[120px] max-[680px]:min-h-0 max-[680px]:max-h-none md:aspect-[16/10] md:min-h-[420px] md:max-h-[560px]">
			<Formation
				works={formattedWorks}
				onCardClick={(slug) => navigate(`/termek/${encodeURIComponent(slug)}`)}
			/>
		</div>
	);
}

export default ThreeDCarousel;
