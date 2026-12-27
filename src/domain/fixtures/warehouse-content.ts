
import type {
  StatBlock,
  WeaponDefinition,
  ArmorDefinition,
  AmmunitionDefinition,
  TerrainDefinition,
  CoverDefinition,
  BattlefieldObjectDefinition,
  ContentSource,
  SpatialBlockingProperties,
} from "../models";

import {
  CORE_COVER_HIT_POINTS,
} from "../models/cover";

const FIXTURE_SOURCE: ContentSource = {
  origin: "custom",
  packId: "warehouse-fixture",
};

const NON_BLOCKING: SpatialBlockingProperties = {
  blocksMovement: false,
  blocksVision: false,
  blocksAttacks: false,
};

const FULL_BLOCKING: SpatialBlockingProperties = {
  blocksMovement: true,
  blocksVision: true,
  blocksAttacks: true,
};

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

// ----------------------------------------
// EQUIPMENT
// ----------------------------------------

export const WAREHOUSE_PISTOL: WeaponDefinition = {
  id: "fixture-pistol",
  name: "Training Pistol",
  category: "weapon",

  source: { ...FIXTURE_SOURCE },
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

  attackProfiles: [
  {
    id: "fixture-pistol-single-shot",
    name: "Single Shot",
    mode: "single-shot",

    skillId: "handgun",

    rateOfFire: 2,
    ammunitionCost: 1,

    allowsAimedShot: true,

    compatibleAmmoTypeIds: [
      "fixture-pistol-ammo",
    ],

    notes: "Development-only attack profile.",
  },
],
  attachmentSlots: 0,
};

export const WAREHOUSE_ARMOR: ArmorDefinition = {
  id: "fixture-armor",
  name: "Training Armor",
  category: "armor",

  source: { ...FIXTURE_SOURCE },
  tags: ["fixture"],

  stoppingPower: 11,
  armorPenalty: 0,
  supportedLocations: ["body"],
  sourceType: "worn",
};

export const WAREHOUSE_AMMUNITION:
  AmmunitionDefinition = {
    id: "fixture-basic-pistol-ammo",
    name: "Training Pistol Ammunition",
    category: "ammunition",

    source: { ...FIXTURE_SOURCE },
    tags: ["fixture"],

    ammunitionTypeId: "fixture-pistol-ammo",
    variantId: "basic",
    unitsPerPurchase: 10,

    effects: [],
  };

// ----------------------------------------
// TERRAIN
// ----------------------------------------

export const WAREHOUSE_FLOOR:
  TerrainDefinition = {
    id: WAREHOUSE_FLOOR_ID,
    name: "Warehouse Floor",

    source: { ...FIXTURE_SOURCE },

    category: "floor",

    blocking: { ...NON_BLOCKING },

    movement: {
      type: "normal",
      movementCostMultiplier: 1,
    },

    hazards: [],

    appearance: {
      color: "#151c27",
    },
  };

export const WAREHOUSE_LOADING_AREA:
  TerrainDefinition = {
    id: "fixture-loading-area",
    name: "Marked Loading Area",

    source: { ...FIXTURE_SOURCE },

    category: "floor",

    blocking: { ...NON_BLOCKING },

    movement: {
      type: "normal",
      movementCostMultiplier: 1,
    },

    hazards: [],

    appearance: {
      color: "#164e63",
    },
  };

// ----------------------------------------
// COVER
// ----------------------------------------

export const WAREHOUSE_CONCRETE_COVER:
  CoverDefinition = {
    id: "fixture-concrete-cover",
    name: "Thick Concrete",

    source: {
      ...FIXTURE_SOURCE,

      reference: {
        book: "Cyberpunk RED Core Rulebook",
        pages: [182],
        section: "Cover",
      },
    },

    material: "concrete",
    thickness: "thick",

    maximumHP:
      CORE_COVER_HIT_POINTS.concrete.thick,

    hpMode: "material-derived",
    movable: false,
  };

export const WAREHOUSE_WOOD_COVER:
  CoverDefinition = {
    id: "fixture-wood-cover",
    name: "Thin Wooden Cover",

    source: {
      ...FIXTURE_SOURCE,

      reference: {
        book: "Cyberpunk RED Core Rulebook",
        pages: [182],
        section: "Cover",
      },
    },

    material: "wood",
    thickness: "thin",

    maximumHP:
      CORE_COVER_HIT_POINTS.wood.thin,

    hpMode: "material-derived",
    movable: true,
  };

// ----------------------------------------
// BATTLEFIELD OBJECTS
// ----------------------------------------

export const WAREHOUSE_WALL:
  BattlefieldObjectDefinition = {
    id: "fixture-concrete-wall",
    name: "Concrete Wall Section",

    source: { ...FIXTURE_SOURCE },

    category: "wall",

    footprint: {
      width: 1,
      height: 1,
    },

    blocking: { ...FULL_BLOCKING },

    defaultCoverDefinitionId:
      WAREHOUSE_CONCRETE_COVER.id,

    destructible: true,
    movable: false,
    interactive: false,

    appearance: {
      color: "#64748b",
    },
  };

export const WAREHOUSE_CRATE:
  BattlefieldObjectDefinition = {
    id: "fixture-wooden-crate",
    name: "Wooden Crate",

    source: { ...FIXTURE_SOURCE },

    category: "container",

    footprint: {
      width: 1,
      height: 1,
    },

    blocking: { ...FULL_BLOCKING },

    defaultCoverDefinitionId:
      WAREHOUSE_WOOD_COVER.id,

    destructible: true,
    movable: true,
    interactive: false,

    appearance: {
      color: "#78350f",
    },
  };

// ----------------------------------------
// FIXTURE CONTENT CATALOG
// ----------------------------------------

export const WAREHOUSE_CONTENT = {
  weapons: [WAREHOUSE_PISTOL],

  armor: [WAREHOUSE_ARMOR],

  ammunition: [WAREHOUSE_AMMUNITION],

  terrain: [
    WAREHOUSE_FLOOR,
    WAREHOUSE_LOADING_AREA,
  ],

  cover: [
    WAREHOUSE_CONCRETE_COVER,
    WAREHOUSE_WOOD_COVER,
  ],

  battlefieldObjects: [
    WAREHOUSE_WALL,
    WAREHOUSE_CRATE,
  ],
};
