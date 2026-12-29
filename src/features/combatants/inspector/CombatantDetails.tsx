import { bodyTable } from "../../../domain/rules/trauma";
import { resolveSheet } from "../../../domain/rules";
import { WORKSPACE_INDEX } from "../../../content/catalog";

import {
  BookOpen,
  Cpu,
  AlertTriangle,
  Zap,
} from "lucide-react";

import type {
  CombatantInstance,
} from "../../../domain/models";

import {
  StatusLabel,
} from "../../../components/ui";

import {
  formatStateLabel,
} from "../presentation";

import {
  getInspectorSkills,
  resolveInspectorName,
  type InspectorCatalog,
} from "./inspector-data";

import {
  InspectorSection,
} from "./InspectorSection";

export interface CombatantDetailsProps {
  combatant: CombatantInstance;
  catalog: InspectorCatalog;
}

export function CombatantDetails({
  combatant,
  catalog,
}: CombatantDetailsProps) {
  const sheet = resolveSheet(combatant, WORKSPACE_INDEX.armor);
  const skills =
    getInspectorSkills(
      combatant,
      catalog,
    );

  return (
    <>
      <InspectorSection
        title="Skills"
        icon={<BookOpen size={14} />}
        count={skills.length}
      >
        {skills.length === 0 && (
          <p className="text-xs text-fnf-muted">
            No skill entries recorded.
          </p>
        )}

        {skills.length > 0 && <p className="text-[10px] text-fnf-muted">Sheet value → current Skill Base</p>}
        {skills.map((skill) => {
          const def = WORKSPACE_INDEX.skills?.get(skill.id);
          const base = def && sheet.skill(def, skill.specialization ?? undefined);
          return (
            <div
              key={`${skill.id}-${skill.specialization ?? ""}`}
              className="flex items-center gap-2 border-b border-fnf-border pb-1 last:border-b-0"
            >
              <div className="min-w-0 flex-1">
                <span className="break-words text-xs">
                  {skill.name}
                </span>

                {skill.specialization && (
                  <p className="text-[10px] text-fnf-muted">
                    {skill.specialization}
                  </p>
                )}
              </div>

              <span className="font-data text-[9px] text-fnf-muted">
                {skill.mode === "level"
                  ? "LVL"
                  : "BASE"}
              </span>

              <span className="font-data text-sm text-fnf-text">
                {skill.value}
                {base && <span className="ml-2 text-fnf-friendly">→ {base.finalBase}</span>}
              </span>
            </div>
          );
        })}
      </InspectorSection>

      <InspectorSection
        title="Role abilities"
        icon={<Cpu size={14} />}
        count={combatant.roles.roles.length}
      >
        {combatant.roles.roles.length === 0 && (
          <p className="text-xs text-fnf-muted">
            No roles recorded.
          </p>
        )}

        {combatant.roles.roles.map((role) => {
          const definition =
            catalog.roles?.find(
              (item) => item.id === role.roleId,
            );

          return (
            <div
              key={role.roleId}
              className="flex flex-col gap-1 border border-fnf-border p-2"
            >
              <div className="flex justify-between gap-2">
                <span className="font-tactical font-bold">
                  {definition?.name ??
                    formatStateLabel(role.roleId)}
                </span>

                <span className="font-data text-xs">
                  Rank {role.rank}
                </span>
              </div>

              {definition?.abilityName && (
                <span className="text-xs text-fnf-muted">
                  {definition.abilityName}
                </span>
              )}

              {combatant.roles.resources
                .filter(
                  (resource) =>
                    resource.roleId ===
                    role.roleId,
                )
                .map((resource) => (
                  <div
                    key={resource.id}
                    className="flex justify-between gap-2 text-xs"
                  >
                    <span>{resource.name}</span>

                    <span className="font-data">
                      {resource.current}
                      {resource.maximum !== undefined
                        ? `/${resource.maximum}`
                        : ""}
                    </span>
                  </div>
                ))}

              {combatant.roles.allocations
                .filter(
                  (allocation) =>
                    allocation.roleId ===
                    role.roleId,
                )
                .map((allocation) => (
                  <div
                    key={allocation.id}
                    className="flex justify-between gap-2 text-[10px]"
                  >
                    <span className="break-words text-fnf-muted">
                      {allocation.abilityId}
                    </span>

                    <span className="font-data">
                      {allocation.points}
                    </span>
                  </div>
                ))}
            </div>
          );
        })}
      </InspectorSection>

      <InspectorSection
        title="Critical injuries"
        icon={<AlertTriangle size={14} />}
        count={combatant.injuries.length}
        defaultOpen={
          combatant.injuries.length > 0
        }
      >
        {combatant.injuries.length === 0 && (
          <p className="text-xs text-fnf-muted">
            No critical injuries recorded.
          </p>
        )}

        {combatant.injuries.map((injury) => (
          <div
            key={injury.id}
            className="flex flex-col gap-1 border border-fnf-border p-2"
          >
            <span className="break-words font-tactical text-sm font-bold text-fnf-danger">
              {bodyTable.find(i => i.id === injury.definitionId)?.name ?? resolveInspectorName(
                injury.definitionId,
                catalog.injuries,
              )}
            </span>

            <span className="text-[10px] text-fnf-muted">
              {bodyTable.find(i => i.id === injury.definitionId)?.effect} · {formatStateLabel(injury.location)}
              {injury.side
                ? ` · ${formatStateLabel(injury.side)}`
                : ""}
            </span>

            <div>
              <StatusLabel
                tone={
                  injury.treatmentState ===
                  "treated"
                    ? "success"
                    : "warning"
                }
              >
                {formatStateLabel(
                  injury.treatmentState,
                )}
              </StatusLabel>
            </div>

            {injury.notes && (
              <p className="text-xs text-fnf-muted">
                {injury.notes}
              </p>
            )}
          </div>
        ))}
      </InspectorSection>

      <InspectorSection
        title="Status effects"
        icon={<Zap size={14} />}
        count={combatant.statusEffects.length}
        defaultOpen={
          combatant.statusEffects.length > 0
        }
      >
        {combatant.statusEffects.length === 0 && (
          <p className="text-xs text-fnf-muted">
            No active status effects.
          </p>
        )}

        {combatant.statusEffects.map(
          (effect) => (
            <div
              key={effect.id}
              className="flex flex-col gap-1 border border-fnf-border p-2"
            >
              <span className="break-words font-tactical text-sm font-bold">
                {effect.definitionId === "sheet-effect" ? "Sheet effect" : resolveInspectorName(
                  effect.definitionId,
                  catalog.statusEffects,
                )}
              </span>

              <span className="text-[10px] text-fnf-muted">
                {formatStateLabel(
                  effect.duration.type,
                )}
              </span>

              {[...effect.statModifiers, ...effect.skillModifiers].map((mod) => (
                <span key={mod.id} className="font-data text-[11px]">
                  {"stat" in mod ? mod.stat : resolveInspectorName(mod.skillId, catalog.skills)}
                  {" "}{mod.value > 0 ? "+" : ""}{mod.value}
                </span>
              ))}
              {effect.notes && (
                <p className="text-xs text-fnf-muted">
                  {effect.notes}
                </p>
              )}
            </div>
          ),
        )}
      </InspectorSection>
    </>
  );
}
