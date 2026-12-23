export const BUILDING_SIGNS = [
  'tram-west', 'tram-central', 'tram-east',
  'house-key', 'light-bulb', 'pawn-balls', 'pillow', 'shut-eye', 'smoked-eels', 'spanner', 'cat', 'toll-coin', 'test-card',
  'rubber-stamp', 'tool-row', 'work-order', 'padlock', 'market-line', 'stitched-coat', 'place-setting',
  'doorbells', 'signal', 'steel-hand', 'moon-bottle', 'heartbeat', 'paper-plane', 'noodle-bowl', 'wash-drum', 'lost-sock', 'lifebuoy', 'great-bolt',
  'diving-helmet', 'suitcase', 'valve-wheel', 'capsule', 'long-drink', 'ice-block', 'field-glasses',
] as const;

export type BuildingSign = (typeof BUILDING_SIGNS)[number];
