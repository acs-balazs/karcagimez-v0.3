    // adatbazis

    ┌─────────────────────────┐           ┌─────────────────────────┐
    │         ADMINS          │           │        PRODUCTS         │
    ├─────────────────────────┤           ├─────────────────────────┤
    │ id            INTEGER PK│           │ id             TEXT PK  │
    │ username      TEXT      │           │ name           TEXT     │
    │ password_hash TEXT      │           │ desc           TEXT     │
    │ created_at    DATETIME  │           │ price1kg       INTEGER  │
    └─────────────────────────┘           │ price500g      INTEGER  │
                                          │ createdAt      DATETIME │
                                          └────────────┬────────────┘
                                                       │ 1:N
                                          ┌────────────┴────────────┐
                                          │      PRODUCTIMAGE       │
                                          ├─────────────────────────┤
                                          │ id            TEXT PK   │
                                          │ productId     TEXT FK   │
                                          │ url           TEXT      │
                                          │ alt           TEXT      │
                                          │ orderIndex    INTEGER   │
                                          │ isHero        BOOLEAN   │
                                          └─────────────────────────┘
    //




    // API

    GET /api/products ( osszes termek lekerese )

    GET /api/products/:id ( konkret termek lekerese )

    A termekmuveletek images tombje rendezett kepobjektumokat fogad
    ({ url, alt, isHero }); egy kep jelolheto meg fokepe Hero-kent.

    POST /api/admin/login

    POST /api/products ( termek feltoltes - csak adminnak )

    PUT /api/products/:id ( termek modositas - csak adminnak)

    DELETE /api/products/:id ( termek torles - csak adminnak )
    //




    server/
    ├── data/                 ( most data helyett prisma mappa )
    │   └── database.db
    │
    ├── uploads/
    │       ( termekfotok )
    │
    ├── src/
    │   ├── config/
    │   │   ├── db.js
    │   │   └── multer.js
    │   ├── middlewares/
    │   │   └── auth.js
    │   │
    │   ├── routes/
    │   │   ├── productRoutes.js
    │   │   └── adminRoutes.js
    │   │
    │   ├── controllers/
    │   │   ├── productController.js
    │   │   └── adminController.js
    │   │
    │   └── app.js
    │
    ├── server.js
    ├── package.json
    └── .gitignore


## Történet adatbázisba költöztetése

A backend a `data/prisma/database.db` adatbázisfájlt használja, a Prisma-séma és -migrációk pedig az image-ben maradnak, így minden induláskor lefuthat a `prisma migrate deploy`. Csak az adatbázisfájlt csatold be a konténerbe; a teljes `/app/prisma` könyvtár becsatolása elrejtené az image migrációit. A Prisma Client az image építésekor készül a `server/prisma/schema.prisma` alapján, ezért sémamódosítás után újra kell építeni a backend image-et. A történet kizárólag az adatbázisból érkezik, az admin felületen szerkeszthető.

Az új történet API olvasási végpontja `GET /api/story`; minden év-, blokk- és képmódosító végpont admin JWT-t igényel. A képfeltöltés `POST /images` szintén hitelesített, JPEG/PNG/WebP formátumot és legfeljebb 25 MB-ot fogad.

## Termékképek

Egy termékhez legfeljebb 30 kép tartozhat. A `orderIndex` mező határozza meg a termékoldali galéria sorrendjét, az `isHero` mező pedig a főoldali carouselben használt képet. A régi, egyetlen `Products.image` értéket a bevezető migráció `ProductImage` rekordként őrzi meg, és Hero képként jelöli.
