import SeoHead from "../components/common/SeoHead.jsx";
import OrderDeliveryInfo from "../components/common/OrderDeliveryInfo.jsx";

function ContactPage() {
        return (
                <>
                        <SeoHead
				description="Rendelj termelői mézet telefonon (+36 30 252 8741) egész héten! Személyes átvétel csütörtökön és szombaton a karcagi piacon, vasárnap a mezőtúri piacon, valamint heti budapesti kiszállítással."
				path="/kapcsolat"
				title="Kapcsolat, rendelés és piaci átvétel — Karcagi Méz"
			/>
			<section className="flex flex-col gap-6 min-h-[min(650px,calc(100svh-84px))] items-center justify-center px-6 py-24 max-[680px]:min-h-[calc(100svh-150px)] max-[680px]:px-4 max-[680px]:py-16">
                                <div className="w-full max-w-[980px] text-center">
                                        <p className="mb-5 mt-8 text-base font-semibold text-system-grey-600 max-[680px]:mt-7 max-[680px]:text-sm">
                                                Rendelés leadása ezen a telefonszámon lehetséges:
                                        </p>
                                        <a
                                                className="block font-serif text-[clamp(1rem,12vw,5.5rem)] leading-none tracking-[-0.06em] text-white no-underline transition-colors whitespace-nowrap"
                                                href="tel:+36302528741"
                                        >
                                                +36 30 252 8741
                                        </a>
                                        <div className="mx-auto mt-10 flex items-start justify-center gap-14 text-left text-base text-system-grey-600 max-[680px]:mt-8 max-[680px]:flex-col max-[680px]:items-center max-[680px]:gap-5 max-[680px]:text-center">
                                                <p className="m-0">5300 Karcag, Kazinczy u. 2/A.</p>
                                                <a className="m-0" href="mailto:karcagimez@gmail.com">
                                                        karcagimez@gmail.com
                                                </a>
                                        </div>
                                </div>
                                <OrderDeliveryInfo variant="cards" />
                        </section>
                </>
        );
}

export default ContactPage;
