
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  ChevronDown,
  ChevronUp,
  List,
} from "lucide-react";

import type {
  CombatLogState,
  CombatLogCategory,
  CombatLogSeverity,
} from "../../domain/models";

import { useUIStore } from "../../stores/ui-store";

import {
  LOG_CATEGORIES,
  LOG_SEVERITIES,
  LOG_SEVERITY_CLASSES,
  createEmptyLogFilter,
  filterCombatLog,
} from "./log-presentation";

interface CombatLogPanelProps {
  log: CombatLogState;
  participants: { id: string; identity: { name: string } }[];
  preview: boolean;
  collapsed: boolean;
  onToggleCollapsed: () => void;
}

export function CombatLogPanel({
  log, participants, preview,
  collapsed,
  onToggleCollapsed,
}: CombatLogPanelProps) {
  const contentId = useId();

  const scrollRef = useRef<HTMLDivElement>(null);

  // Centralized log preferences

  const category = useUIStore(
    (state) => state.log.category,
  );

  const severity = useUIStore(
    (state) => state.log.severity,
  );

  const query = useUIStore(
    (state) => state.log.searchQuery,
  );

  const autoScroll = useUIStore(
    (state) => state.log.autoScroll,
  );

  const setCategory = useUIStore(
    (state) => state.setLogCategory,
  );

  const setSeverity = useUIStore(
    (state) => state.setLogSeverity,
  );

  const setQuery = useUIStore(
    (state) => state.setLogSearchQuery,
  );

  const setAutoScroll = useUIStore(
    (state) => state.setLogAutoScroll,
  );

  const resetLogFilters = useUIStore(
    (state) => state.resetLogFilters,
  );

  const [large, setLarge] = useState(false);
  const [round, setRound] = useState("");
  const [actor, setActor] = useState("");
  const rounds = useMemo(() => [...new Set(log.entries.map(entry => entry.roundNumber))], [log.entries]);

  // Derived log entries

  const visibleEntries = useMemo(
    () =>
      filterCombatLog(log.entries, {
        ...createEmptyLogFilter(),

        categories:
          category === "all" ? [] : [category],

        severities:
          severity === "all" ? [] : [severity],

        combatantIds: actor ? [actor] : [],
        roundNumber: round === "" ? undefined : Number(round),
        searchQuery: query,
      }),
    [log.entries, category, severity, query, actor, round],
  );

  // Auto-scroll behavior

  useEffect(() => {
    if (
      !collapsed &&
      autoScroll &&
      scrollRef.current
    ) {
      scrollRef.current.scrollTop =
        scrollRef.current.scrollHeight;
    }
  }, [visibleEntries, autoScroll, collapsed]);

  const filterClass =
    "h-7 rounded-tactical border border-fnf-border bg-fnf-inset px-2 text-xs text-fnf-text";

  return (
    <section data-large-log={large} className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-panel border border-fnf-border bg-fnf-surface">

      {/* Log header */}

      <button
        type="button"
        aria-expanded={!collapsed}
        aria-controls={contentId}
        onClick={onToggleCollapsed}
        className="flex min-h-8 shrink-0 items-center gap-2 border-b border-fnf-border px-2 text-left hover:bg-fnf-hover"
      >
        <List
          size={15}
          className="text-fnf-primary"
        />

        <span className="font-tactical text-sm font-bold uppercase tracking-wider text-fnf-text">
          {preview ? "Development preview log" : "Combat Log"}
        </span>

        <span className="font-data text-[10px] text-fnf-muted">
          {visibleEntries.length}/{log.entries.length}
        </span>

        <span className="ml-auto text-fnf-muted">
          {collapsed
            ? <ChevronUp size={15} />
            : <ChevronDown size={15} />}
        </span>
      </button>

      {/* Log contents */}

      <div
        id={contentId}
        hidden={collapsed}
        className={
          collapsed
            ? "hidden"
            : "flex min-h-0 flex-1 flex-col"
        }
      >

        {/* Filters */}

        <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-fnf-border p-1.5">

          <select
            aria-label="Log category"
            value={category}
            onChange={(event) =>
              setCategory(
                event.target.value as
                  | CombatLogCategory
                  | "all",
              )
            }
            className={filterClass}
          >
            <option value="all">
              All categories
            </option>

            {LOG_CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          <select
            aria-label="Log severity"
            value={severity}
            onChange={(event) =>
              setSeverity(
                event.target.value as
                  | CombatLogSeverity
                  | "all",
              )
            }
            className={filterClass}
          >
            <option value="all">
              All severities
            </option>

            {LOG_SEVERITIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          {!preview && <>
            <select aria-label="Log combatant" value={actor} onChange={e => setActor(e.target.value)}
              className={filterClass + " max-w-40"}>
              <option value="">All participants</option>
              {participants.map(c => <option key={c.id} value={c.id}>{c.identity.name}</option>)}
            </select>
            <select aria-label="Log round" value={round} onChange={e => setRound(e.target.value)} className={filterClass}>
              <option value="">All rounds</option>
              {rounds.map(n => <option key={n} value={n}>{n ? "Round " + n : "Setup"}</option>)}
            </select>
          </>}
          <input
            type="search"
            aria-label="Search combat log"
            placeholder="Search log, rule or transaction ID…"
            value={query}
            onChange={(event) =>
              setQuery(event.target.value)
            }
            className={`${filterClass} min-w-24 flex-1`}
          />

          <label className="flex items-center gap-1.5 text-xs text-fnf-muted">
            <input
              type="checkbox"
              checked={autoScroll}
              onChange={(event) =>
                setAutoScroll(event.target.checked)
              }
              className="accent-fnf-primary"
            />

            Auto-scroll
          </label>

          {!preview && <button type="button" aria-pressed={large} onClick={() => setLarge(!large)}
            className="px-1 text-xs text-fnf-primary hover:text-fnf-text">
            {large ? "Compact log" : "Enlarge log"}
          </button>}
          <button
            type="button"
            onClick={() => { setActor(""); setRound(""); resetLogFilters(); }}
            className="px-2 text-xs text-fnf-primary hover:text-fnf-text"
          >
            Reset
          </button>
        </div>

        {/* Log entries */}

        <div
          ref={scrollRef}
          className="min-h-0 flex-1 overflow-y-auto bg-fnf-inset p-1.5 font-data text-[11px]"
        >
          {visibleEntries.length === 0 && (
            <div className="p-3 text-center text-fnf-muted">
              No matching log entries.
            </div>
          )}

          {visibleEntries.map((entry) => (
            <div
              key={entry.id}
              className="border-b border-fnf-border/50 px-1 py-1"
            >
              <div className="flex items-start gap-2">

                <span className="shrink-0 text-fnf-subtle">
                  {String(entry.sequence).padStart(3, "0")}
                </span>

                <span className="shrink-0 uppercase text-fnf-muted">
                  {!preview && (entry.roundNumber ? "R" + entry.roundNumber + " " : "Setup ")}
                  [{entry.category}]
                </span>

                <span
                  className={
                    LOG_SEVERITY_CLASSES[entry.severity]
                  }
                >
                  {entry.message}
                </span>
              </div>

              {(entry.audit || !!entry.details?.length) && (
                  <details className="ml-8 mt-1 text-fnf-muted" onToggle={e => {
                    if (e.currentTarget.open) e.currentTarget.parentElement?.scrollIntoView({ block: "start" });
                  }}>
                    <summary className="cursor-pointer">
                      Details
                    </summary>

                    <div className="space-y-0.5 wrap-anywhere py-1 pl-3">
                      {[...(entry.details ?? []), ...(entry.audit ?? [])].map((detail, index) => (
                        <div key={index}>
                          {detail}
                        </div>
                      ))}
                    </div>
                  </details>
                )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
