
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  Terminal,
  ChevronDown,
  ChevronUp,
  Search,
} from "lucide-react";

import type {
  CombatLogState,
  CombatLogCategory,
  CombatLogSeverity,
} from "../../domain/models";

import {
  LOG_CATEGORIES,
  LOG_SEVERITIES,
  LOG_SEVERITY_CLASSES,
  createEmptyLogFilter,
  filterCombatLog,
} from "./log-presentation";

export interface CombatLogPanelProps {
  log: CombatLogState;
  collapsed: boolean;
  onToggleCollapsed: () => void;
}

const FILTER_CLASSES =
  "min-w-0 rounded-tactical border border-fnf-border bg-fnf-inset px-2 py-1 font-data text-[10px] text-fnf-text";

export function CombatLogPanel({
  log,
  collapsed,
  onToggleCollapsed,
}: CombatLogPanelProps) {
  const contentId = useId();

  const scrollRef =
    useRef<HTMLDivElement>(null);

  const [category, setCategory] =
    useState<CombatLogCategory | "all">("all");

  const [severity, setSeverity] =
    useState<CombatLogSeverity | "all">("all");

  const [query, setQuery] = useState("");

  const [autoScroll, setAutoScroll] =
    useState(true);

  const visibleEntries = useMemo(
    () =>
      filterCombatLog(log.entries, {
        ...createEmptyLogFilter(),

        categories:
          category === "all" ? [] : [category],

        severities:
          severity === "all" ? [] : [severity],

        searchQuery: query,
      }),
    [log.entries, category, severity, query],
  );

  useEffect(() => {
    const element = scrollRef.current;

    if (
      autoScroll &&
      !collapsed &&
      element
    ) {
      element.scrollTop = element.scrollHeight;
    }
  }, [visibleEntries, autoScroll, collapsed]);

  return (
    <section className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-panel border border-fnf-border bg-fnf-surface">
      <button
        type="button"
        aria-expanded={!collapsed}
        aria-controls={contentId}
        onClick={onToggleCollapsed}
        className="flex h-[34px] shrink-0 items-center justify-between gap-2 bg-fnf-elevated/50 px-3 text-left transition-colors hover:bg-fnf-hover"
      >
        <span className="flex items-center gap-2 text-fnf-primary">
          <Terminal
            size={15}
            aria-hidden="true"
          />

          <span className="font-tactical text-sm font-bold uppercase tracking-widest">
            Combat Log
          </span>

          <span className="font-data text-[10px] text-fnf-muted">
            {visibleEntries.length}/
            {log.entries.length}
          </span>
        </span>

        <span className="flex items-center gap-2 text-fnf-muted">
          <span className="font-data text-[10px] uppercase">
            {collapsed ? "Expand" : "Collapse"}
          </span>

          {collapsed ? (
            <ChevronUp size={15} />
          ) : (
            <ChevronDown size={15} />
          )}
        </span>
      </button>

      <div
        id={contentId}
        hidden={collapsed}
        className={
          collapsed
            ? "hidden"
            : "flex min-h-0 flex-1 flex-col"
        }
      >
        <div className="flex shrink-0 flex-wrap items-center gap-1 border-y border-fnf-border px-2 py-1">
          <select
            aria-label="Log category"
            className={FILTER_CLASSES}
            value={category}
            onChange={(event) =>
              setCategory(
                event.target.value as
                  | CombatLogCategory
                  | "all",
              )
            }
          >
            <option value="all">
              All categories
            </option>

            {LOG_CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item.toUpperCase()}
              </option>
            ))}
          </select>

          <select
            aria-label="Log severity"
            className={FILTER_CLASSES}
            value={severity}
            onChange={(event) =>
              setSeverity(
                event.target.value as
                  | CombatLogSeverity
                  | "all",
              )
            }
          >
            <option value="all">
              All severities
            </option>

            {LOG_SEVERITIES.map((item) => (
              <option key={item} value={item}>
                {item.toUpperCase()}
              </option>
            ))}
          </select>

          <label className="flex min-w-24 flex-1 items-center gap-1">
            <Search
              size={13}
              className="shrink-0 text-fnf-muted"
              aria-hidden="true"
            />

            <input
              type="search"
              aria-label="Search combat log"
              placeholder="Search log..."
              value={query}
              onChange={(event) =>
                setQuery(event.target.value)
              }
              className={`${FILTER_CLASSES} w-full`}
            />
          </label>

          <label className="flex shrink-0 items-center gap-1 font-data text-[10px] text-fnf-muted">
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

          <button
            type="button"
            onClick={() => {
              setCategory("all");
              setSeverity("all");
              setQuery("");
            }}
            className="px-1 font-data text-[10px] text-fnf-muted hover:text-fnf-text"
          >
            Reset
          </button>
        </div>

        <div
          ref={scrollRef}
          className="min-h-0 flex-1 overflow-auto px-3 py-1 font-data text-[11px] leading-relaxed"
        >
          {visibleEntries.length === 0 && (
            <p className="py-2 text-fnf-muted">
              No matching log entries.
            </p>
          )}

          {visibleEntries.map((entry) => (
            <div
              key={entry.id}
              className="flex items-start gap-2 py-0.5"
            >
              <span className="shrink-0 text-fnf-subtle">
                {String(entry.sequence).padStart(
                  3,
                  "0",
                )}
              </span>

              <span className="shrink-0 text-fnf-muted">
                [{entry.category.toUpperCase()}]
              </span>

              <div
                className={[
                  "min-w-0 flex-1 break-words",
                  LOG_SEVERITY_CLASSES[
                    entry.severity
                  ],
                ].join(" ")}
              >
                {entry.details?.length ? (
                  <details>
                    <summary className="cursor-pointer">
                      {entry.message}
                    </summary>

                    <div className="border-l border-fnf-border pl-2 text-fnf-muted">
                      {entry.details.map(
                        (detail, index) => (
                          <p key={index}>
                            {detail}
                          </p>
                        ),
                      )}
                    </div>
                  </details>
                ) : (
                  <p>{entry.message}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
