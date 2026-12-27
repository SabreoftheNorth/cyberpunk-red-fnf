
import type { ReactNode } from "react";

export interface AppShellProps {
  header: ReactNode;

  initiative: ReactNode;

  roster: ReactNode;

  battlefield: ReactNode;

  inspector: ReactNode;

  actions: ReactNode;

  log: ReactNode;

  logCollapsed?: boolean;
}

export function AppShell({
  header,
  initiative,
  roster,
  battlefield,
  inspector,
  actions,
  log,
  logCollapsed = false,
}: AppShellProps) {
  return (
    <div
      className="fnf-shell"
      data-log-collapsed={logCollapsed}
    >
      <div className="fnf-shell-region fnf-shell-header">
        {header}
      </div>

      <section
        aria-label="Initiative timeline"
        className="fnf-shell-region fnf-shell-initiative"
      >
        {initiative}
      </section>

      <aside
        aria-label="Combatant roster"
        className="fnf-shell-region fnf-shell-roster"
      >
        {roster}
      </aside>

      <main
        aria-label="Tactical battlefield"
        className="fnf-shell-region fnf-shell-battlefield"
      >
        {battlefield}
      </main>

      <aside
        aria-label="Combatant inspector"
        className="fnf-shell-region fnf-shell-inspector"
      >
        {inspector}
      </aside>

      <section
        aria-label="Action toolbar"
        className="fnf-shell-region fnf-shell-actions"
      >
        {actions}
      </section>

      <section
        aria-label="Combat log"
        className="fnf-shell-region fnf-shell-log"
      >
        {log}
      </section>
    </div>
  );
}
