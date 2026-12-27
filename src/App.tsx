
import { useState } from "react";

import { ArrowLeft } from "lucide-react";

import {
  TacticalWorkspace,
} from "./app/TacticalWorkspace";

import DesignSystemPreview
  from "./app/dev/DesignSystemPreview";

import { Button } from "./components/ui";

type ApplicationView =
  | "workspace"
  | "design-preview";

function App() {
  const [view, setView] =
    useState<ApplicationView>("workspace");

  if (view === "design-preview") {
    return (
      <div className="min-h-screen bg-fnf-background">
        <div
          className={[
            "sticky top-0 z-50",

            "flex items-center gap-3",

            "border-b border-fnf-border",

            "bg-fnf-surface px-3 py-2",
          ].join(" ")}
        >
          <Button
            size="sm"
            icon={<ArrowLeft size={14} />}
            onClick={() =>
              setView("workspace")
            }
          >
            Back to Workspace
          </Button>

          <span className="font-data text-xs uppercase text-fnf-muted">
            Development Reference
          </span>
        </div>

        <DesignSystemPreview />
      </div>
    );
  }

  return (
    <TacticalWorkspace
      onOpenDesignPreview={() =>
        setView("design-preview")
      }
    />
  );
}

export default App;
