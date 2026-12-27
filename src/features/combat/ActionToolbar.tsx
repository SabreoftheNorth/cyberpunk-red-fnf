
import { useState } from "react";

import {
  Move,
  Crosshair,
  Target,
  RotateCcw,
  Footprints,
  Hand,
  ChevronRight,
} from "lucide-react";

import type {
  Encounter,
  WeaponDefinition,
} from "../../domain/models";

import {
  RED_ATTACK_ACTION_CAPACITY,
} from "../../domain/models";

import {
  Button,
} from "../../components/ui";

import {
  getActiveCombatant,
  getCurrentActiveTurn,
  getMovementPresentation,
  getActionPresentation,
  getActiveWeaponProfiles,
  getExecutionBlockReason,
} from "./action-presentation";

export interface ActionToolbarProps {
  encounter: Encounter;
  weapons: readonly WeaponDefinition[];
}

const ACTION_CONTROLS = [
  { label: "Move", icon: Move },
  { label: "Attack", icon: Crosshair },
  { label: "Aimed", icon: Target },
  { label: "Reload", icon: RotateCcw },
  { label: "Run", icon: Footprints },
  { label: "Hold", icon: Hand },
  { label: "End Turn", icon: ChevronRight },
] as const;

export function ActionToolbar({
  encounter,
  weapons,
}: ActionToolbarProps) {
  const actor = getActiveCombatant(encounter);

  const turn = getCurrentActiveTurn(encounter);

  const movement = getMovementPresentation(
    turn?.movement.standard ?? null,
  );

  const run = getMovementPresentation(
    turn?.movement.run ?? null,
  );

  const action = getActionPresentation(turn);

  const weapon = getActiveWeaponProfiles(
    encounter,
    weapons,
  );

  const [profileId, setProfileId] =
    useState("");

  const selectedProfile =
    weapon.profiles.find(
      (profile) => profile.id === profileId,
    ) ??
    weapon.profiles[0] ??
    null;

  const reason =
    getExecutionBlockReason(encounter);

  return (
    <section
      className="flex min-h-0 min-w-0 flex-col gap-1 overflow-auto rounded-panel border border-fnf-border bg-fnf-surface px-2 py-1"
    >
      <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 font-data text-[10px]">
        <span className="text-fnf-primary">
          ACTIVE:{" "}
          <span className="text-fnf-text">
            {actor?.identity.name ?? "None"}
          </span>
        </span>

        <span className="text-fnf-muted">
          MOVE:{" "}
          <span className="text-fnf-friendly">
            {movement
              ? `${movement.remaining}/${movement.granted}`
              : "—"}
          </span>
        </span>

        {run && (
          <span className="text-fnf-muted">
            RUN:{" "}
            <span className="text-fnf-friendly">
              {run.remaining}/{run.granted}
            </span>
          </span>
        )}

        <span className="text-fnf-muted">
          ACTION:{" "}
          <span className="text-fnf-text">
            {action.label}
          </span>
        </span>

        <span className="text-fnf-muted">
          ATTACK CAPACITY:{" "}
          <span className="text-fnf-text">
            {turn
              ? `${action.remainingAttackCapacity}/${RED_ATTACK_ACTION_CAPACITY}`
              : "—"}
          </span>
        </span>

        <span className="ml-auto text-fnf-warning">
          READ-ONLY
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-1 overflow-x-auto">
        <label className="flex shrink-0 items-center gap-1">
          <span className="sr-only">
            Attack profile
          </span>

          <select
            aria-label="Attack profile"
            value={selectedProfile?.id ?? ""}
            disabled={
              !turn ||
              weapon.profiles.length === 0
            }
            onChange={(event) =>
              setProfileId(event.target.value)
            }
            className="max-w-40 rounded-tactical border border-fnf-border bg-fnf-inset px-2 py-1 font-data text-xs text-fnf-text disabled:opacity-40"
          >
            {weapon.profiles.length === 0 && (
              <option value="">
                No weapon profile
              </option>
            )}

            {weapon.profiles.map((profile) => (
              <option
                key={profile.id}
                value={profile.id}
              >
                {profile.name}
              </option>
            ))}
          </select>
        </label>

        <div className="mx-1 h-5 w-px shrink-0 bg-fnf-border" />

        {ACTION_CONTROLS.map(
          ({ label, icon: Icon }) => (
            <span
              key={label}
              title={reason}
              className="shrink-0"
            >
              <Button
                size="sm"
                variant={
                  label === "End Turn"
                    ? "primary"
                    : label === "Move"
                      ? "friendly"
                      : label === "Attack" ||
                          label === "Aimed"
                        ? "danger"
                        : "secondary"
                }
                icon={<Icon size={14} />}
                disabled
              >
                {label}
              </Button>
            </span>
          ),
        )}
      </div>

      <div className="flex shrink-0 flex-wrap gap-x-3 font-data text-[9px] text-fnf-muted">
        {selectedProfile && (
          <span>
            {weapon.definition?.name} ·{" "}
            ROF {selectedProfile.rateOfFire} ·{" "}
            Ammo cost {selectedProfile.ammunitionCost} ·{" "}
            Aimed:{" "}
            {selectedProfile.allowsAimedShot
              ? "Supported"
              : "Not supported"}
          </span>
        )}

        <span>{reason}</span>
      </div>
    </section>
  );
}
