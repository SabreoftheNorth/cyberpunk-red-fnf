import { useEffect, useRef, type FormEvent, type ReactNode } from "react";
import { Button } from "../../components/ui";
import type { CombatCommand } from "../../domain/combat/contracts";
import type { Encounter } from "../../domain/models";

export interface CommandProps {
  encounter: Encounter;
  close: () => void;
  send: (command: CombatCommand) => void;
  error: string;
}

interface DialogProps extends Pick<CommandProps, "close" | "error"> {
  title: string;
  children: ReactNode;
  actions?: ReactNode;
  submit?: (data: FormData) => void;
}

export function CommandDialog({ title, close, error, actions, children, submit }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  function handle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submit?.(new FormData(event.currentTarget));
  }
  return <dialog ref={ref} className="roster-dialog" aria-label={title} onCancel={close}>
    <form onSubmit={handle}>
      <header className="flex items-center justify-between gap-3">
        <h2>{title}</h2><Button size="sm" onClick={close}>Close</Button>
      </header>
      <div className="sheet-body">{children}</div>
      <footer className="flex flex-wrap items-center justify-end gap-3">
        {error && <div className="mr-auto" role="alert">{error}</div>}
        {actions}
      </footer>
    </form>
  </dialog>;
}
