import type { CreatureModel } from '@containment/shared';
import { redaction, staticVeil } from './apparitions.ts';
import { scrapMagpie } from './birds.ts';
import type { CreatureDesign } from './kit.ts';
import { monitor, needleTurret, riotFrame, trainingDrone } from './machines.ts';
import { scrapCrawler } from './vermin.ts';

export const BESTIARY: Readonly<Record<CreatureModel, CreatureDesign>> = {
  needleTurret,
  staticVeil,
  riotFrame,
  redaction,
  monitor,
  trainingDrone,
  scrapCrawler,
  scrapMagpie,
};
