import type { CreatureModel } from '@containment/shared';
import { crateWisp, lamplighter, lineMimic, redaction, redTwin, staticVeil, tideWraith, vaultEcho } from './apparitions.ts';
import { mothLantern, pigeon, scrapMagpie } from './birds.ts';
import { cellBreaker, cordonStalker, rustling, warden } from './brutes.ts';
import { glassHound, strayDog } from './hounds.ts';
import type { CreatureDesign } from './kit.ts';
import { monitor, needleTurret, riotFrame, trainingDrone } from './machines.ts';
import { canalRat, gutterMite, hullKnocker, scrapCrawler, siltEel } from './vermin.ts';

export const BESTIARY: Readonly<Record<CreatureModel, CreatureDesign>> = {
  needleTurret,
  staticVeil,
  riotFrame,
  redaction,
  monitor,
  canalRat,
  pigeon,
  strayDog,
  trainingDrone,
  crateWisp,
  gutterMite,
  siltEel,
  scrapCrawler,
  rustling,
  lineMimic,
  scrapMagpie,
  lamplighter,
  mothLantern,
  glassHound,
  hullKnocker,
  tideWraith,
  redTwin,
  cellBreaker,
  cordonStalker,
  vaultEcho,
  warden,
};
