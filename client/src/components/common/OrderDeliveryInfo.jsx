import {
	IconBuildingStore,
	IconCalendarCheck,
	IconTruckDelivery,
} from "@tabler/icons-react";

const ORDER_DELIVERY_ITEMS = [
	{
		id: "order",
		icon: IconCalendarCheck,
		title: "Rendelés egész héten",
		shortLabel: "Egész héten rendelhető (H–V)",
		description:
			"Rendelésedet a hét minden napján, hétfőtől vasárnapig folyamatosan leadhatod telefonon vagy üzenetben.",
	},
	{
		id: "markets",
		icon: IconBuildingStore,
		title: "Piaci átvétel",
		shortLabel: "Karcagi piac (Cs, Szo) • Mezőtúri piac (V)",
		description:
			"Személyesen átvehető csütörtökön és szombaton a Karcagi piacon, vasárnap pedig a Mezőtúri piacon.",
	},
	{
		id: "budapest",
		icon: IconTruckDelivery,
		title: "Budapesti szállítás",
		shortLabel: "Budapest: heti 1× (egyeztetéssel)",
		description:
			"Budapestre heti egy alkalommal tudom vállalni a kiszállítást, előzetes telefonos egyeztetés alapján.",
	},
];

function OrderDeliveryInfo({ variant = "cards" }) {
	if (variant === "footer") {
		return (
			<ul className="flex flex-col gap-2 text-xs text-system-grey-600">
				{ORDER_DELIVERY_ITEMS.map((item) => {
					const Icon = item.icon;
					return (
						<li className="flex items-start gap-2" key={item.id}>
							<Icon
								aria-hidden="true"
								className="mt-0.5 shrink-0 text-primary-400"
								size={15}
							/>
							<span className="font-medium leading-snug text-primary-400">
								{item.shortLabel}
							</span>
						</li>
					);
				})}
			</ul>
		);
	}

	if (variant === "compact") {
		return (
			<div className="divide-y divide-system-grey-200/40 border-y border-system-grey-200/40">
				{ORDER_DELIVERY_ITEMS.map((item) => {
					const Icon = item.icon;
					return (
						<div
							className="flex items-start gap-3 py-3 text-left"
							key={item.id}
						>
							<Icon
								aria-hidden="true"
								className="mt-0.5 shrink-0 text-primary-400"
								size={18}
							/>
							<div className="min-w-0">
								<p className="m-0 text-xs font-semibold uppercase tracking-wider text-system-white-100">
									{item.title}
								</p>
								<p className="mt-0.5 text-xs leading-relaxed text-system-grey-600 sm:text-sm">
									{item.description}
								</p>
							</div>
						</div>
					);
				})}
			</div>
		);
	}

	return (
		<div className="mt-10 grid w-full max-w-[980px] grid-cols-1 gap-4 text-left md:grid-cols-3">
			{ORDER_DELIVERY_ITEMS.map((item) => {
				const Icon = item.icon;
				return (
					<div
						className="rounded-3xl border border-system-grey-200/40 bg-[#1f1e1a]/95 p-6 transition-colors hover:border-primary-500/35"
						key={item.id}
					>
						<div className="flex items-center gap-2.5 text-primary-400">
							<Icon aria-hidden="true" size={20} stroke={1.9} />
							<h2 className="m-0 text-xs font-semibold uppercase tracking-wider text-system-white-100">
								{item.title}
							</h2>
						</div>
						<p className="mt-3 mb-0 text-sm leading-relaxed text-system-grey-600">
							{item.description}
						</p>
					</div>
				);
			})}
		</div>
	);
}

export default OrderDeliveryInfo;
