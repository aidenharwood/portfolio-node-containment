import type { ShopDefinition } from '../../economy/shop.ts';
import { HOTPOT } from './hotpot.ts';
import { LAST_PASSENGER, LONG_BLINK, LOST_IN_THE_WASH, UNIT_THIRTEEN } from './places.ts';
import { NIGHT_PATCH } from './quests/rinseRow.ts';

type Listing = readonly [itemId: string, price: number, afterQuest?: string];

const sells = (id: string, name: string, greeting: string, listings: readonly Listing[]): ShopDefinition => ({
  id,
  name,
  greeting,
  listings: listings.map(([itemId, price, afterQuest]) => ({ itemId, price, ...(afterQuest ? { afterQuest } : {}) })),
  buysCategories: [],
  sellRate: 0,
});

const buying = (shop: ShopDefinition, buysCategories: ShopDefinition['buysCategories'] = ['material', 'consumable', 'equipment']): ShopDefinition => ({ ...shop, buysCategories, sellRate: 0.5 });

const CONTRACTS_OFFICE: ShopDefinition = {
  ...sells('contracts-office', 'Contracts Office', 'Commendations only. Scrip is for people who do not finish their contracts.', [
    ['noodle-bowl', 1],
    ['culvert-trace', 1],
    ['ferro-plating', 2],
    ['ballistic-cloth', 2],
    ['grip-tincture', 2],
    ['reed-tonic', 3],
    ['heavy-scrap', 2],
    ['amber-trace', 2],
    ['plasteel-plating', 4],
    ['hull-plate', 4],
    ['duralloy-plating', 6],
    ['hull-trace', 4],
    ['tide-polymer', 5],
    ['red-trace', 6],
    ['red-mesh', 8],
    ['sinter-plating', 10],
    ['vault-trace', 10],
    ['bloom-silk', 14],
    ['vault-glass-plating', 18],
  ]),
  currency: { itemId: 'directorate-commendation', label: 'commendations' },
};

export const MERIDIAN_SHOPS: readonly ShopDefinition[] = [
  CONTRACTS_OFFICE,
  buying(
    sells('rig-lab', 'Bo’s Rig Lab', 'I buy scrap. I sell spares. I draw the line at spare heads.', [
      ['scrap-shock-baton', 30],
      ['scrap-mono-knife', 35],
      ['scrap-monoblade', 45],
      ['scrap-shock-lance', 60],
      ['scrap-power-hammer', 60],
      ['scrap-coil-pistol', 40],
      ['scrap-pulse-carbine', 60],
      ['scrap-scattergun', 60],
      ['scrap-psi-focus', 40],
      ['scrap-orbit-core', 50],
      ['scrap-helmet', 40],
      ['scrap-carapace', 70],
      ['scav-hood', 30],
      ['static-crown', 40],
    ]),
  ),
  buying(
    sells('square-outfitters', 'Perl’s Outfitting', 'Plate, jacket or coat. Trouser legs are extra if you need more than two.', [
      ['scrap-helmet', 40],
      ['scrap-carapace', 70],
      ['scrap-legguards', 55],
      ['scrap-mag-boots', 24],
      ['scrap-pauldrons', 45],
      ['scav-hood', 45],
      ['scav-jacket', 85],
      ['scav-fatigues', 70],
      ['scav-treads', 24],
      ['scav-spaulders', 55],
      ['static-crown', 45],
      ['static-longcoat', 85],
      ['static-leggings', 70],
      ['static-boots', 36],
      ['static-mantlets', 55],
    ]),
    ['equipment'],
  ),
  sells('pin-optics', 'PIN · Ro’s optics', 'One careful owner. Keep dry for 24 hours.', [['steady-pin', 32], ['copper-wire', 9]]),
  sells('loop-audio', 'LOOP · Jax’s implants', 'Cash only. No serials. No voices.', [['quiet-loop', 32], ['scrap-plating', 11]]),
  sells('night-doses', 'Night dispensary', 'Night stock requires clearance from Bed 08.', [['greens-poultice', 12], ['wake-strip', 18, LONG_BLINK], ['grip-tincture', 26, LONG_BLINK]]),
  sells('eel-express', 'Eel Express', 'Six scrip raw. Take it to the cooker by Uma.', [['basin-eel', 6], ['day-old-loaf', 2], ['noodle-bowl', 15], ['smoked-eel', 8, UNIT_THIRTEEN]]),
  sells('night-cup', 'Night Cup', 'One bowl per seat. Car zero gets two.', [['noodle-bowl', 15], ['smoked-eel', 9], [HOTPOT.id, 20, LAST_PASSENGER]]),
  buying(sells('bolt-exchange', 'Bolt Exchange', 'Feed scrap into the blue slot. Keep your sleeves clear.', [['scrap-metal', 4], ['scrap-plating', 10], ['copper-wire', 8], ['rag-bundle', 4]]), ['material']),
  { ...sells('patch-counter', 'Patch Works', 'Feed in rag bundles. Every second sleeve goes to the clinic.', [['copper-wire', 2], ['scrap-plating', 3], [NIGHT_PATCH.id, 2, LOST_IN_THE_WASH]]), currency: { itemId: 'rag-bundle', label: 'rag bundles' } },
  sells('dose-bank', 'Dose Dispenser', 'Report any second heartbeat to MCorp.', [['greens-poultice', 14], ['grip-tincture', 34, UNIT_THIRTEEN]]),
  sells('med-kiosk', 'MED · Trauma Kiosk', 'Scan either wrist. If they disagree, call Dr Nia.', [['greens-poultice', 12], ['hand-leaf-cutting', 9], ['grip-tincture', 30]]),
  buying(sells('street-supplies', 'Tram Surplus', 'Last night’s freight, priced to clear.', [['rag-bundle', 4], ['scrap-metal', 4], ['day-old-loaf', 2]])),
  sells('quick-rations', 'Quick Rations', 'Exact change returned in the event of a breach.', [['smoked-eel', 9], ['noodle-bowl', 16]]),
];
