// Startdata: premiumskor med marknadspris, vårt pris och leverantörens inköpspris.
// Affärslogiken bygger på dropship: vi lagerför inte, utan beställer hos leverantör
// först när kundens order kommer in. ourPrice ligger under marketPrice (kundens vinst)
// men över supplierCost (vår marginal).
export const products = [
  {
    id: 'air-jordan-1-chicago',
    brand: 'Nike',
    model: 'Air Jordan 1 Retro High OG "Chicago"',
    sku: 'DZ5485-612',
    image: '👟',
    accent: '#c8102e',
    marketPrice: 4200,
    ourPrice: 3290,
    supplierCost: 2450,
    sizes: [40, 41, 42, 43, 44, 45],
    description: 'Den ikoniska Chicago-färgställningen. Premiumläder, klassisk silhuett.',
    leadTimeDays: 7
  },
  {
    id: 'yeezy-350-zebra',
    brand: 'adidas',
    model: 'Yeezy Boost 350 V2 "Zebra"',
    sku: 'CP9654',
    image: '🦓',
    accent: '#111111',
    marketPrice: 3800,
    ourPrice: 2990,
    supplierCost: 2150,
    sizes: [39, 40, 41, 42, 43, 44],
    description: 'Primeknit-ovandel med Boost-mellansula. Eftertraktad zebra-design.',
    leadTimeDays: 8
  },
  {
    id: 'nb-990v5-grey',
    brand: 'New Balance',
    model: '990v5 Made in USA "Grey"',
    sku: 'M990GL5',
    image: '🩶',
    accent: '#7d7d7d',
    marketPrice: 2600,
    ourPrice: 1990,
    supplierCost: 1480,
    sizes: [41, 42, 43, 44, 45, 46],
    description: 'Tillverkad i USA. Mockaläder, ENCAP-dämpning och tidlös gråskala.',
    leadTimeDays: 6
  },
  {
    id: 'dunk-low-panda',
    brand: 'Nike',
    model: 'Dunk Low Retro "Panda"',
    sku: 'DD1391-100',
    image: '🐼',
    accent: '#1d1d1d',
    marketPrice: 2400,
    ourPrice: 1790,
    supplierCost: 1290,
    sizes: [38, 39, 40, 41, 42, 43, 44],
    description: 'Svartvit klassiker som matchar allt. Slät läderovandel.',
    leadTimeDays: 5
  },
  {
    id: 'sl-72-suede',
    brand: 'adidas',
    model: 'SL 72 RS "OG Suede"',
    sku: 'IG2133',
    image: '🟦',
    accent: '#2a6df4',
    marketPrice: 1700,
    ourPrice: 1290,
    supplierCost: 940,
    sizes: [39, 40, 41, 42, 43, 44, 45],
    description: 'Retro löparsilhuett från 70-talet i mjuk mocka.',
    leadTimeDays: 6
  },
  {
    id: 'asics-gel-kayano-14',
    brand: 'ASICS',
    model: 'GEL-Kayano 14 "Cream Black"',
    sku: '1201A019',
    image: '⚪',
    accent: '#b0a08a',
    marketPrice: 2100,
    ourPrice: 1590,
    supplierCost: 1150,
    sizes: [40, 41, 42, 43, 44, 45],
    description: 'Y2K-favorit med GEL-dämpning och metalliska detaljer.',
    leadTimeDays: 7
  }
];
