
import { RecoveryStatus } from "./RecoveryStatus";
import { Crosshair, Monitor } from "lucide-react";

import { Button, StatusLabel } from "../ui";

import {
  WorkspaceModeSelector,
} from "../../features/editor/WorkspaceModeSelector";

export interface AppHeaderProps {
  onOpenDesignPreview: () => void;
  showWorkspaceControls?: boolean;
  status?: string;
}

export function AppHeader({
  onOpenDesignPreview,
  showWorkspaceControls = false,
  status,
}: AppHeaderProps) {
  return (
    <header
      className={[
        "flex flex-wrap items-center",
        "justify-between gap-2 px-3 py-1",
        "rounded-panel border border-fnf-border",
        "bg-fnf-surface",
      ].join(" ")}
    >
      <div className="flex min-w-0 items-center gap-3">
        <Crosshair
          size={23}
          className="shrink-0 text-fnf-primary"
          aria-hidden="true"
        />

        <div className="min-w-0">
          <h1
            className={[
              "truncate font-tactical",
              "text-base font-bold uppercase",
              "leading-tight tracking-widest",
              "text-fnf-primary",
            ].join(" ")}
          >
            Friday Night Firefight
          </h1>

          <p className="font-data text-[9px] uppercase leading-tight text-fnf-muted">
            Cyberpunk RED // Tactical Companion
          </p>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {showWorkspaceControls && (
          <WorkspaceModeSelector />
        )}

        <StatusLabel tone="neutral" indicator>
          {status ?? "Read-only"}
        </StatusLabel>

        {showWorkspaceControls ? <RecoveryStatus /> : <StatusLabel tone="primary">Development</StatusLabel>}

        <Button
          size="sm"
          variant="ghost"
          icon={<Monitor size={13} />}
          onClick={onOpenDesignPreview}
        >
          UI Preview
        </Button>
      </div>
    </header>
  );
}
