
import type {
  StatBlock,
  WeaponDefinition,
  ArmorDefinition,
} from "../models";

export const WAREHOUSE_FLOOR_ID =
  "fixture-warehouse-floor";

export const WAREHOUSE_STATS: StatBlock = {
  INT: 5,
  REF: 6,
  DEX: 6,
  TECH: 5,
  COOL: 5,
  WILL: 5,
  LUCK: 5,
  MOVE: 5,
  BODY: 5,
  EMP: 5,
};

export const WAREHOUSE_PISTOL: WeaponDefinition = {
  id: "fixture-pistol",
  name: "Training Pistol",
  category: "weapon",

  source: {
    origin: "custom",
    packId: "warehouse-fixture",
  },

  tags: ["fixture"],

  weaponCategory: "ranged",
  weaponTypeId: "fixture-pistol-type",

  defaultQuality: "standard",

  handsRequired: 1,
  concealable: true,
  exotic: false,

  ammunitionFeed: {
    type: "magazine",
    capacity: 8,
    compatibleAmmoTypeIds: [
      "fixture-pistol-ammo",
    ],
  },

  attackProfiles: [],

  attachmentSlots: 0,
};

export const WAREHOUSE_ARMOR: ArmorDefinition = {
  id: "fixture-armor",
  name: "Training Armor",
  category: "armor",

  source: {
    origin: "custom",
    packId: "warehouse-fixture",
  },

  tags: ["fixture"],

  stoppingPower: 11,
  armorPenalty: 0,

  supportedLocations: ["body"],

  sourceType: "worn",
};
