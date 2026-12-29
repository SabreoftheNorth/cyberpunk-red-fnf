import type {
  ArmorDefinition, CombatantInstance, HealthState, SkillDefinition, StatBlock,
  StatModifier, WoundState,
} from "../models";
import { moveLoss } from "./trauma";
import { STAT_KEYS } from "../models";
import { resolveEffectiveStats, type EffectiveStatBlockOptions } from "./effective-stats";
import { resolveSkillBase } from "./skill-base";

// Core pp. 79–80. Use permanent sheet STATs here. Temporary modifiers
// do not rewrite a copied character's resource pools.
export function deriveSheetValues({ BODY, WILL, EMP }: StatBlock) {
  const maximumHP = 10 + 5 * Math.ceil((BODY + WILL) / 2);
  const humanity = EMP * 10;
  if (![BODY, WILL, EMP, maximumHP, humanity].every(
    (value) => Number.isSafeInteger(value) && value >= 0,
  )) throw new RangeError("Invalid STAT for derived sheet values.");
  return { maximumHP, humanity, deathSave: BODY };
}

// Core pp. 79, 186. Information only. No death rolls or state changes.
export function getWoundSummary(health: HealthState) {
  const { maximum, current } = health.hitPoints;
  const seriousThreshold = Math.ceil(maximum / 2);
  const state: WoundState = health.lifeState === "dead" ? "dead"
    : current < 1 ? "mortally-wounded"
    : current < seriousThreshold ? "seriously-wounded"
    : current < maximum ? "lightly-wounded" : "unwounded";
  return { state, seriousThreshold };
}

export function resolveSheet(
  actor: CombatantInstance,
  armor: ReadonlyMap<string, ArmorDefinition>,
) {
  // Core pp. 96, 184–185. SP and the penalty are independent.
  const sp = { head: 0, body: 0 };
  let armorPenalty = 0;
  for (const piece of actor.inventory.armor) {
    if (!piece.equipped) continue;
    const definition = armor.get(piece.definitionId);
    if (!definition) throw new Error("Unknown worn armor: " + piece.definitionId);
    sp[piece.location] = Math.max(sp[piece.location], piece.currentSP);
    armorPenalty = Math.min(armorPenalty, definition.armorPenalty);
  }

  const extra: StatModifier[] = actor.statusEffects.flatMap((effect) => effect.statModifiers);
  const options: EffectiveStatBlockOptions = {};
  for (const stat of STAT_KEYS) options[stat] = { additionalModifiers: extra };
  if (armorPenalty !== 0) {
    for (const stat of ["REF", "DEX", "MOVE"] as const) {
      extra.push({ id: "worn-armor:" + stat, stat, value: armorPenalty, source: "Worn armor" });
      options[stat] = { additionalModifiers: extra, minimum: 0 };
    }
  }

  // Core p. 80. Preserve original EMP. Negative HUM needs owner review.
  if (actor.humanity && actor.humanity.current >= 0) {
    const adjustment = Math.floor(actor.humanity.current / 10) - actor.stats.base.EMP;
    if (adjustment !== 0) {
      extra.push({ id: "current-humanity", stat: "EMP", value: adjustment, source: "Humanity" });
    }
  }
  const loss = moveLoss(actor);
  if (loss) {
    extra.push({ id: "medical:move", stat: "MOVE", value: -loss, source: "Wounds and injuries" });
    options.MOVE = { additionalModifiers: extra, minimum: 1 };
  }
  const stats = resolveEffectiveStats(actor.stats, options);
  const skillModifiers = [
    ...actor.skillModifiers, ...actor.statusEffects.flatMap((effect) => effect.skillModifiers),
  ];

  // Core pp. 128, 130, 412. The existing resolver applies only the STAT
  // delta for recorded bases and excludes already included modifier IDs.
  function skill(definition: SkillDefinition, specialization?: string) {
    return resolveSkillBase(definition, actor.stats, actor.skills, {
      specialization, statOptions: options[definition.stat], skillModifiers,
    });
  }

  return { sp, armorPenalty, stats, skill, skillModifiers };
}
