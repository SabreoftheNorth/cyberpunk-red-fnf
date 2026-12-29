import { isWithinGrid } from "../geometry";
import { validateSheet } from "./sheet";

import type {
  Encounter,
} from "../models";

import {
  DOMAIN_SCHEMA_VERSION,
} from "../factories/identity";

import {
  ValidationCollector,
} from "./collector";

import type {
  ValidationOptions,
  ValidationResult,
} from "./types";

import {
  createCatalogIndex,
  validateCatalog,
} from "./catalog";

import type {
  ValidationCatalog,
} from "./catalog";

import { validateCombatant } from "./combatant";
import { validateEquipment } from "./equipment";
import { validateBattlefield } from "./battlefield";
import { validateCombatState } from "./combat-state";

export function validateEncounter(
  encounter: Encounter,
  options: ValidationOptions = {},
  catalog?: ValidationCatalog,
): ValidationResult {
  const collector =
    new ValidationCollector(options);

  // --------------------------------------
  // ENCOUNTER IDENTITY
  // --------------------------------------

  if (encounter.id.trim().length === 0) {
    collector.error(
      "ENCOUNTER_EMPTY_ID",
      "id",
      "Encounter ID cannot be empty.",
    );
  }

  if (encounter.name.trim().length === 0) {
    collector.error(
      "ENCOUNTER_EMPTY_NAME",
      "name",
      "Encounter name cannot be empty.",
    );
  }

  if (
    encounter.schemaVersion !==
    DOMAIN_SCHEMA_VERSION
  ) {
    collector.error(
      "ENCOUNTER_SCHEMA_VERSION",
      "schemaVersion",
      "Unsupported encounter schema version.",
    );
  }

  // --------------------------------------
  // BATTLEFIELD OWNERSHIP
  // --------------------------------------

  if (
    encounter.battlefield.encounterId !==
    encounter.id
  ) {
    collector.error(
      "BATTLEFIELD_OWNER_MISMATCH",
      "battlefield.encounterId",
      "Battlefield belongs to another encounter.",
    );
  }

  // --------------------------------------
  // FACTION IDENTIFIERS
  // --------------------------------------

  const factionIds = new Set<string>();

  encounter.factions.factions.forEach(
    (faction, index) => {
      const path =
        `factions.factions[${index}].id`;

      if (faction.id.trim().length === 0) {
        collector.error(
          "FACTION_EMPTY_ID",
          path,
          "Faction ID cannot be empty.",
        );
      }

      if (factionIds.has(faction.id)) {
        collector.error(
          "FACTION_DUPLICATE_ID",
          path,
          `Duplicate faction ID: ${faction.id}`,
        );
      }

      factionIds.add(faction.id);
    },
  );

  // --------------------------------------
  // FACTION RELATIONSHIPS
  // --------------------------------------

  const relationshipKeys = new Set<string>();

  encounter.factions.relationships.forEach(
    (relationship, index) => {
      const path =
        `factions.relationships[${index}]`;

      if (
        !factionIds.has(
          relationship.fromFactionId,
        )
      ) {
        collector.error(
          "FACTION_RELATIONSHIP_UNKNOWN_SOURCE",
          `${path}.fromFactionId`,
          "Relationship source faction does not exist.",
        );
      }

      if (
        !factionIds.has(
          relationship.toFactionId,
        )
      ) {
        collector.error(
          "FACTION_RELATIONSHIP_UNKNOWN_TARGET",
          `${path}.toFactionId`,
          "Relationship target faction does not exist.",
        );
      }

      const key = JSON.stringify([
        relationship.fromFactionId,
        relationship.toFactionId,
      ]);

      if (relationshipKeys.has(key)) {
        collector.error(
          "FACTION_DUPLICATE_RELATIONSHIP",
          path,
          "A relationship for this faction pair already exists.",
        );
      }

      relationshipKeys.add(key);
    },
  );

  // --------------------------------------
  // COMBATANT IDENTIFIERS AND OWNERSHIP
  // --------------------------------------

  const combatantIds = new Set<string>();

  encounter.combatants.forEach(
    (combatant, index) => {
      const path = `combatants[${index}]`;

      if (combatant.id.trim().length === 0) {
        collector.error(
          "COMBATANT_EMPTY_ID",
          `${path}.id`,
          "Combatant ID cannot be empty.",
        );
      }

      if (combatantIds.has(combatant.id)) {
        collector.error(
          "COMBATANT_DUPLICATE_ID",
          `${path}.id`,
          `Duplicate combatant ID: ${combatant.id}`,
        );
      }

      combatantIds.add(combatant.id);

      if (
        combatant.encounterId !== encounter.id
      ) {
        collector.error(
          "COMBATANT_OWNER_MISMATCH",
          `${path}.encounterId`,
          "Combatant belongs to another encounter.",
        );
      }

      if (
        combatant.factionId != null &&
        !factionIds.has(combatant.factionId)
      ) {
        collector.error(
          "COMBATANT_UNKNOWN_FACTION",
          `${path}.factionId`,
          "Assigned faction does not exist.",
        );
      }
    },
  );

  // --------------------------------------
  // COMBAT CLOCK
  // --------------------------------------

  const { clock, initiative, currentTurn } =
    encounter.combat;

  const clockFields = [
    "roundNumber",
    "completedRounds",
    "totalTurnsCompleted",
  ] as const;

  for (const field of clockFields) {
    const value = clock[field];

    if (
      !Number.isSafeInteger(value) ||
      value < 0
    ) {
      collector.error(
        "CLOCK_INVALID_COUNTER",
        `combat.clock.${field}`,
        "Combat clock counters must be nonnegative safe integers.",
      );
    }
  }

  if (
    clock.completedRounds > clock.roundNumber
  ) {
    collector.error(
      "CLOCK_INCONSISTENT_ROUNDS",
      "combat.clock.completedRounds",
      "Completed rounds exceed the current round number.",
    );
  }

  // --------------------------------------
  // INITIATIVE REFERENCES
  // --------------------------------------

  const initiativeIds = new Set<string>();

  initiative.entries.forEach(
    (entry, index) => {
      const path =
        `combat.initiative.entries[${index}]`;

      if (!combatantIds.has(entry.combatantId)) {
        collector.error(
          "INITIATIVE_UNKNOWN_COMBATANT",
          `${path}.combatantId`,
          "Initiative entry references an unknown combatant.",
        );
      }

      if (initiativeIds.has(entry.combatantId)) {
        collector.error(
          "INITIATIVE_DUPLICATE_COMBATANT",
          `${path}.combatantId`,
          "Combatant appears more than once in initiative.",
        );
      }

      initiativeIds.add(entry.combatantId);

      if (
        !Number.isFinite(entry.initiativeValue)
      ) {
        collector.error(
          "INITIATIVE_INVALID_VALUE",
          `${path}.initiativeValue`,
          "Initiative value must be finite.",
        );
      }
    },
  );

  if (initiative.activeCombatantId !== null) {
    const activeEntry = initiative.entries.find(
      (entry) =>
        entry.combatantId ===
        initiative.activeCombatantId,
    );

    if (
      !combatantIds.has(
        initiative.activeCombatantId,
      )
    ) {
      collector.error(
        "INITIATIVE_UNKNOWN_ACTIVE_COMBATANT",
        "combat.initiative.activeCombatantId",
        "Active combatant does not exist.",
      );
    }

    if (!activeEntry) {
      collector.error(
        "INITIATIVE_ACTIVE_ENTRY_MISSING",
        "combat.initiative.activeCombatantId",
        "Active combatant has no initiative entry.",
      );
    } else if (!activeEntry.enabled) {
      collector.error(
        "INITIATIVE_ACTIVE_ENTRY_DISABLED",
        "combat.initiative.activeCombatantId",
        "Active initiative entry is disabled.",
      );
    }
  }

  // --------------------------------------
  // CURRENT TURN REFERENCES
  // --------------------------------------

  if (currentTurn !== null) {
    if (
      !combatantIds.has(currentTurn.combatantId)
    ) {
      collector.error(
        "TURN_UNKNOWN_COMBATANT",
        "combat.currentTurn.combatantId",
        "Current turn references an unknown combatant.",
      );
    }

    if (
      currentTurn.stage !== "completed" &&
      currentTurn.combatantId !==
        initiative.activeCombatantId
    ) {
      collector.error(
        "TURN_ACTIVE_COMBATANT_MISMATCH",
        "combat.currentTurn.combatantId",
        "Current turn does not match active initiative.",
      );
    }

    if (
      currentTurn.stage !== "completed" &&
      currentTurn.roundNumber !==
        clock.roundNumber
    ) {
      collector.error(
        "TURN_ROUND_MISMATCH",
        "combat.currentTurn.roundNumber",
        "Current turn belongs to a different round.",
      );
    }
  }

  // --------------------------------------
  // ENCOUNTER LIFECYCLE
  // --------------------------------------

  if (
    encounter.status === "completed" &&
    encounter.conclusion === null
  ) {
    collector.error(
      "ENCOUNTER_MISSING_CONCLUSION",
      "conclusion",
      "Completed encounter has no conclusion.",
    );
  }

  if (encounter.combatants.length === 0) {
    collector.warning(
      "ENCOUNTER_EMPTY_ROSTER",
      "combatants",
      "Encounter contains no combatants.",
    );
  }


  // --------------------------------------
  // COMPONENT AND CATALOG VALIDATION
  // --------------------------------------

  const catalogIndex = catalog
    ? createCatalogIndex(catalog)
    : undefined;

  const effectIds = new Set<string>();

  if (catalog) {
    collector.merge(
      validateCatalog(catalog, options),
    );
  }

  collector.merge(
    validateBattlefield(
      encounter.battlefield,
      catalogIndex,
      factionIds,
      options,
    ),
  );

  const encounterEquipmentIds = new Set<string>();

  encounter.combatants.forEach(
    (combatant, index) => {
      const path = `combatants[${index}]`;
      if (catalogIndex) validateSheet(combatant, catalogIndex, path, collector);
      combatant.statusEffects.forEach((effect, i) => {
        const at = path + ".statusEffects[" + i + "]";
        if (effectIds.has(effect.id) || effect.targetCombatantId !== combatant.id) {
          collector.error("INVALID_STATUS_OWNER", at, "Duplicate or misassigned status effect.");
        }
        effectIds.add(effect.id);
        if ((effect.sourceCombatantId !== undefined && !combatantIds.has(effect.sourceCombatantId)) ||
            (effect.duration.type === "turn-boundary" && !combatantIds.has(effect.duration.combatantId))) {
          collector.error("UNKNOWN_STATUS_REFERENCE", at, "Another status still references this combatant.");
        }
      });

      collector.merge(
        validateCombatant(
          combatant,
          encounter.battlefield.grid.dimensions,
          path,
          options,
        ),
      );

      collector.merge(
        validateEquipment(
          combatant,
          catalogIndex,
          path,
          options,
        ),
      );

      for (const weapon of combatant.inventory.weapons) {
        if (weapon.droppedAt && (encounter.status === "preparation" || encounter.status === "initiative" ||
            !isWithinGrid(weapon.droppedAt, encounter.battlefield.grid.dimensions) ||
            combatant.loadout.activeWeaponId === weapon.id ||
            combatant.loadout.hands.some(h => h.equipmentInstanceId === weapon.id))) {
          collector.error("INVALID_GROUND_WEAPON", path, "A dropped weapon must stay on the grid and out of the loadout.");
        }
      }

      // Equipment instances must not be shared
      // between separate combatants.

      const items = [
        ...combatant.inventory.weapons,
        ...combatant.inventory.armor,
        ...combatant.inventory.shields,
        ...combatant.inventory.ammunition,
        ...combatant.inventory.attachments,
        ...combatant.inventory.generalItems,
        ...combatant.cyberware.installedCyberware,
      ];

      const localIds = new Set<string>();

      for (const item of items) {
        if (localIds.has(item.id)) {
          continue;
        }

        localIds.add(item.id);

        if (encounterEquipmentIds.has(item.id)) {
          collector.error(
            "EQUIPMENT_SHARED_INSTANCE",
            path,
            `Equipment instance ${item.id} is shared between combatants.`,
          );
        }

        encounterEquipmentIds.add(item.id);
      }
    },
  );
  
    // COMBAT STATE VALIDATION

  collector.merge(
    validateCombatState(encounter, options),
  );

  return collector.result();
}
