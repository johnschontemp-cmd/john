# Sulan 👟

**Beställningsplattform för premiumskor med dropship-modell.**

Kunden beställer dyra skor hos oss. När beställningen kommer in lägger vi en
inköpsorder hos vår leverantör – vi håller alltså inget eget lager. Eftersom vi
slipper lagerkostnad och påslagskedjor kan vårt pris ligga **under marknadspriset**,
samtidigt som vi behåller en marginal mot leverantörens inköpspris.

> Den förbättrade produktprompten bakom plattformen finns i [`PROMPT.md`](./PROMPT.md).

## Kom igång

Inga beroenden att installera – bara Node.js (v20+).

```bash
node server.js
```

Öppna sedan:

- **Butik (kund):** http://localhost:3000/
- **Admin (operatör):** http://localhost:3000/admin.html — token: `sulan-admin`

Sätt egen port/token vid behov:

```bash
PORT=8080 ADMIN_TOKEN=hemligt node server.js
```

## Så funkar flödet

1. **Kund** bläddrar i utbudet, ser marknadspris vs vårt pris (och besparingen),
   väljer storlek och lägger en beställning. Får ett ordernummer.
2. **Order** sparas med status `NY` och med prislås (priserna fryses på ordern).
3. **Admin** ser den nya beställningen, lägger en inköpsorder hos leverantören och
   klickar **Beställd hos leverantör**.
4. Ordern flyttas vidare: `SKICKAD` → `LEVERERAD`. (Kan även `AVBRUTEN`.)

Admin ser inköpspris, försäljningspris och **marginal** per order samt nyckeltal
(att beställa, aktiva ordrar, omsättning, marginal). Kunden ser aldrig
inköpspris eller marginal.

## Arkitektur

| Del | Teknik |
|-----|--------|
| Backend | Node.js inbyggda `http` (noll externa beroenden) |
| Lagring | JSON-fil (`data/db.json`, skapas automatiskt) |
| Frontend | Vanilla HTML/CSS/JS |
| API | REST under `/api/*`, admin skyddas med Bearer-token |

```
server.js            HTTP-server, API och statiska filer
data/seed.js         Startsortiment (priser & inköpspris)
public/index.html    Butiken
public/admin.html    Admin-panelen
public/js/app.js     Butikslogik (varukorg, kassa)
public/js/admin.js   Adminlogik (orderflöde)
```

## API i korthet

| Metod | Endpoint | Behörighet |
|-------|----------|-----------|
| GET | `/api/products` | Publik |
| GET | `/api/products/:id` | Publik |
| POST | `/api/orders` | Publik (lägg beställning) |
| GET | `/api/orders/:id` | Publik (spåra order) |
| GET | `/api/admin/orders` | Admin |
| GET | `/api/admin/stats` | Admin |
| PATCH | `/api/admin/orders/:id` | Admin (byt status) |

## Inte med i denna MVP

Riktig betalning (Stripe/Klarna), e-postnotiser, automatisk inköpsorder mot
leverantörs-API, fraktspårning, returer, kundkonton och äkthetsverifiering.
Detta är en demo – `ADMIN_TOKEN` och avsaknad av betalning ska bytas/byggas ut
innan skarp drift.
