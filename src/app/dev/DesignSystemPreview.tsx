
import { useState } from "react";

import {
  Crosshair,
  Move,
  RotateCcw,
  ChevronRight,
  Activity,
  Shield,
  Terminal,
  Palette,
  Zap,
} from "lucide-react";

import {
  Button,
  Panel,
  Meter,
  StatusLabel,
} from "../../components/ui";

const PALETTE = [
  {
    name: "Background",
    value: "#090d12",
    className: "bg-fnf-background",
  },
  {
    name: "Surface",
    value: "#111923",
    className: "bg-fnf-surface",
  },
  {
    name: "Elevated",
    value: "#192631",
    className: "bg-fnf-elevated",
  },
  {
    name: "Primary",
    value: "#e8bd59",
    className: "bg-fnf-primary",
  },
  {
    name: "Friendly",
    value: "#39c6d6",
    className: "bg-fnf-friendly",
  },
  {
    name: "Hostile",
    value: "#e56b65",
    className: "bg-fnf-hostile",
  },
  {
    name: "Success",
    value: "#70c997",
    className: "bg-fnf-success",
  },
  {
    name: "Neutral",
    value: "#8295a5",
    className: "bg-fnf-neutral",
  },
];

const MAXIMUM_HP = 35;

function App() {
  const [hp, setHP] = useState(MAXIMUM_HP);

  const [ammo, setAmmo] = useState(8);

  const [lastAction, setLastAction] =
    useState("Design system initialized.");

  function resetPreview() {
    setHP(MAXIMUM_HP);

    setAmmo(8);

    setLastAction("Preview values reset.");
  }

  function previewAttack() {
    if (ammo <= 0) {
      return;
    }

    setAmmo((current) =>
      Math.max(0, current - 1),
    );

    setLastAction(
      "Attack button interaction tested.",
    );
  }

  function previewDamage() {
    setHP((current) => current - 5);

    setLastAction(
      "HP meter interaction tested.",
    );
  }

  return (
    <main className="min-h-screen bg-fnf-background text-fnf-text">

      {/* APPLICATION HEADER */}

      <header className="border-b border-fnf-border bg-fnf-surface">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-4">

          <div className="flex items-center gap-4">
            <Crosshair
              size={32}
              className="shrink-0 text-fnf-primary"
            />

            <div>
              <h1 className="font-tactical text-2xl font-bold uppercase tracking-widest text-fnf-primary">
                Friday Night Firefight
              </h1>

              <p className="font-data text-[10px] uppercase tracking-wider text-fnf-muted">
                Cyberpunk RED // Tactical Companion
              </p>
            </div>
          </div>

          <StatusLabel
            tone="primary"
            indicator
          >
            Development
          </StatusLabel>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl flex-col gap-4 p-6">

        {/* MILESTONE INFORMATION */}

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-data text-xs text-fnf-muted">
              PHASE 0.5.1
            </p>

            <h2 className="font-tactical text-3xl font-bold uppercase tracking-wider">
              Interface Design System
            </h2>

            <p className="mt-1 text-sm text-fnf-muted">
              Visual primitives and interaction preview.
            </p>
          </div>

          <Button
            icon={<RotateCcw size={14} />}
            onClick={resetPreview}
          >
            Reset Preview
          </Button>
        </div>

        {/* COLOR PALETTE */}

        <Panel
          title="Color Palette"
          icon={<Palette size={16} />}
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
            {PALETTE.map((color) => (
              <div
                key={color.name}
                className="flex flex-col gap-1"
              >
                <div
                  className={[
                    "h-14 rounded-tactical",

                    "border border-fnf-border-strong",

                    color.className,
                  ].join(" ")}
                />

                <span className="text-xs">
                  {color.name}
                </span>

                <span className="font-data text-[10px] text-fnf-muted">
                  {color.value.toUpperCase()}
                </span>
              </div>
            ))}
          </div>
        </Panel>

        {/* TYPOGRAPHY */}

        <Panel
          title="Typography"
          accent="default"
        >
          <div className="grid gap-6 md:grid-cols-3">

            <div>
              <p className="mb-2 text-xs text-fnf-muted">
                Rajdhani / Tactical
              </p>

              <p className="font-tactical text-3xl font-bold uppercase tracking-widest text-fnf-primary">
                Combat Ready
              </p>
            </div>

            <div>
              <p className="mb-2 text-xs text-fnf-muted">
                Inter / Interface
              </p>

              <p className="font-interface text-sm leading-relaxed">
                Select a combatant to inspect
                equipment, resources and status.
              </p>
            </div>

            <div>
              <p className="mb-2 text-xs text-fnf-muted">
                JetBrains Mono / Data
              </p>

              <p className="font-data text-lg text-fnf-friendly">
                1D10 + 14 = 22
              </p>

              <p className="font-data text-xs text-fnf-muted">
                0123456789
              </p>
            </div>

          </div>
        </Panel>

        <div className="grid gap-4 lg:grid-cols-3">

          {/* COMBATANT PREVIEW */}

          <Panel
            title="Combatant Preview"
            icon={<Activity size={16} />}
            accent="friendly"
          >
            <div className="flex flex-col gap-4">

              <div>
                <h3 className="font-tactical text-xl font-bold uppercase text-fnf-friendly">
                  Vilde Østenstad
                </h3>

                <p className="text-xs text-fnf-muted">
                  Synthetic UI fixture
                </p>
              </div>

              <Meter
                label="Hit Points"
                value={hp}
                maximum={MAXIMUM_HP}
                tone={
                  hp <= 0
                    ? "danger"
                    : hp <= 17
                      ? "warning"
                      : "success"
                }
              />

              <Meter
                label="Body SP"
                value={11}
                maximum={11}
                tone="friendly"
              />

              <Meter
                label="Luck"
                value={3}
                maximum={3}
                tone="primary"
              />

              <Meter
                label="Movement"
                value={7}
                maximum={7}
                tone="friendly"
              />

              <Button
                variant="danger"
                size="sm"
                onClick={previewDamage}
              >
                Preview HP −5
              </Button>
            </div>
          </Panel>

          {/* ACTION BUTTON PREVIEW */}

          <Panel
            title="Action Controls"
            icon={<Crosshair size={16} />}
          >
            <div className="flex flex-col gap-3">

              <Button
                variant="friendly"
                icon={<Move size={16} />}
                fullWidth
                onClick={() =>
                  setLastAction(
                    "Move button interaction tested.",
                  )
                }
              >
                Move
              </Button>

              <Button
                variant="danger"
                icon={<Crosshair size={16} />}
                fullWidth
                disabled={ammo <= 0}
                onClick={previewAttack}
              >
                Attack
              </Button>

              <Button
                variant="secondary"
                icon={<RotateCcw size={16} />}
                fullWidth
                onClick={() => {
                  setAmmo(8);

                  setLastAction(
                    "Reload button interaction tested.",
                  );
                }}
              >
                Reload
              </Button>

              <Button
                variant="primary"
                icon={<ChevronRight size={16} />}
                fullWidth
                onClick={() =>
                  setLastAction(
                    "End Turn button interaction tested.",
                  )
                }
              >
                End Turn
              </Button>

              <Button
                variant="ghost"
                icon={<Zap size={16} />}
                fullWidth
                disabled
              >
                Unavailable Action
              </Button>

              <Meter
                label="Ammunition"
                value={ammo}
                maximum={8}
                tone="friendly"
              />
            </div>
          </Panel>

          {/* STATUS LABEL PREVIEW */}

          <Panel
            title="Status Indicators"
            icon={<Shield size={16} />}
          >
            <div className="flex flex-wrap gap-2">
              <StatusLabel
                tone="friendly"
                indicator
              >
                Friendly
              </StatusLabel>

              <StatusLabel
                tone="hostile"
                indicator
              >
                Hostile
              </StatusLabel>

              <StatusLabel tone="neutral">
                Neutral
              </StatusLabel>

              <StatusLabel tone="success">
                Ready
              </StatusLabel>

              <StatusLabel tone="warning">
                Warning
              </StatusLabel>

              <StatusLabel tone="danger">
                Critical
              </StatusLabel>

              <StatusLabel tone="primary">
                Active Turn
              </StatusLabel>
            </div>

            <div className="mt-5 border-t border-fnf-border pt-4">
              <p className="text-xs leading-relaxed text-fnf-muted">
                Status labels communicate presentation
                state. Actual gameplay conditions will
                be provided by the domain engine.
              </p>
            </div>
          </Panel>
        </div>

        {/* LOG PREVIEW */}

        <Panel
          title="System Log"
          icon={<Terminal size={16} />}
          accent="default"
        >
          <div
            aria-live="polite"
            className="font-data text-xs leading-relaxed"
          >
            <p className="text-fnf-success">
              [SYSTEM] Design tokens loaded.
            </p>

            <p className="text-fnf-success">
              [SYSTEM] UI primitives initialized.
            </p>

            <p className="text-fnf-muted">
              [PREVIEW] {lastAction}
            </p>
          </div>
        </Panel>

        <footer className="border-t border-fnf-border py-3 font-data text-[10px] uppercase tracking-wider text-fnf-muted">
          Phase 0.5.1 // Visual preview only //
          No gameplay state modified
        </footer>

      </div>
    </main>
  );
}

export default App;
