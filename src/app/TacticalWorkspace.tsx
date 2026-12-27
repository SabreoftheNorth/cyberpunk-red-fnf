
import {
  useId,
  useState,
} from "react";

import {
  Activity,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Grid3X3,
  Move,
  RotateCcw,
  Shield,
  Target,
  Terminal,
  Timer,
  Users,
  Footprints,
  Hand,
  ChevronRight,
} from "lucide-react";

import {
  AppShell,
  AppHeader,
  WorkspacePlaceholder,
} from "../components/layout";

import {
  Button,
  Panel,
  StatusLabel,
} from "../components/ui";

export interface TacticalWorkspaceProps {
  onOpenDesignPreview: () => void;
}

export function TacticalWorkspace({
  onOpenDesignPreview,
}: TacticalWorkspaceProps) {
  const [logCollapsed, setLogCollapsed] =
    useState(false);

  const logContentId = useId();

  return (
    <AppShell
      logCollapsed={logCollapsed}

      /* =====================================
         APPLICATION HEADER
         ===================================== */

      header={
        <AppHeader
          onOpenDesignPreview={
            onOpenDesignPreview
          }
        />
      }

      /* =====================================
         INITIATIVE TIMELINE
         ===================================== */

      initiative={
        <section
          className={[
            "flex min-h-0 min-w-0 items-stretch",

            "rounded-panel border border-fnf-border",

            "bg-fnf-surface",
          ].join(" ")}
        >
          <div
            className={[
              "flex w-32 shrink-0 flex-col",

              "justify-center gap-1 px-3",

              "border-r border-fnf-border",
            ].join(" ")}
          >
            <div className="flex items-center gap-2">
              <Timer
                size={13}
                className="text-fnf-primary"
                aria-hidden="true"
              />

              <span className="font-tactical text-xs font-bold uppercase tracking-widest text-fnf-primary">
                Round 00
              </span>
            </div>

            <span className="font-data text-xl leading-none text-fnf-text">
              00:00
            </span>

            <span className="font-data text-[9px] uppercase text-fnf-muted">
              Combat time
            </span>
          </div>

          <div className="flex min-w-0 flex-1 items-center justify-center px-3">
            <div className="flex items-center gap-3 text-fnf-muted">
              <Activity
                size={20}
                aria-hidden="true"
              />

              <div>
                <p className="font-tactical text-sm font-bold uppercase tracking-widest">
                  Initiative Timeline
                </p>

                <p className="text-xs">
                  Combat has not started.
                </p>
              </div>
            </div>
          </div>
        </section>
      }

      /* =====================================
         COMBATANT ROSTER
         ===================================== */

      roster={
        <Panel
          title="Combatants"
          icon={<Users size={15} />}
          headerActions={
            <span className="font-data text-xs text-fnf-muted">
              00
            </span>
          }
        >
          <WorkspacePlaceholder
            title="Empty Roster"
            description="Combatants will appear here when an encounter is loaded."
            icon={<Users size={30} />}
          />
        </Panel>
      }

      /* =====================================
         BATTLEFIELD
         ===================================== */

      battlefield={
        <Panel
          title="Battlefield"
          icon={<Grid3X3 size={15} />}
          contentClassName="!p-0"
          headerActions={
            <StatusLabel tone="neutral">
              Preview
            </StatusLabel>
          }
        >
          <div
            className={[
              "fnf-battlefield-placeholder",

              "flex h-full min-h-0 min-w-0",

              "items-center justify-center",
            ].join(" ")}
          >
            <div
              className={[
                "mx-4 w-full max-w-72",

                "rounded-panel border",

                "border-fnf-border-strong",

                "bg-fnf-background/95",

                "px-4 py-5 shadow-tactical",
              ].join(" ")}
            >
              <WorkspacePlaceholder
                title="Tactical Viewport"
                description="The interactive battlefield will be initialized in a subsequent milestone."
                icon={<Crosshair size={36} />}
              />
            </div>
          </div>
        </Panel>
      }

      /* =====================================
         COMBATANT INSPECTOR
         ===================================== */

      inspector={
        <Panel
          title="Inspector"
          icon={<Shield size={15} />}
        >
          <WorkspacePlaceholder
            title="No Selection"
            description="Select a combatant to inspect their statistics, equipment and resources."
            icon={<Target size={32} />}
          />
        </Panel>
      }

      /* =====================================
         ACTION TOOLBAR
         ===================================== */

      actions={
        <section
          className={[
            "flex min-w-0 flex-wrap",

            "items-center gap-2 p-2",

            "rounded-panel border",

            "border-fnf-border bg-fnf-surface",
          ].join(" ")}
        >
          <div
            className={[
              "flex shrink-0 flex-col",

              "justify-center gap-1 px-2",
            ].join(" ")}
          >
            <span className="font-tactical text-xs font-bold uppercase tracking-widest text-fnf-primary">
              Actions
            </span>

            <span className="font-data text-[9px] uppercase text-fnf-muted">
              No active turn
            </span>
          </div>

          <div
            className={[
              "flex min-w-0 flex-1 flex-wrap",

              "items-center gap-2",

              "border-l border-fnf-border pl-2",
            ].join(" ")}
          >
            <Button
              variant="friendly"
              icon={<Move size={15} />}
              disabled
            >
              Move
            </Button>

            <Button
              variant="danger"
              icon={<Crosshair size={15} />}
              disabled
            >
              Attack
            </Button>

            <Button
              variant="danger"
              icon={<Target size={15} />}
              disabled
            >
              Aimed
            </Button>

            <Button
              icon={<RotateCcw size={15} />}
              disabled
            >
              Reload
            </Button>

            <Button
              icon={<Footprints size={15} />}
              disabled
            >
              Run
            </Button>

            <Button
              icon={<Hand size={15} />}
              disabled
            >
              Hold
            </Button>
          </div>

          <Button
            variant="primary"
            icon={<ChevronRight size={16} />}
            disabled
          >
            End Turn
          </Button>
        </section>
      }

      /* =====================================
         COMBAT LOG
         ===================================== */

      log={
        <section
          className={[
            "flex min-h-0 min-w-0 flex-col",

            "overflow-hidden rounded-panel",

            "border border-fnf-border",

            "bg-fnf-surface",
          ].join(" ")}
        >
          <button
            type="button"
            aria-expanded={!logCollapsed}
            aria-controls={logContentId}
            onClick={() =>
              setLogCollapsed(
                (current) => !current,
              )
            }
            className={[
              "flex h-[34px] shrink-0",

              "items-center justify-between",

              "gap-2 px-3 text-left",

              "bg-fnf-elevated/50",

              "hover:bg-fnf-hover",

              "transition-colors",
            ].join(" ")}
          >
            <span className="flex items-center gap-2 text-fnf-primary">
              <Terminal
                size={15}
                aria-hidden="true"
              />

              <span className="font-tactical text-sm font-bold uppercase tracking-widest">
                Combat Log
              </span>
            </span>

            <span className="flex items-center gap-2 text-fnf-muted">
              <span className="font-data text-[10px] uppercase">
                {logCollapsed
                  ? "Expand"
                  : "Collapse"}
              </span>

              {logCollapsed ? (
                <ChevronUp
                  size={15}
                  aria-hidden="true"
                />
              ) : (
                <ChevronDown
                  size={15}
                  aria-hidden="true"
                />
              )}
            </span>
          </button>

          <div
            id={logContentId}
            hidden={logCollapsed}
            className={[
              "min-h-0 flex-1 overflow-auto",

              "border-t border-fnf-border",

              "px-3 py-2",

              "font-data text-xs leading-relaxed",
            ].join(" ")}
          >
            <p className="text-fnf-success">
              [SYSTEM] Tactical workspace initialized.
            </p>

            <p className="text-fnf-success">
              [SYSTEM] Interface regions registered.
            </p>

            <p className="text-fnf-muted">
              [SYSTEM] Awaiting encounter initialization.
            </p>

            <p className="text-fnf-muted">
              [DEV] Phase 0.5.2 — Application shell.
            </p>
          </div>
        </section>
      }
    />
  );
}
