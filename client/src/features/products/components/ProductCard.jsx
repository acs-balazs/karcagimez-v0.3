import { useState } from "react";
import { Link } from "react-router-dom";
import { IconArrowRight } from "@tabler/icons-react";
import Button from "../../../components/ui/Button/Button.jsx";
import { formatPrice, getImageUrl } from "../../../services/api.js";
import "./products.css";

function ProductCard({ product }) {
	const [imgError, setImgError] = useState(false);
	const imageUrl = getImageUrl(product.image);

	return (
		<Link
			className="group relative isolate flex min-h-[430px] flex-col justify-end overflow-hidden rounded-[1.75rem] bg-[#1C1B17] no-underline shadow-[0_14px_34px_-12px_rgba(0,0,0,0.65)] transition-all duration-500 ease-out hover:shadow-[0_22px_48px_-14px_rgba(0,0,0,0.75)] focus-visible:-translate-y-2"
			to={`/termek/${encodeURIComponent(product.slug)}`}
		>
			<div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[1.75rem]">
				{imageUrl && !imgError ? (
					<img
						alt={`${product.name} — termelői fajtaméz Karcagról`}
						className="size-full object-cover transition-transform duration-500 ease-out will-change-transform group-hover:scale-105"
						loading="lazy"
						onError={() => setImgError(true)}
						src={imageUrl}
					/>
				) : (
					<div className="grid size-full place-items-center bg-[#1C1B17] text-center transition-transform duration-500 ease-out group-hover:scale-105">
						<span className="font-serif text-2xl text-primary-300">
							Karcagi Méz
						</span>
					</div>
				)}
			</div>

			<div
				aria-hidden="true"
				className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-[#161512]/90 via-[#161512]/40 via-40% to-transparent transition-opacity duration-500 group-hover:via-[#161512]/65"
			/>

			<div
				aria-hidden="true"
				className="pointer-events-none absolute inset-0 z-30 rounded-[1.75rem] ring-1 ring-inset ring-white/10 transition-colors duration-500 group-hover:ring-primary-400/40"
			/>

			<div className="relative z-20 flex flex-col justify-end p-6">
				<div className="transition-transform duration-500 ease-out group-hover:-translate-y-20 group-focus-visible:-translate-y-20 [@media(hover:none)]:translate-y-0">
					<h3 className="font-serif text-2xl font-normal tracking-tight text-system-white-100 transition-colors duration-300 group-hover:text-primary-300">
						{product.name}
					</h3>
				</div>

				<div className="pointer-events-none absolute inset-x-0 -bottom-24 flex items-end justify-between border-t border-white/15 px-6 pt-3.5 pb-6 opacity-0 transition-all duration-500 ease-out group-hover:pointer-events-auto group-hover:bottom-0 group-hover:opacity-100 group-focus-visible:pointer-events-auto group-focus-visible:bottom-0 group-focus-visible:opacity-100 [@media(hover:none)]:pointer-events-auto [@media(hover:none)]:static [@media(hover:none)]:mt-4 [@media(hover:none)]:px-0 [@media(hover:none)]:pb-0 [@media(hover:none)]:opacity-100">
					<div className="space-y-0.5">
						<div className="font-serif text-lg font-normal leading-tight text-primary-300">
							<span>{formatPrice(product.price500g)}</span>
							<span className="ml-1 text-xs tracking-wider text-system-grey-500">
								/ 500g
							</span>
						</div>
						<div className="font-serif text-lg font-normal leading-tight text-primary-300">
							<span>{formatPrice(product.price1kg)}</span>
							<span className="ml-1 text-xs tracking-wider text-system-grey-500">
								/ 1kg
							</span>
						</div>
					</div>

					<Button
						as="span"
						className="inline-flex shrink-0 items-center gap-1.5"
					>
						<span>Megnézem</span>
						<IconArrowRight
							aria-hidden="true"
							className="transition-transform duration-300 group-hover:translate-x-0.5"
							size={16}
						/>
					</Button>
				</div>
			</div>
		</Link>
	);
}

export default ProductCard;
