import { WORKSPACE_INDEX } from "../../../content/catalog";
import { WeaponSummary } from "../WeaponSummary";

import {
  Crosshair,
  Shield,
  Package,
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
  getEquippedArmor,
  getWeaponAmmunition,
  resolveInspectorName,
  type InspectorCatalog,
} from "./inspector-data";

import {
  InspectorSection,
} from "./InspectorSection";

export interface CombatantEquipmentProps {
  combatant: CombatantInstance;
  catalog: InspectorCatalog;
}

export function CombatantEquipment({
  combatant,
  catalog,
}: CombatantEquipmentProps) {
  return (
    <>
      <InspectorSection
        title="Armor"
        icon={<Shield size={14} />}
        defaultOpen
      >
        <div className="grid grid-cols-2 gap-1">
          {(["head", "body"] as const).map(
            (location) => {
              const equipped =
                getEquippedArmor(
                  combatant,
                  location,
                );

              return (
                <div
                  key={location}
                  className="flex min-w-0 flex-col gap-1 rounded-tactical border border-fnf-border bg-fnf-elevated p-2"
                >
                  <span className="font-data text-[10px] uppercase text-fnf-muted">
                    {location}
                  </span>

                  {equipped.length === 0 ? (
                    <span className="font-tactical text-lg text-fnf-muted">
                      Unarmored
                    </span>
                  ) : (
                    equipped.map((armor) => (
                      <div
                        key={armor.id}
                        className="flex flex-col gap-0.5"
                      >
                        <span
                          className={[
                            "font-tactical text-xl",

                            "font-bold",

                            armor.currentSP === 0
                              ? "text-fnf-danger"
                              : "text-fnf-text",
                          ].join(" ")}
                        >
                          {armor.currentSP}
                          <span className="text-xs text-fnf-muted">
                            /{armor.maximumSP} SP
                          </span>
                        </span>

                        <span className="break-words text-[10px] text-fnf-muted">
                          {resolveInspectorName(
                            armor.definitionId,
                            catalog.armor,
                          )}
                        </span>
                      </div>
                    ))
                  )}

                  {equipped.length > 1 && (
                    <span className="text-[10px] text-fnf-warning">
                      Effective SP {Math.max(...equipped.map((piece) => piece.currentSP))}
                    </span>
                  )}
                </div>
              );
            },
          )}
        </div>

        {combatant.inventory.shields
          .filter((shield) => shield.equipped)
          .map((shield) => (
            <div
              key={shield.id}
              className="flex justify-between border border-fnf-border p-2 text-xs"
            >
              <span>Equipped shield</span>

              <span className="font-data">
                {shield.currentHP}/
                {shield.maximumHP} HP
              </span>
            </div>
          ))}
      </InspectorSection>

      <InspectorSection
        title="Weapons"
        icon={<Crosshair size={14} />}
        count={combatant.inventory.weapons.length}
        defaultOpen
      >
        {combatant.inventory.weapons.length === 0 && (
          <p className="text-xs text-fnf-muted">
            No weapons recorded.
          </p>
        )}

        {combatant.inventory.weapons.map(
          (weapon) => {
            const active =
              weapon.id ===
              combatant.loadout.activeWeaponId;

            const hands =
              combatant.loadout.hands
                .filter(
                  (assignment) =>
                    assignment.equipmentInstanceId ===
                    weapon.id,
                )
                .map(
                  (assignment) =>
                    formatStateLabel(
                      assignment.hand,
                    ),
                );

            const ammunition =
              getWeaponAmmunition(
                combatant,
                weapon.id,
              );

            return (
              <div
                key={weapon.id}
                className={[
                  "flex flex-col gap-2",

                  "rounded-tactical border p-2",

                  active
                    ? "border-fnf-friendly bg-fnf-elevated"
                    : "border-fnf-border bg-fnf-inset",
                ].join(" ")}
              >
                <div className="flex flex-wrap items-center gap-1">
                  <span className="flex-1 break-words font-tactical text-sm font-bold text-fnf-text">
                    {resolveInspectorName(
                      weapon.definitionId,
                      catalog.weapons,
                    )}
                  </span>

                  {active && (
                    <StatusLabel tone="friendly">
                      Active
                    </StatusLabel>
                  )}
                </div>

                <div className="flex flex-wrap gap-1">
                  <StatusLabel tone="neutral">
                    {formatStateLabel(
                      weapon.quality,
                    )}
                  </StatusLabel>

                  {weapon.droppedAt && <StatusLabel tone="danger">
                    Ground · {weapon.droppedAt.x}, {weapon.droppedAt.y}
                  </StatusLabel>}
                  {!weapon.droppedAt && !hands.length && <StatusLabel tone="neutral">Stowed</StatusLabel>}
                  {hands.length > 0 && (
                    <StatusLabel tone="neutral">
                      {hands.join(" + ")} hand
                    </StatusLabel>
                  )}

                  {weapon.malfunctioned && (
                    <StatusLabel tone="danger">
                      Malfunction
                    </StatusLabel>
                  )}
                </div>

                <div className="flex justify-between text-[10px]">
                  <span className="text-fnf-muted">
                    Condition
                  </span>

                  <span>
                    {formatStateLabel(
                      weapon.condition,
                    )}
                  </span>
                </div>

                <WeaponSummary weapon={weapon} />
                {WORKSPACE_INDEX.weapons.get(weapon.definitionId)?.ammunitionFeed.type !== "none" &&
                <div className="flex justify-between border-t border-fnf-border pt-1 text-xs">
                  <span className="text-fnf-muted">
                    Loaded rounds
                  </span>

                  <span className="font-data text-fnf-text">
                    {weapon.loadedAmmo.reduce(
                      (total, ammo) =>
                        total + ammo.quantity,
                      0,
                    )}
                  </span>
                </div>}

                {ammunition.map((ammo, index) => (
                  <div
                    key={`${ammo.definitionId}-${index}`}
                    className="flex flex-col gap-1 text-[10px]"
                  >
                    <span className="break-words text-fnf-muted">
                      {resolveInspectorName(
                        ammo.definitionId,
                        catalog.ammunition,
                      )}
                    </span>

                    <div className="flex justify-between font-data">
                      <span>
                        Loaded: {ammo.loaded}
                      </span>

                      <span>
                        Reserve: {ammo.reserve}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            );
          },
        )}
      </InspectorSection>

      <InspectorSection
        title="Reserve ammunition"
        icon={<Package size={14} />}
        count={
          combatant.inventory.ammunition.length
        }
      >
        {combatant.inventory.ammunition.length ===
          0 && (
          <p className="text-xs text-fnf-muted">
            No reserve ammunition.
          </p>
        )}

        {combatant.inventory.ammunition.map(
          (stack) => (
            <div
              key={stack.id}
              className="flex items-center justify-between gap-2 text-xs"
            >
              <span className="min-w-0 break-words">
                {resolveInspectorName(
                  stack.definitionId,
                  catalog.ammunition,
                )}
              </span>

              <span className="shrink-0 font-data">
                ×{stack.quantity}
              </span>
            </div>
          ),
        )}
      </InspectorSection>
    </>
  );
}
