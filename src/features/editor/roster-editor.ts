import type {
  CombatantCreationMode, CombatantInstance, Encounter, FactionState,
} from "../../domain/models";
import {
  createCombatantInstance, createCombatantTemplate, DEFAULT_FACTORY_CONTEXT,
  type FactoryContext,
} from "../../domain/factories";
import {
  createIntegrityViolations, deriveSheetValues, isHardRuleViolation, resolveSheet,
} from "../../domain/rules";
import { EncounterSchema, validateEncounter } from "../../domain/validation";
import { WORKSPACE_CONTENT, WORKSPACE_INDEX } from "../../content/catalog";

export type RosterEdit =
  | { type: "add"; actor: CombatantInstance }
  | { type: "edit"; actor: CombatantInstance }
  | { type: "remove"; id: string }
  | { type: "factions"; factions: FactionState };

export const rosterLabels = {
  add: "Add combatant",
  edit: "Edit combatant",
  remove: "Remove combatant",
  factions: "Edit factions",
};

export function newSheet(
  encounterId: string, mode: CombatantCreationMode, context: FactoryContext = DEFAULT_FACTORY_CONTEXT,
) {
  const template = createCombatantTemplate({
    identity: { name: "" },
    creationMode: mode,
    classification: mode === "quick" ? "non-player-character" : "player-character",
    stats: { INT: 0, REF: 0, DEX: 0, TECH: 0, COOL: 0, WILL: 0, LUCK: 0, MOVE: 0, BODY: 0, EMP: 0 },
    maximumHP: 10,
  }, context);
  const draft = createCombatantInstance(template, { encounterId }, context);
  if (mode === "advanced") draft.health.hitPoints.maximumMode = "derived";
  return draft;
}

// Freeze the pre-editor resolver fallback when opening an older actor.
// A change to armor on this form must not redefine an existing baseline.
export function openSheet(original: CombatantInstance) {
  const draft = structuredClone(original);
  for (const entry of draft.skills) {
    const def = WORKSPACE_INDEX.skills?.get(entry.skillId);
    if (def && entry.mode === "base") entry.referenceStatValue ??= original.stats.base[def.stat];
  }
  return draft;
}

// Keep in-progress drafts local. Clearing a numeric field temporarily produces
// NaN, which the form must allow the owner to correct before saving.
export function updateSheetDraft(
  original: CombatantInstance,
  mutate: (draft: CombatantInstance) => void,
) {
  const next = structuredClone(original);
  mutate(next);
  const hp = next.health.hitPoints;
  if (hp.maximumMode === "derived") {
    const { BODY, WILL, EMP } = next.stats.base;
    if ([BODY, WILL, EMP].every((n) => Number.isSafeInteger(n) && n >= 0)) {
      const full = hp.current === hp.maximum;
      hp.maximum = deriveSheetValues(next.stats.base).maximumHP;
      if (full) hp.current = hp.maximum;
    }
  }
  return next;
}

// Capture once when a copied base already includes the current effective STAT.
export function prepareSheet(draft: CombatantInstance): CombatantInstance {
  const actor = structuredClone(draft);
  actor.identity.name = actor.identity.name.trim();
  for (const effect of actor.statusEffects) {
    if (effect.definitionId === "sheet-effect" && !effect.notes?.trim()) {
      throw new Error("Enter a condition or source on the Status tab.");
    }
  }
  const { stats } = resolveSheet(actor, WORKSPACE_INDEX.armor);
  for (const entry of actor.skills) {
    if (entry.specialization !== undefined) entry.specialization = entry.specialization.trim();
    const def = WORKSPACE_INDEX.skills?.get(entry.skillId);
    if (def && entry.mode === "base" && entry.referenceStatValue === undefined) {
      entry.referenceStatValue = stats[def.stat].effectiveValue;
    }
  }
  return actor;
}

export function applyRosterEdit(before: Encounter, change: RosterEdit): Encounter {
  // These are editor/integrity boundaries. No tabletop creation budgets,
  // starting purchases, progression or gameplay overrides are adjudicated.
  if (before.status !== "preparation") throw new Error("Roster editing requires preparation.");
  const next = { ...before };
  if (change.type === "factions") {
    next.factions = structuredClone(change.factions);
    for (const faction of next.factions.factions) faction.name = faction.name.trim();
  } else if (change.type === "remove") {
    if (!before.combatants.some((actor) => actor.id === change.id)) throw new Error("Unknown combatant.");
    next.combatants = before.combatants.filter((actor) => actor.id !== change.id);
  } else {
    const actor = prepareSheet(change.actor);
    if (actor.controlMode !== "manual") throw new Error("Sheet entry requires manual control.");
    if (change.type === "add") {
      if (actor.participation !== "reserve" || actor.position !== null || actor.joinedAtRound !== 0) {
        throw new Error("New sheets enter the reserve.");
      }
      next.combatants = [...before.combatants, actor];
    } else {
      const original = before.combatants.find((item) => item.id === actor.id);
      if (!original || original.participation === "removed") throw new Error("Unknown combatant.");
      // The sheet editor cannot change membership, origin or deployment.
      actor.templateId = original.templateId;
      actor.position = original.position;
      actor.participation = original.participation;
      actor.joinedAtRound = original.joinedAtRound;
      next.combatants = before.combatants.map((item) => item === original ? actor : item);
    }
  }
  const parsed = EncounterSchema.safeParse(next);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw new Error(issue.path.join(".") + " — " + issue.message);
  }
  const validation = validateEncounter(next, {}, WORKSPACE_CONTENT);
  // Structural errors block every mode. Gameplay authorization belongs to
  // combat execution, and a roster edit does not create an override record.
  const blocker = createIntegrityViolations(validation).find(isHardRuleViolation);
  if (blocker) throw new Error(blocker.message);
  return next;
}
