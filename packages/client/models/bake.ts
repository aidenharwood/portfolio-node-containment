import { ArchiveWriter } from '../src/cache/archive.ts';
import { CONFIG, TEXTURE_IMAGE, type PropLook } from '../src/cache/records.ts';
import { encode } from '../src/cache/schema.ts';
import { encodeModel } from '../src/lowpoly/codec.ts';
import { ITEM_MODELS } from '../src/lowpoly/items/shapes.ts';
import { PROPS } from '../src/lowpoly/props/index.ts';
import { propGlow, propHeight } from '../src/lowpoly/props/outline.ts';
import { FONT } from '../src/lowpoly/signage.ts';
import { SURFACES } from '../src/lowpoly/surfaces.ts';
import { isLevelled } from '../src/lowpoly/textureIds.ts';
import { paintSprite } from '../src/lowpoly/textures.ts';
import { bakeCreatures } from './creatures.ts';
import { bakePeople } from './people.ts';
import { PIECES } from './pieces.ts';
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

function bakeTextures(archive: ArchiveWriter): void {
  for (const recipe of SURFACES) {
    const { ramp, levels, heights } = paintSprite(recipe);
    const image = { tilesPerRepeat: recipe.tilesPerRepeat, scroll: recipe.scroll ?? null, ramp, levels, heights };
    const layer = archive.add('textures', recipe.name, encode(TEXTURE_IMAGE, image));
    if (layer !== recipe.id) throw new Error(`the texture "${recipe.name}" is layer ${layer}, but its id is ${recipe.id}`);
    if (isLevelled(layer) !== (recipe.mean !== undefined)) throw new Error(`the texture "${recipe.name}" is on the wrong side of the levelled ones`);
  }
}

export function bakeCache(): Uint8Array {
  const archive = new ArchiveWriter();
  const shelf = new ModelShelf(archive);
  bakeTextures(archive);
  archive.add('config', 'props', encode(CONFIG.props, bakeProps(shelf)));
  bakePeople(archive, shelf);
  bakeCreatures(archive, shelf);
  for (const [name, build] of PIECES) archive.add('models', `piece/${name}`, encodeModel(build()));
  archive.add('config', 'font', encode(CONFIG.font, FONT));
  for (const [icon, build] of ITEM_MODELS) archive.add('models', `item/${icon}`, encodeModel(build()));
  return archive.finish();
}
