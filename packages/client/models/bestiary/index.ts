import type { CreatureModel } from '@containment/shared';
import { redaction, staticVeil } from './apparitions.ts';
import { scrapMagpie } from './birds.ts';
import type { CreatureDesign } from './kit.ts';
import { longAssessor, monitor, needleTurret, riotFrame, trainingDrone } from './machines.ts';
import { ductRat, repoHound, strayHound } from './prowlers.ts';
import { cableMite, lampMoth, parcelWisp } from './swarm.ts';
import { bailiff, hollowTenant, landlord, liftKnocker, processServer, rebarBrute, steamWraith } from './tenants.ts';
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
  ductRat,
  strayHound,
  repoHound,
  cableMite,
  lampMoth,
  parcelWisp,
  hollowTenant,
  steamWraith,
  rebarBrute,
  bailiff,
  processServer,
  longAssessor,
  liftKnocker,
  landlord,
};
