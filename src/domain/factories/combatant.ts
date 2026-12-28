
import type {
  CombatantTemplate,
  CombatantInstance,
  CombatantIdentity,
  CombatantCreationMode,
  CombatantClassification,
  CombatantControlMode,
  ContentSource,
  EncounterId,
  FactionId,
  GridPosition,
  StatBlock,
  SkillBlock,
  Inventory,
  EquipmentLoadout,
  RoleState,
  HumanityState,
} from "../models";

import {
  createEntityId,
  createMetadata,
  DEFAULT_FACTORY_CONTEXT,
} from "./identity";

import type {
  FactoryContext,
} from "./identity";

import {
  createStatState,
  createLuckState,
  createHealthState,
  createEmptyInventory,
  createEmptyLoadout,
  createEmptyRoleState,
  createEmptyCyberwareState,
} from "./character-state";

export interface CreateCombatantTemplateInput {
  identity: CombatantIdentity;

  stats: StatBlock;
  maximumHP: number;

  creationMode?: CombatantCreationMode;
  classification?: CombatantClassification;

  skills?: SkillBlock;
  roles?: RoleState;

  inventory?: Inventory;
  loadout?: EquipmentLoadout;

  humanity?: HumanityState | null;
  luckAvailable?: boolean;

  defaultFactionId?: FactionId | null;

  source?: ContentSource;
  tags?: string[];
}

export function createCombatantTemplate(
  input: CreateCombatantTemplateInput,
  context: FactoryContext = DEFAULT_FACTORY_CONTEXT,
): CombatantTemplate {
  return {
    id: createEntityId(context),

    identity: structuredClone(input.identity),

    creationMode: input.creationMode ?? "quick",

    classification:
      input.classification ?? "non-player-character",

    stats: createStatState(input.stats),

    skills: structuredClone(input.skills ?? []),

    skillModifiers: [],
    checkModifiers: [],

    roles: structuredClone(
      input.roles ?? createEmptyRoleState(),
    ),

    luck: createLuckState(
      input.stats.LUCK,
      input.luckAvailable ??
        (input.classification === "player-character"),
    ),

    humanity: structuredClone(input.humanity ?? null),

    health: createHealthState(input.maximumHP),

    injuries: [],

    inventory: structuredClone(
      input.inventory ?? createEmptyInventory(),
    ),

    loadout: structuredClone(
      input.loadout ?? createEmptyLoadout(),
    ),

    cyberware: createEmptyCyberwareState(),

    defaultFactionId: input.defaultFactionId ?? null,

    source: structuredClone(
      input.source ?? {
        origin: "custom",
        packId: "local",
      },
    ),

    metadata: createMetadata(context),

    tags: [...(input.tags ?? [])],
  };
}

export interface DeployCombatantInput {
  encounterId: EncounterId;

  factionId?: FactionId | null;
  position?: GridPosition | null;

  controlMode?: CombatantControlMode;
  joinedAtRound?: number;
}

function copyOwnedData<T extends CombatantTemplate | CombatantInstance>(
  original: T,
  context: FactoryContext,
): T {
  const data = structuredClone(original);

  const equipmentIds = new Map<string, string>();

  const equipment = [
    ...data.inventory.weapons,
    ...data.inventory.armor,
    ...data.inventory.shields,
    ...data.inventory.ammunition,
    ...data.inventory.attachments,
    ...data.inventory.generalItems,
    ...data.cyberware.installedCyberware,
  ];

  for (const item of equipment) {
    const oldId = item.id;

    item.id = createEntityId(context);

    equipmentIds.set(oldId, item.id);
  }

  function remapEquipmentId(id: string): string {
    const mappedId = equipmentIds.get(id);

    if (mappedId === undefined) {
      throw new Error(
        `Unknown equipment instance reference: ${id}`,
      );
    }

    return mappedId;
  }

  for (const hand of data.loadout.hands) {
    hand.equipmentInstanceId = remapEquipmentId(
      hand.equipmentInstanceId,
    );
  }

  if (data.loadout.activeWeaponId !== null) {
    data.loadout.activeWeaponId = remapEquipmentId(
      data.loadout.activeWeaponId,
    );
  }

  for (const weapon of data.inventory.weapons) {
    weapon.attachmentInstanceIds =
      weapon.attachmentInstanceIds.map(
        remapEquipmentId,
      );
  }

  for (const cyberware of data.cyberware.installedCyberware) {
    if (cyberware.parentCyberwareInstanceId !== undefined) {
      cyberware.parentCyberwareInstanceId =
        remapEquipmentId(
          cyberware.parentCyberwareInstanceId,
        );
    }
  }

  for (const injury of data.injuries) {
    injury.id = createEntityId(context);
    delete injury.inflictedByCombatantId;
  }

  return data;
}

export function createCombatantInstance(
  template: CombatantTemplate,
  input: DeployCombatantInput,
  context: FactoryContext = DEFAULT_FACTORY_CONTEXT,
): CombatantInstance {
  const data = copyOwnedData(template, context);

  const position = structuredClone(
    input.position ?? null,
  );

  return {
    id: createEntityId(context),

    templateId: template.id,
    encounterId: input.encounterId,

    factionId:
      input.factionId === undefined
        ? template.defaultFactionId
        : input.factionId,

    identity: data.identity,

    creationMode: data.creationMode,
    classification: data.classification,

    stats: data.stats,
    skills: data.skills,

    skillModifiers: data.skillModifiers,
    checkModifiers: data.checkModifiers,

    roles: data.roles,

    luck: data.luck,
    humanity: data.humanity,

    health: data.health,
    injuries: data.injuries,

    inventory: data.inventory,
    loadout: data.loadout,
    cyberware: data.cyberware,

    position,

    posture: "standing",

    participation:
      position === null ? "reserve" : "deployed",

    controlMode: input.controlMode ?? "manual",

    statusEffects: [],

    joinedAtRound: input.joinedAtRound ?? 0,
  };
}

export function duplicateCombatant(
  original: CombatantInstance,
  context: FactoryContext = DEFAULT_FACTORY_CONTEXT,
): CombatantInstance {
  const copy = copyOwnedData(original, context);
  copy.id = createEntityId(context);
  copy.identity.name += " (copy)";
  copy.position = null;
  copy.participation = "reserve";
  copy.controlMode = "manual";
  copy.joinedAtRound = 0;
  for (const effect of copy.statusEffects) {
    effect.id = createEntityId(context);
    effect.targetCombatantId = copy.id;
    if (effect.sourceCombatantId === original.id) effect.sourceCombatantId = copy.id;
    if (effect.duration.type === "turn-boundary" && effect.duration.combatantId === original.id) {
      effect.duration.combatantId = copy.id;
    }
  }
  return copy;
}
