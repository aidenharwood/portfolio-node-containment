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
  | 'streetLamp'
  | 'pathLight'
  | 'bollard'
  | 'streetBench'
  | 'litterBin'
  | 'vendingMachine'
  | 'dumpster'
  | 'streetTree'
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
  | 'poleCamera'
  | 'tripodCamera'
  | 'watchLog'
  | 'chalkBoard'
  | 'rangeTarget'
  | 'hullNameplate'
  | 'shiftRecorder'
  | 'deadBillboard'
  | 'burnBarrel'
  | 'shopAwning'
  | 'securityCamera'
  | 'noticeBoard'
  | 'directorateSign'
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
  | 'pew'
  | 'altar'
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
  | 'clockTower'
  | 'washingLine'
  | 'exchangePost'
  | 'contractBoard'
  | 'marketStall'
  | 'headframe'
  | 'shipRadio'
  | 'shipFunnel'
  | 'rationScanner' | 'tenement' | 'filterTower' | 'uplinkTower' | 'rigShop' | 'medBay' | 'eelBar' | 'cupBar' | 'boltBar'
  | 'pulseRelay' | 'voiceRelay' | 'sightRelay' | 'loopBed' | 'wardPod' | 'wardRegister' | 'clinicLift' | 'clinicHatch'
  | 'hotBunks' | 'podCourt' | 'spillLight' | 'spillSign' | 'rentClock'
  | 'pinBooth' | 'loopBooth' | 'nightBooth' | 'sleepClinic'
  | 'coinWash' | 'patchBooth' | 'dryingRack' | 'callBox' | 'lintTrap'
  | 'magBike' | 'signalLamp' | 'doseVend' | 'hotline' | 'effluent' | 'isolationGate'
  | 'meridianSign' | 'meridianPier' | 'meridianWorks' | 'meridianValve' | 'meridianHatch'
  | 'stillwaterVault'
  | 'stillwaterLift'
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
  | 'tideBell'
  | 'quayLantern'
  | 'mooringPost'
  | 'liftDoor'
  | 'stairsUp' | 'stairs' | 'stairsDown' | 'ladderUp' | 'ladder' | 'ladderDown' | 'liftCabin'
  | 'allotmentBed'
  | 'washer'
  | 'chimney'
  | 'scrapHeap'
  | 'magnetCrane'
  | 'beachedHull'
  | 'lockGate'
  | 'cordonGate'
  | 'secureCell'
  | 'labBench'
  | 'barricade'
  | 'scrapPile'
  | 'dredgeWinch'
  | 'eelTrap'
  | 'reedBed'
  | 'anomalyTrace'
  | 'refinery'
  | 'fabricator'
  | 'synthesiser'
  | 'cooker'
  | 'milestone'
  | 'supplyCrate'
  | 'sluiceValve'
  | 'gateLeaf'
  | 'gantryCrane'
  | 'windpump'
  | 'directorateSpire'
  | 'bellTower'
  | 'coolingTower'
  | 'divingBell'
  | 'lighthouse'
  | 'precursorNeedle'
  | 'spindleNeedle'
  | 'precursorPylon'
  | 'glassBell'
  | 'tramNoseLeft'
  | 'tramNoseRight'
  | 'tramDoor'
  | 'tramWindow'
  | 'bridgeSpan'
  | 'bridgeEndLeft'
  | 'bridgeEndRight'
  | 'catwalkSpan'
  | 'catwalkEnd'
  | 'departureBoard'
  | 'bufferStopLeft'
  | 'bufferStopRight'
  | 'trackEndBoard'
  | 'maglevPylon'
  | 'maglevSpan'
  | 'maglevSpanEnd'
  | 'siphonTrestle'
  | 'siphonPipe'
  | 'ribFoot'
  | 'ribArch'
  | 'ringFoot'
  | 'ringArch'
  | 'uplinkDish'
  | 'uplinkCable'
  | 'broadleafTree'
  | 'birchTree'
  | 'orchardTree'
  | 'windbentPine'
  | 'deadTree'
  | 'bush'
  | 'hedgerow'
  | 'fieldWall'
  | 'hayBale'
  | 'boulder'
  | 'rockOutcrop'
  | 'obsidianOutcrop'
  | 'glassCrystals'
  | 'fusedShards'
  | 'scrapMound'
  | 'tyreHeap'
  | 'wreckedPanel'
  | 'overgrownPlanter'
  | 'rubbleHeap'
  | 'ruinWall'
  | 'treeStump'
  | 'fallenLog'
  | 'wildflowers'
  | 'tallGrass'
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
  | 'sealedDoor' | 'surveyLocker' | 'titheBox' | 'lockbox' | 'strongroomLocker' | 'reliquary' | 'vaultDrawer' | 'roster' | 'filmReel'
  | 'casualtyLedger' | 'glassCradle' | 'nullConsole' | 'cableDrum' | 'crusherHousing' | 'hullPlate' | 'rivetSeam' | 'cellSalvage' | 'sprungDoor'
  | 'vaultResidue' | 'magpieNest' | 'grainBin' | 'courierDrop' | 'salvageCage' | 'glassCairn' | 'deadDrop' | 'tideWeed' | 'redMoss'
  | 'vaultBloom' | 'greenTrace' | 'amberTrace' | 'violetTrace' | 'redTrace' | 'stillPool' | 'seedDrawer' | 'kitBag' | 'liftBook'
  | 'purserLocker' | 'sentryLocker' | 'paddedCell' | 'cryoPod' | 'lockGear' | 'splitContainer' | 'openFridge' | 'cultureBench' | 'patientChart'
  | 'titheDesk' | 'bunkFrame' | 'tideGauge' | 'rangeTower' | 'furnaceStack' | 'nullChimney' | 'meridianBow' | 'lifeboatHull' | 'glassLens' | 'splitGearbox'
  | 'aurelianSpire' | 'dataSpire' | 'heightsSpire' | 'bellRope' | 'grainSilo' | 'coolantTower' | 'pilgrimBeacon' | 'scavengerLight' | 'tuningFork' | 'brokenPylon' | 'returnsBoard';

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
