# Den förbättrade prompten

Du bad mig först om att göra din idé till "en bra prompt". Här är din ursprungliga
idé omarbetad till en tydlig, komplett produktprompt som går att bygga från.

---

## Ursprunglig idé (din)

> "Jag vill bygga en plattform där personer som vill köpa dyra skor beställer från
> oss. När vi får in beställningen går vi och beställer skorna från vår leverantör
> och säljer dom billigare än vad dom kostar på marknaden."

## Förbättrad prompt

**Bygg en e-handelsplattform för premiumskor som drivs med en dropship-/
beställningsmodell.** Affärsidén: vi håller inget eget lager. Kunden beställer
och betalar hos oss, och först då lägger vi en inköpsorder hos vår leverantör.
Eftersom vi slipper lagerkostnad och mellanhänder kan vårt pris ligga under
marknadspriset, samtidigt som vi behåller en marginal mot leverantörens inköpspris.

**Roller**
1. **Kund** – bläddrar i utbudet, ser marknadspris vs vårt pris och besparingen,
   väljer storlek, lägger en beställning och får ett ordernummer att spåra.
2. **Operatör/Admin** – ser inkommande beställningar i realtid, lägger inköpsorder
   hos leverantör, och flyttar ordern genom statusflödet. Ser inköpspris,
   försäljningspris och marginal – data som är dold för kunden.

**Orderns livscykel**
`NY` → `BESTÄLLD HOS LEVERANTÖR` → `SKICKAD` → `LEVERERAD` (samt `AVBRUTEN`).

**Datamodell (per produkt)**
- Marknadspris (referens, visas överstruket)
- Vårt pris (det kunden betalar – alltid lägre än marknadspris)
- Leverantörens inköpspris (intern, ger marginalen)
- Storlekar, märke, modell, SKU, ledtid

**Krav på MVP**
- Produktkatalog med pris- och besparingsvisning
- Varukorg + kassa med kunduppgifter (utan riktig betalning i demoläget)
- Prislås vid ordertillfället (priser sparas på ordern)
- Admin-vy med statistik (att beställa, aktiva ordrar, omsättning, marginal)
- Tydlig separation: kunden ser aldrig inköpspris/marginal

**Senare/utbyggnad** (inte i MVP)
- Riktig betalning (Stripe/Klarna), e-postnotiser, automatisk inköpsorder/API mot
  leverantör, fraktspårning, retur/återbetalning, kontosystem, äkthetsverifiering.

---

Den här prompten är vad som faktiskt har byggts i detta repo. Se `README.md`
för hur du kör plattformen.
