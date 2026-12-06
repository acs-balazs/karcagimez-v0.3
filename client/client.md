    tabler icons
    nodemo in dev version

    client/src/
    ├── components/           sokszor hasznalos elemek
    │   ├── ui/
    │   │   ├── Button/
    │   │   │   ├── Button.jsx
    │   │   │   └── Button.css   ( vagy Button.module.css )
    │   │   ├── Input/
    │   │   └── Card/
    │   └── layout/           komplikaltabb genyok ( pl. navbar, footer )
    │
    ├── context/              globalis adatok ( pl. kosar tartalma, admin bejelentkezes )
    │   ├── CartContext.jsx
    │   └── AuthContext.jsx
    │
    ├── services/             url-ek egy helyen, nem kell a hookba irni mindet
    │   └── api.js
    │
    ├── features/
    │   ├── admin/
    │   │   ├── components/
    │   │   │   ├── ProductForm.jsx
    │   │   │   └── AdminSidebar.jsx
    │   │   ├── hooks/        crud szarok, a frontend backendje ( pl. useProductCrud )
    │   │   │   └── useProductCrud.js
    │   │   └── ProductManagePage.jsx
    │   │
    │   ├── products/
    │   │   ├── components/
    │   │   │   ├── ProductCard.jsx
    │   │   │   └── ProductGrid.jsx
    │   │   ├── hooks/        a hook csak hivja a service-t
    │   │   │   ├── useFetchProducts.js
    │   │   │   ├── useCartActions.js
    │   │   │   └── useProductFilters.js
    │   │   └── ProductListPage.jsx
    │   │
    │   └── catalog/
    │
    ├── pages/                oldalak amiket a router betolt
    │   ├── AdminPage.jsx
    │   ├── ShopPage.jsx
    │   ├── StoryPage.jsx
    │   └── HomePage.jsx
    │
    ├── App.jsx               itt vannak az utvonalak ( react-router )
    └── main.jsx              ez inditja el az egesz react appot


    FELADATOK:
    ✔ Amikor átváltok egy másik oldalra akkor az oldal tetejére dobbjon mint más normális weboldalaknál, szerintem valami véletlenül el lett kódolva és emiatt van ez a bug kérlek keresd meg a hiba forrását és azt javítsd, ne hard kódold bele azt hogy mindig dobjon az oldal elejére
    - keresd meg hogy mivel lehetne optimalizálni, gyorsabbá tenni a weboldal, leegyszerűsíteni a bonyolult sorokat, de csak írd le nekem az ötleteidet kódban ne változtass semmit

    - HomePage hero section
        ✔ igazítás egy gépes screenbe beleférjen minden
            ✔ megcsinálni hogy a crausel a szöveg körül legyen
        ✔ mobil verzió is jól nézzen ki
        ✔ háttérbe rakni a régi félköríves alapot
        ✔ Tooltip
            - telefonos képernyő szélességen, illetve telefonon megnyitva a weboldalt ha ráviszem az egeret bármelyik mézre a 3dcrauselban akkor rajta marad az egéren a tooltip és miután elviszem az egeret róla sem tűnik el a tooltip / telefonon nem tűnik el a tooltip miután tovább görgeten vagy másra koppintok
            ✔ javítani hogy sose tudjon kilógni a képernyőből
            ✔ jól nézzen ki
            ✔ telefonon mivel nincs hover így második kattíntásra vigyen a mézhez
            ✔ legyen megcsinálva hogy egyértelmű legyen hogy a mézhez visz első vagy második kattintásra
    - Termékek oldal
        ✔ a fények széle le van vágva a sectionok szélénél
        - redesign folytatása Figma ötletek alapján
        - mobil verzió is jól nézzen ki
    ✔ Footer redesign
    ✔ Kapcsolat oldal hozzáadása
    - SEO
    - Navbar
        ✔ resize közben frissítse a sárga hover kocka helyzetét, mert lefagy


    ---
    - Admin oldal (ez nem olyan fontos még)
        - teljes redesign
    - Homepage section-ök hozzáadása (ez sem olyan fontos még)
        - méhészetem története röviden + számok
        - kiemelt méz
        - idézet pár infóval
        (amikor lesz történetem oldal: történetem elkezdése)


    ezt ne felejtsem:
    Ehhez egy "komplexebb" megoldásra lenne szükség, át kéne alakítani az adat struktúrát, hozzáadni minden mézhez egy színt amit mindig a főoldalhoz hozzárendelt kép átlagszínáből számol vagy ha olyan nincs akkor a termékeink oldalon megjelenő képből vagy ha olyan sincs akkor a sima képek közül az első képből, ez az adat egy hex kód lesz, ami az admin oldalra is bekerül, ezt be lehet állítani (módosítani) kézzel is, de amikor bekerül egy kép a főoldalhoz rendelt kép mezőbe akkor számolódik ki ez a hex kód, illetve akkor is újra számolódik ha nincs megadva semmi a főoldalhoz renderelt kép mezőbe de bekerül egy kép a termékeink oldalhoz tartozó kép mezőbe.



    1. jöhet, jó ötlet illetve hozzá lehet adni hogy desktopon egyáltalán nem is kell neki számolnia csak mobilon
    2. jöhet, de erre emlékeztess hogy teszteljem le mert lehet hogy problémákat okoz majd  a UX-ben
    3. jöhet a javítás
    4. ez a javítás nem kell, maradjon itt maradjon blur
    5. nagyon jó ötlet jöhet ez a javítás is de ezzel kapcsolatosan is emlékeztess hogy teszteljem le nem-e ront a UX-en
    6. jó ötlet jöhet ez a javítás is
