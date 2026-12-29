import { SINGLE_SHOT_DVS } from "./core/ranges";
import { WAREHOUSE_CONTENT } from "../domain/fixtures/warehouse-content";
import { createCatalogIndex } from "../domain/validation/catalog";
import {
  CORE_AMMUNITION, CORE_ARMOR, CORE_FIREARMS, CORE_MELEE, CORE_ROLE_DEFINITIONS, CORE_SKILLS,
} from "./core";

// Keep Phase 1 maps and training templates usable alongside sheet entries.
export const WORKSPACE_CONTENT = {
  ...WAREHOUSE_CONTENT,
  skills: CORE_SKILLS,
  rangeTables: SINGLE_SHOT_DVS,
  roles: CORE_ROLE_DEFINITIONS,
  weapons: [...CORE_FIREARMS, ...CORE_MELEE, ...WAREHOUSE_CONTENT.weapons],
  armor: [...CORE_ARMOR, ...WAREHOUSE_CONTENT.armor],
  ammunition: [...CORE_AMMUNITION, ...WAREHOUSE_CONTENT.ammunition],
};

export const WORKSPACE_INDEX = createCatalogIndex(WORKSPACE_CONTENT);
