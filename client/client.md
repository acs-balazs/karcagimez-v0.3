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
    ├── services/             a postas, url-ek egy helyen, nem kell a hookba irni mindet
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
    - Amikor átváltok egy másik oldalra akkor az oldal tetejére dobbjon mint más normális weboldalaknál, szerintem valami véletlenül el lett kódolva és emiatt van ez a bug kérlek keresd meg a hiba forrását és azt javítsd, ne hard kódold bele azt hogy mindig dobjon az oldal elejére
    - keresd meg hogy mivel lehetne optimalizálni, gyorsabbá tenni a weboldal, leegyszerűsíteni a bonyolult sorokat, de csak írd le nekem az ötleteidet kódban ne változtass semmit

    - HomePage hero section
        ✔ igazítás egy gépes screenbe beleférjen minden
            ✔ megcsinálni hogy a crausel a szöveg körül legyen
        ✔ mobil verzió is jól nézzen ki
        ✔ háttérbe rakni a régi félköríves alapot
        ✔ Tooltip
            - telefonos képernyő szélessén ha ráviszem az egeret akkor rajta marad az egéren a tooltip és miután elviszem az egeret róla sem tűnik el a tooltip
            ✔ javítani hogy sose tudjon kilógni a képernyőből
            ✔ jól nézzen ki
            ✔ telefonon mivel nincs hover így második kattíntásra vigyen a mézhez
            ✔ legyen megcsinálva hogy egyértelmű legyen hogy a mézhez visz első vagy második kattintásra
    - Termékek oldal
        - a fények széle le van vágva a sectionok szélénél
        - redesign folytatása Figma ötletek alapján
        - mobil verzió is jól nézzen ki
    - Footer redesign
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
