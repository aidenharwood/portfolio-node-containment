import type { FurnishingProfile } from '../content/furnishingCatalogue.ts';
import type { CharacterAppearance } from '../character/appearance.ts';
import type { GatheringSource } from '../crafting/gathering.ts';
import type { DialogueId, ItemId, NpcId, WorldObjectId } from '../ids.ts';
import type { Condition } from '../rules/conditions.ts';
import type { GameEffect } from '../rules/effects.ts';
import type { DoorDefinition } from './doors.ts';

/** A regular stop on a resident’s circuit in level coordinates. */
export interface NpcStop {
  readonly x: number;
  readonly y: number;
  readonly waitTicks: number;
}

export interface NpcDefinition {
  readonly id: NpcId;
  readonly name: string;
  readonly title: string;
  readonly examine: string;
  readonly appearance: CharacterAppearance;
  readonly gear: readonly ItemId[];
  readonly dialogueId?: DialogueId;
  readonly shopId?: string;
  readonly wanderRadius: number;
  readonly route?: readonly NpcStop[];
}

export type WorldObjectModel =
  | 'placeholder'
  | 'tally'
  | 'exchangeDesk'
  | 'arcadePost'
  | 'squareTree'
  | 'cafeTable'
  | 'vaultDoor'
  | 'streetLamp'
  | 'pathLight'
  | 'bollard'
  | 'streetBench'
  | 'litterBin'
  | 'vendingMachine'
  | 'dumpster'
  | 'utilityPole'
  | 'parkedCar'
  | 'foodStall'
  | 'checkpointBarrier'
  | 'steamVent'
  | 'neonSign'
  | 'neonSignCyan'
  | 'neonSignAcid'
  | 'floodMast'
  | 'holoBillboard'
  | 'burnBarrel'
  | 'shopAwning'
  | 'securityCamera'
  | 'noticeBoard'
  | 'siteSign'
  | 'counter'
  | 'shelving'
  | 'table'
  | 'chair'
  | 'bed'
  | 'barBack'
  | 'barStool'
  | 'barSign'
  | 'arcadeCabinet'
  | 'breadOven'
  | 'breadRack'
  | 'filingCabinet'
  | 'desk'
  | 'candleStand'
  | 'mapTable'
  | 'radioSet'
  | 'weaponRack'
  | 'sofa'
  | 'potPlant'
  | 'parcelShelf'
  | 'crateStack'
  | 'storageLocker'
  | 'containmentCell'
  | 'keycardReader'
  | 'washingLine'
  | 'exchangePost'
  | 'rationScanner'
  | 'filterTower'
  | 'eelBar'
  | 'cupBar'
  | 'boltBar'
  | 'pulseRelay'
  | 'voiceRelay'
  | 'sightRelay'
  | 'loopBed'
  | 'wardPod'
  | 'wardRegister'
  | 'ledgerDesk'
  | 'clinicLift'
  | 'wardLift'
  | 'clinicHatch'
  | 'spillLight'
  | 'spillSign'
  | 'rentClock'
  | 'pinBooth'
  | 'loopBooth'
  | 'nightBooth'
  | 'patchBooth'
  | 'dryingRack'
  | 'callBox'
  | 'lintTrap'
  | 'magBike'
  | 'signalLamp'
  | 'doseVend'
  | 'hotline'
  | 'effluent'
  | 'isolationGate'
  | 'meridianSign'
  | 'meridianSignTurned'
  | 'meridianPier'
  | 'meridianValve'
  | 'meridianHatch'
  | 'stillwaterVault'
  | 'stillwaterLift'
  | 'stillwaterDescent'
  | 'stillwaterPylon'
  | 'stillwaterRack'
  | 'stillwaterCase'
  | 'stillwaterStrip'
  | 'stillwaterPress'
  | 'stillwaterFurnace'
  | 'stillwaterSynth'
  | 'stillwaterOven'
  | 'stillwaterLocker'
  | 'stillwaterOrders'
  | 'stillwaterCulture'
  | 'stillwaterResidue'
  | 'stillwaterDrone'
  | 'mooringPost'
  | 'stairsUp'
  | 'stairs'
  | 'stairsDown'
  | 'ladderUp'
  | 'ladder'
  | 'ladderDown'
  | 'liftCabin'
  | 'washer'
  | 'scrapHeap'
  | 'secureCell'
  | 'labBench'
  | 'barricade'
  | 'dredgeWinch'
  | 'eelTrap'
  | 'reedBed'
  | 'anomalyTrace'
  | 'tramNoseLeft'
  | 'tramNoseRight'
  | 'tramDoor'
  | 'tramWindow'
  | 'scrapMound'
  | 'tyreHeap'
  | 'wreckedPanel'
  | 'overgrownPlanter'
  | 'rubbleHeap'
  | 'bladeSign'
  | 'acUnit'
  | 'wallVent'
  | 'rollShutter'
  | 'holoPanel'
  | 'cableRun'
  | 'streetStall'
  | 'trashBags'
  | 'parkedBike'
  | 'blastFrameLeft'
  | 'blastFrameRight'
  | 'classPlacard'
  | 'warningSign'
  | 'sentryTower'
  | 'jerseyBarrier'
  | 'razorWire'
  | 'sirenBeacon'
  | 'deconTent'
  | 'containmentCrate'
  | 'cordonPost'
  | 'cargoContainer'
  | 'cableDrum'
  | 'crusherHousing'
  | 'hullPlate'
  | 'rivetSeam'
  | 'cellSalvage'
  | 'sprungDoor'
  | 'vaultResidue'
  | 'tideWeed'
  | 'redMoss'
  | 'vaultBloom'
  | 'greenTrace'
  | 'amberTrace'
  | 'violetTrace'
  | 'redTrace'
  | 'lockGear'
  | 'cultureBench'
  | 'serverRack'
  | 'uplinkMast'
  | 'waterTank'
  | 'traumaDesk'
  | 'rigCounter'
  | 'bigDrum'
  | 'capsuleBunk'
  | 'turnstile'
  | 'boiler'
  | 'pigeonLoft'
  | 'watchingEye';

export interface ObjectInteraction {
  readonly verb: string;
  readonly conditions?: readonly Condition[];
  readonly failureText?: string;
  readonly effects: readonly GameEffect[];
  readonly oncePerCharacter?: boolean;
  readonly alreadyUsedText?: string;
  readonly gather?: GatheringSource;
}

export interface ObjectLight {
  readonly radius: number;
  readonly color: string;
  readonly intensity: number;
  readonly flicker?: boolean;
  readonly beam?: number;
}

export interface WorldObjectDefinition {
  readonly id: WorldObjectId;
  readonly name: string;
  readonly examine: string;
  readonly model: WorldObjectModel;
  readonly blocksMovement: boolean;
  readonly deck?: boolean;
  readonly opensFloor?: boolean;
  readonly footprint?: { readonly width: number; readonly height: number };
  readonly furnishing?: FurnishingProfile;
  readonly door?: DoorDefinition;
  readonly modelScale?: number;
  readonly light?: ObjectLight;
  readonly countsAs?: WorldObjectId;
  readonly interactions: readonly ObjectInteraction[];
}
