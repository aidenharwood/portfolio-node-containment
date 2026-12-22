import { ArchiveWriter } from '../src/cache/archive.ts';
import { PROPS as PROP_RECORDS, type PropLook } from '../src/cache/records.ts';
import { encode } from '../src/cache/schema.ts';
import { PROPS } from '../src/lowpoly/props/index.ts';
import { propGlow, propHeight } from '../src/lowpoly/props/outline.ts';
import { ModelShelf } from './shelf.ts';

const PROP_VARIANTS = 8;

function bakeProps(shelf: ModelShelf) {
  return Object.entries(PROPS).map(([name, design]) => {
    const looks: PropLook[] = [];
    const seen = new Map<string, number>();
    const variants = Array.from({ length: PROP_VARIANTS }, (_, variant) => {
      const built = design(variant);
      const label = `prop/${name}/${variant}`;
      const look: PropLook = {
        base: shelf.put(label, built.base),
        parts: built.parts.map(({ model, at, motion }, index) => ({ model: shelf.put(`${label}/part ${index}`, model), at, motion })),
        height: propHeight(built),
        glow: propGlow(built),
      };
      const mark = JSON.stringify(look);
      const known = seen.get(mark);
      if (known !== undefined) return known;
      seen.set(mark, looks.length);
      return looks.push(look) - 1;
    });
    return { name, looks, variants };
  });
}

export function bakeCache(): Uint8Array {
  const archive = new ArchiveWriter();
  const shelf = new ModelShelf(archive);
  archive.add('config', 'props', encode(PROP_RECORDS, bakeProps(shelf)));
  return archive.finish();
}
