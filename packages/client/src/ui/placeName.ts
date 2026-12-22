export interface PlaceName {
  readonly building: string | null;
  readonly name: string;
}

const JOIN = ' · ';

export function placeName(full: string): PlaceName {
  const at = full.indexOf(JOIN);
  return at < 0 ? { building: null, name: full } : { building: full.slice(0, at), name: full.slice(at + JOIN.length) };
}
