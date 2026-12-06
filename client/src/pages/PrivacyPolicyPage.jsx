import SeoHead from "../components/common/SeoHead.jsx";
const Section = ({ number, title, children }) => (
	<section className="space-y-5">
		<h2 className="border-b border-system-grey-200/60 pb-3 text-xl font-bold text-primary-300 sm:text-2xl">
			{number && `${number}. `}
			{title}
		</h2>
		<div className="space-y-4 text-sm leading-8 text-system-grey-700 sm:text-base">
			{children}
		</div>
	</section>
);

const Subheading = ({ children }) => (
	<strong className="font-semibold text-primary-300">{children}</strong>
);

function PrivacyPolicyPage() {
	return (
		<>
			<SeoHead
				description="A Karcagi Méz weboldal adatkezelési és adatvédelmi tájékoztatója."
				path="/adatvedelmi-tajekoztato"
				title="Adatkezelési tájékoztató — Karcagi Méz"
			/>
			<div className="mx-auto w-[min(960px,calc(100%-32px))] py-12 sm:py-16 lg:py-24">
			<header className="mb-12 space-y-4 text-center sm:mb-16">
				<p className="text-xs font-semibold uppercase tracking-[0.24em] text-primary-400">
					Jogi tájékoztató
				</p>
				<h1 className="font-sans text-3xl font-bold tracking-tight text-system-white-100 sm:text-5xl">
					Adatkezelési tájékoztató
				</h1>
				<p className="text-sm text-system-grey-600">
					Utolsó frissítés: 2026. december 5.
				</p>
			</header>

			<article className="space-y-12 rounded-[2rem] border border-system-grey-200/60 bg-[#1c1b18]/95 p-6 shadow-2xl sm:space-y-16 sm:p-10 lg:p-14">
				<Section number="I" title="Az adatkezelő">
					<p>
						<Subheading>Név:</Subheading> Nagy Attila Csaba, őstermelő
						<br />
						<Subheading>Székhely:</Subheading> 5300 Karcag, Kazinczy utca 2/A
						<br />
						<Subheading>Weboldal:</Subheading> karcagimez.hu
						<br />
						<Subheading>Telefon:</Subheading>{" "}
						<a className="underline underline-offset-4" href="tel:+36302528741">
							+36 30 252 8741
						</a>
						<br />
						<Subheading>E-mail:</Subheading>{" "}
						<a
							className="underline underline-offset-4"
							href="mailto:karcagimez@gmail.com"
						>
							karcagimez@gmail.com
						</a>
					</p>
					<p>
						Adatvédelmi kérés vagy panasz a fenti e-mail-címen, illetve postai
						úton a székhely címére küldhető. A kérelmekre indokolatlan
						késedelem nélkül, legfeljebb egy hónapon belül válaszolunk; összetett
						ügyben a jogszabály szerinti hosszabbításról külön tájékoztatást
						adunk.
					</p>
				</Section>

				<Section number="II" title="Milyen adatokat kezel a weboldal?">
					<p>
						A nyilvános oldal termék- és tájékoztató tartalmat jelenít meg.
						Az oldalon nincs vásárlási, hírlevél-feliratkozási vagy nyilvános
						regisztrációs űrlap. A telefonos és e-mailes hivatkozások a
						látogató saját alkalmazását nyitják meg; az így kezdeményezett
						kapcsolatfelvétel adatait az adatkezelő a megkeresés megválaszolása
						érdekében kezelheti.
					</p>
					<p>
						A szerver a weboldal biztonságos működtetése és hibakeresés
						érdekében technikai naplóadatokat kezelhet, például az IP-címet, a
						kérés időpontját és útvonalát, a válaszkódot, a hivatkozó oldalt
						és a böngésző azonosító adatait. Ezeket az adatokat incidensek
						kivizsgálására és a szolgáltatás működésének ellenőrzésére lehet
						felhasználni.
					</p>
					<p>
						Az adminisztrációs felület használatakor a rendszer a
						(adminisztrátori) felhasználónevet, a jelszó nem visszafejthető
						hashét és a bejelentkezéshez szükséges tokent kezeli. A token a
						böngésző helyi tárhelyén marad a lejáratáig vagy kijelentkezésig.
					</p>
				</Section>

				<Section number="III" title="Sütik, böngészőtárhely és külső szolgáltatások">
					<p>
						A weboldal nem használ analitikai vagy marketingcélú sütiket. A
						betöltő animáció megjelenítésének jelzésére munkamenet-tárhelyet
						(sessionStorage) használ. Az adminisztrációs felület a
						bejelentkezési tokent a böngésző helyi tárhelyén (localStorage)
						tárolja. Ezek nem HTTP-sütik; a látogató böngészőjében tárolódnak.
					</p>
					<p>
						A weboldal a Google Fonts szolgáltatásból tölti be a betűtípust.
						Ehhez a böngésző közvetlenül kapcsolódik a Google szervereihez, így
						a Google technikai adatokat, például IP-címet és böngészőadatokat
						kaphat. További információ a{" "}
						<a
							className="underline underline-offset-4"
							href="https://policies.google.com/privacy?hl=hu"
							rel="noreferrer"
							target="_blank"
						>
							Google adatvédelmi tájékoztatójában
						</a>{" "}
						olvasható.
					</p>
					<p>
						<Subheading>Tárhelyszolgáltató:</Subheading> BlazeArts Kft.
						(FORPSI), székhely: 1096 Budapest, Thaly Kálmán utca 39. A
						szolgáltató elérhetőségei és cégadatai a{" "}
						<a
							className="underline underline-offset-4"
							href="https://www.forpsi.hu/contacts/"
							rel="noreferrer"
							target="_blank"
						>
							FORPSI kapcsolat oldalán
						</a>
						, adatvédelmi tájékoztatója a{" "}
						<a
							className="underline underline-offset-4"
							href="https://www.forpsi.hu/agreements/ppform_latest/"
							rel="noreferrer"
							target="_blank"
						>
							FORPSI adatvédelmi oldalán
						</a>{" "}
						érhető el. A szolgáltató a tárhelyszolgáltatási szerződés szerint
						adatfeldolgozóként férhet hozzá a tárhelyen kezelt adatokhoz.
						Adatvédelmi elérhetősége:{" "}
						<a
							className="underline underline-offset-4"
							href="mailto:privacy@forpsi.hu"
						>
							privacy@forpsi.hu
						</a>
						.
					</p>
				</Section>

				<Section number="IV" title="Jogalap és megőrzési idő">
					<p>
						A szervernaplók kezelése a weboldal biztonságos működtetéséhez és
						az esetleges visszaélések kivizsgálásához fűződő jogos érdeken
						alapul (GDPR 6. cikk (1) bekezdés f) pont). A megkeresések adatait
						a válaszadáshoz szükséges ideig kezeljük; ha jogszabály hosszabb
						megőrzést ír elő, az adatokat az előírt ideig őrizzük meg.
					</p>
					<p>
						A Google Fonts használatakor a Google saját adatvédelmi
						tájékoztatója irányadó az általa kezelt technikai adatokra.
					</p>
					<p>
						Az adminisztrátori fiók adatait a fiók fennállásáig, a bejelentkezési
						tokent legfeljebb annak lejáratáig kezeljük. Az alkalmazás
						konténereinek Docker-naplóit méretalapú forgatás korlátozza:
						konténerenként legfeljebb 3 darab, egyenként 10 MB-os naplófájl
						marad meg. Ez legfeljebb körülbelül 30 MB, de nem jelent előre
						meghatározott, napokban kifejezett megőrzési időt; a tényleges
						időtartam a naplóforgalomtól függ. A FORPSI saját infrastruktúra-
						naplóinak megőrzési ideje a nyilvános tájékoztatóból nem állapítható
						meg; ezt az üzemeltetőnek a szolgáltatási szerződésben vagy a
						FORPSI ügyfélfiókban ellenőriznie kell, majd a tájékoztatót szükség
						esetén pontosítania.
					</p>
				</Section>

				<Section number="V" title="Az érintettek jogai">
					<p>
						Az érintett a rá vonatkozó személyes adatokhoz hozzáférést,
						helyesbítést, törlést vagy az adatkezelés korlátozását kérheti,
						tiltakozhat a jogos érdeken alapuló adatkezelés ellen, és az
						adatkezelés jogalapjától függően adathordozhatósághoz való jog is
						megilletheti. A törléshez való jog nem korlátlan: jogi kötelezettség
						vagy jogi igény érvényesítése indokolhatja az adatok további
						megőrzését. A kérelmeket az I. pontban megadott elérhetőségeken
						lehet benyújtani.
					</p>
				</Section>

				<Section number="VI" title="Panasz benyújtása">
					<p>
						Az érintett panaszt nyújthat be a Nemzeti Adatvédelmi és
						Információszabadság Hatósághoz (NAIH):
					</p>
					<p>
						Cím: 1055 Budapest, Falk Miksa utca 9–11.
						<br />
						Levelezési cím: 1363 Budapest, Pf. 9.
						<br />
						E-mail:{" "}
						<a
							className="underline underline-offset-4"
							href="mailto:ugyfelszolgalat@naih.hu"
						>
							ugyfelszolgalat@naih.hu
						</a>
						<br />
						Weboldal:{" "}
						<a
							className="underline underline-offset-4"
							href="https://www.naih.hu"
							rel="noreferrer"
							target="_blank"
						>
							naih.hu
						</a>
					</p>
				</Section>

				<footer className="border-t border-system-grey-200/60 pt-8 text-right text-sm italic text-system-grey-600">
					Utolsó frissítés: 2026. december 5.
					<br />
					Nagy Attila Csaba, adatkezelő
				</footer>
			</article>
		</div>
	</>
	);
}

export default PrivacyPolicyPage;
