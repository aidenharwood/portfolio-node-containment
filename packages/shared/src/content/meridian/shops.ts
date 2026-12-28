import type { ShopDefinition } from '../../economy/shop.ts';
import { HOTPOT } from './hotpot.ts';
import { DELICATES, GOOD_DOG, ONE_PLACE_EXTRA, SOMEBODY_ELSES_DREAM, THE_LATE_MR_HALDEN, THIRTEEN_LEFT_SHOES } from './places.ts';
import { NIGHT_PATCH } from './quests/delicates.ts';
import { SECOND_COAT } from './secondCoat.ts';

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

export const MERIDIAN_SHOPS: readonly ShopDefinition[] = [
  buying(
    sells('rig-lab', 'Bo’s Rig Lab', 'I buy scrap. I sell spares. I draw the line at spare heads.', [
      ['scrap-shock-baton', 30],
      ['scrap-monoblade', 45],
      ['scrap-vibroknife', 45],
      ['scrap-shock-lance', 60],
      ['scrap-power-hammer', 60],
      ['scrap-coil-pistol', 40],
      ['scrap-needler', 45],
      ['scrap-pulse-carbine', 60],
      ['scrap-scattergun', 60],
      ['scrap-psi-focus', 40],
      ['scrap-helmet', 40],
      ['scrap-carapace', 70],
      ['scav-hood', 30],
      ['static-crown', 40],
      ['ferro-shock-baton', 150, GOOD_DOG],
      ['ferro-coil-pistol', 240, GOOD_DOG],
      ['ferro-psi-focus', 240, GOOD_DOG],
    ]),
  ),
  buying(
    sells('square-outfitters', 'Perl’s Outfitting', 'Plate, jacket or coat. Trouser legs are extra if you need more than two.', [
      ['scrap-helmet', 40],
      ['scrap-carapace', 70],
      ['scrap-legguards', 55],
      ['scrap-mag-boots', 24],
      ['scrap-harness', 70],
      ['scrap-buckler', 45],
      ['scav-hood', 45],
      ['scav-jacket', 85],
      ['scav-fatigues', 70],
      ['scav-treads', 24],
      ['scav-rig', 85],
      ['static-crown', 45],
      ['static-longcoat', 85],
      ['static-leggings', 70],
      ['static-boots', 36],
      [SECOND_COAT.id, 120, THE_LATE_MR_HALDEN],
    ]),
    ['equipment'],
  ),
  sells('pin-optics', 'PIN · Ro’s optics', 'One careful owner. Keep dry for 24 hours.', [['steady-pin', 32], ['scrap-spotter-drone', 45], ['copper-wire', 9]]),
  sells('loop-audio', 'LOOP · Jax’s implants', 'Cash only. No serials. No voices.', [['quiet-loop', 32], ['scrap-plating', 11]]),
  sells('night-doses', 'Night dispensary', 'Night stock requires clearance from Bed 08.', [['greens-poultice', 12], ['wake-strip', 18, SOMEBODY_ELSES_DREAM], ['grip-tincture', 26, SOMEBODY_ELSES_DREAM]]),
  sells('eel-express', 'Eel Express', 'Six scrip raw. Take it to the cooker by Uma.', [['basin-eel', 6], ['day-old-loaf', 2], ['noodle-bowl', 15], ['smoked-eel', 8]]),
  sells('night-cup', 'Night Cup', 'One bowl per seat. Car zero gets two.', [['noodle-bowl', 15], ['smoked-eel', 9], [HOTPOT.id, 20, ONE_PLACE_EXTRA], ['eel-pie', 34, ONE_PLACE_EXTRA]]),
  buying(sells('bolt-exchange', 'Bolt Exchange', 'Feed scrap into the blue slot. Keep your sleeves clear.', [['scrap-metal', 4], ['scrap-plating', 10], ['copper-wire', 8], ['rag-bundle', 4]]), ['material']),
  { ...sells('patch-counter', 'Patch Works', 'Feed in rag bundles. Every second sleeve goes to the clinic.', [['copper-wire', 2], ['scrap-plating', 3], [NIGHT_PATCH.id, 2, DELICATES]]), currency: { itemId: 'rag-bundle', label: 'rag bundles' } },
  sells('dose-bank', 'Dose Dispenser', 'Report any second heartbeat to MCorp.', [['greens-poultice', 14], ['grip-tincture', 34]]),
  sells('med-kiosk', 'MED · Trauma Kiosk', 'Scan either wrist. If they disagree, call Dr Nia.', [['greens-poultice', 12], ['hand-leaf-cutting', 9], ['grip-tincture', 30]]),
  buying(sells('street-supplies', 'Tram Surplus', 'Last night’s freight, priced to clear.', [['rag-bundle', 4], ['scrap-metal', 4], ['day-old-loaf', 2]])),
  sells('quick-rations', 'Quick Rations', 'Exact change returned in the event of a breach.', [['smoked-eel', 9], ['noodle-bowl', 16], ['greens-poultice', 14, THIRTEEN_LEFT_SHOES]]),
  sells('reception-window', 'Cash office', 'Loaves, mostly. It’s the principle of the thing.', [['day-old-loaf', 2], ['smoked-eel', 9]]),
];
