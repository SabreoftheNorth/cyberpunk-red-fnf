
import {
  Crosshair,
  Footprints,
  Hand,
  PersonStanding,
  RotateCw,
  SkipForward,
  Target,
} from "lucide-react";

import type {
  Encounter,
  WeaponDefinition,
} from "../../domain/models";

import { Button } from "../../components/ui";

import { useUIStore } from "../../stores/ui-store";

import {
  getActiveCombatant,
  getCurrentActiveTurn,
  getMovementPresentation,
  getActionPresentation,
  getActiveWeaponProfiles,
  getExecutionBlockReason,
} from "./action-presentation";

interface ActionToolbarProps {
  encounter: Encounter;
  weapons: readonly WeaponDefinition[];
}

export function ActionToolbar({
  encounter,
  weapons,
}: ActionToolbarProps) {
  const profileId = useUIStore(
    (state) => state.combat.selectedAttackProfileId,
  );

  const selectAttackProfile = useUIStore(
    (state) => state.selectAttackProfile,
  );

  const actor = getActiveCombatant(encounter);

  const turn = getCurrentActiveTurn(encounter);

  const movement = getMovementPresentation(
    turn?.movement.standard ?? null,
  );

  const runMovement = getMovementPresentation(
    turn?.movement.run ?? null,
  );

  const action = getActionPresentation(turn);

  const weaponState = getActiveWeaponProfiles(
    encounter,
    weapons,
  );

  const selectedProfile =
    weaponState.profiles.find(
      (profile) => profile.id === profileId,
    ) ??
    weaponState.profiles[0] ??
    null;

  const blockReason =
    getExecutionBlockReason(encounter);

  const actions = [
    {
      label: "Move",
      icon: <Footprints size={14} />,
    },
    {
      label: "Attack",
      icon: <Crosshair size={14} />,
    },
    {
      label: "Aimed",
      icon: <Target size={14} />,
    },
    {
      label: "Reload",
      icon: <RotateCw size={14} />,
    },
    {
      label: "Run",
      icon: <PersonStanding size={14} />,
    },
    {
      label: "Hold",
      icon: <Hand size={14} />,
    },
    {
      label: "End Turn",
      icon: <SkipForward size={14} />,
    },
  ];

  return (
    <section className="flex min-h-0 min-w-0 flex-col gap-1 overflow-auto rounded-panel border border-fnf-border bg-fnf-surface px-2 py-1">

      {/* Active turn information */}

      <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 text-xs">

        <span className="font-tactical font-bold uppercase text-fnf-primary">
          {actor?.identity.name ?? "No active combatant"}
        </span>

        <span className="font-data text-fnf-muted">
          MOVE:{" "}
          <span className="text-fnf-text">
            {movement
              ? `${movement.remaining}/${movement.granted}`
              : "—"}
          </span>
        </span>

        {runMovement && (
          <span className="font-data text-fnf-muted">
            RUN:{" "}
            <span className="text-fnf-text">
              {runMovement.remaining}/{runMovement.granted}
            </span>
          </span>
        )}

        <span className="font-data text-fnf-muted">
          ACTION:{" "}
          <span className="text-fnf-text">
            {action.label}
          </span>
        </span>

        <span className="font-data text-fnf-muted">
          ATTACK CAPACITY:{" "}
          <span className="text-fnf-text">
            {action.remainingAttackCapacity}/2
          </span>
        </span>

        <span className="ml-auto font-data text-[10px] text-fnf-warning">
          READ-ONLY
        </span>
      </div>

      {/* Action controls */}

      <div className="flex shrink-0 items-center gap-1 overflow-x-auto">

        <select
          aria-label="Attack profile"
          value={selectedProfile?.id ?? ""}
          disabled={
            !turn || weaponState.profiles.length === 0
          }
          onChange={(event) =>
            selectAttackProfile(
              event.target.value || null,
            )
          }
          className="h-7 max-w-48 shrink-0 rounded-tactical border border-fnf-border bg-fnf-inset px-2 text-xs text-fnf-text disabled:opacity-40"
        >
          {weaponState.profiles.length === 0 && (
            <option value="">
              No attack profile
            </option>
          )}

          {weaponState.profiles.map((profile) => (
            <option
              key={profile.id}
              value={profile.id}
            >
              {profile.name}
            </option>
          ))}
        </select>

        {actions.map((item) => (
          <span
            key={item.label}
            title={blockReason}
            className="shrink-0"
          >
            <Button
              size="sm"
              variant="secondary"
              icon={item.icon}
              disabled
            >
              {item.label}
            </Button>
          </span>
        ))}
      </div>

      {/* Selected attack profile information */}

      <div className="flex shrink-0 flex-wrap items-center gap-x-3 font-data text-[10px] text-fnf-muted">

        {selectedProfile && (
          <>
            <span>
              {weaponState.definition?.name}
            </span>

            <span>
              ROF: {selectedProfile.rateOfFire}
            </span>

            <span>
              AMMO: {selectedProfile.ammunitionCost}
            </span>

            <span>
              AIMED:{" "}
              {selectedProfile.allowsAimedShot
                ? "YES"
                : "NO"}
            </span>
          </>
        )}

        <span className="ml-auto text-fnf-warning">
          {blockReason}
        </span>
      </div>
    </section>
  );
}
