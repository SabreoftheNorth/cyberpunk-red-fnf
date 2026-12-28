import type { CombatantInstance } from "../models";
import { deriveSheetValues, resolveSheet } from "../rules/character-sheet";
import type { CatalogIndex } from "./catalog";
import type { ValidationCollector } from "./collector";

// Reference checks only when a sheet catalog is supplied. Preserve legacy
// structural imports and catalogs with no skill or Role definitions.
export function validateSheet(
  actor: CombatantInstance, index: CatalogIndex, path: string, collector: ValidationCollector,
) {
  const skills = index.skills;
  if (skills) {
    const seen = new Set<string>();
    const modifiers = [...actor.skillModifiers, ...actor.statusEffects.flatMap((e) => e.skillModifiers)];
    for (const modifier of modifiers) {
      const def = skills.get(modifier.skillId);
      if (!def || (modifier.specialization !== undefined &&
          (!def.requiresSpecialization || !modifier.specialization.trim()))) {
        collector.error("INVALID_SKILL_MODIFIER", path + ".skillModifiers", "Invalid skill modifier reference.");
      }
    }
    actor.skills.forEach((entry, i) => {
      const at = path + ".skills[" + i + "]";
      const def = skills.get(entry.skillId);
      if (!def) {
        collector.error("UNKNOWN_SKILL", at, "Unknown skill: " + entry.skillId);
        return;
      }
      const spec = entry.specialization?.trim();
      if (def.requiresSpecialization ? !spec : entry.specialization !== undefined) {
        collector.error("INVALID_SPECIALIZATION", at, "Check specialization for " + def.name + ".");
      }
      const key = JSON.stringify([entry.skillId, spec?.toLowerCase()]);
      if (seen.has(key)) collector.error("DUPLICATE_SKILL", at, "Duplicate skill: " + def.name);
      seen.add(key);
    });
    try {
      const sheet = resolveSheet(actor, index.armor);
      for (const entry of actor.skills) {
        const def = skills.get(entry.skillId);
        if (def) sheet.skill(def, entry.specialization);
      }
      if (actor.health.hitPoints.maximumMode === "derived" &&
          actor.health.hitPoints.maximum !== deriveSheetValues(actor.stats.base).maximumHP) {
        collector.error("INVALID_DERIVED_HP", path + ".health", "Recalculate HP or select manual HP.");
      }
    } catch (error) {
      collector.error("INVALID_SHEET", path, error instanceof Error ? error.message : "Invalid sheet.");
    }
  }

  if (index.roles) {
    const ids = new Set<string>();
    for (const { roleId } of actor.roles.roles) {
      if (!index.roles.has(roleId) || ids.has(roleId)) {
        collector.error("INVALID_ROLE", path + ".roles", "Unknown or duplicate Role: " + roleId);
      }
      ids.add(roleId);
    }
  }
}
