'use client';

import { useMemo, useRef, useState } from 'react';
import { useBlueprint } from '@/context/BlueprintContext';
import {
  CalendarRange,
  Diamond,
  ChevronDown,
  ChevronRight,
  Flag,
  Layers,
  Clock,
  AlertTriangle,
  Users,
} from 'lucide-react';
import type { Milestone, Phase, PhaseId, VeevaModuleId } from '@/types';

/* ========================================================================== */
/*  Constants & Styling                                                       */
/* ========================================================================== */

const PHASE_STYLES: Record<
  string,
  { bar: string; barHover: string; text: string; dot: string; border: string; bg: string; gradient: string }
> = {
  foundation: {
    bar: 'bg-sky-500/80',
    barHover: 'hover:bg-sky-500/90',
    text: 'text-sky-400',
    dot: 'bg-sky-400',
    border: 'border-sky-500/30',
    bg: 'bg-sky-500/10',
    gradient: 'from-sky-500/90 to-sky-600/80',
  },
  commercial_core: {
    bar: 'bg-violet-500/80',
    barHover: 'hover:bg-violet-500/90',
    text: 'text-violet-400',
    dot: 'bg-violet-400',
    border: 'border-violet-500/30',
    bg: 'bg-violet-500/10',
    gradient: 'from-violet-500/90 to-violet-600/80',
  },
  omnichannel: {
    bar: 'bg-amber-500/80',
    barHover: 'hover:bg-amber-500/90',
    text: 'text-amber-400',
    dot: 'bg-amber-400',
    border: 'border-amber-500/30',
    bg: 'bg-amber-500/10',
    gradient: 'from-amber-500/90 to-amber-600/80',
  },
  expansion: {
    bar: 'bg-emerald-500/80',
    barHover: 'hover:bg-emerald-500/90',
    text: 'text-emerald-400',
    dot: 'bg-emerald-400',
    border: 'border-emerald-500/30',
    bg: 'bg-emerald-500/10',
    gradient: 'from-emerald-500/90 to-emerald-600/80',
  },
};

const MODULE_DOT: Record<VeevaModuleId, string> = {
  core_crm: 'bg-sky-400',
  promomats: 'bg-pink-400',
  medical: 'bg-teal-400',
  clinical: 'bg-orange-400',
  safety: 'bg-rose-400',
  quality: 'bg-cyan-400',
};

/* ========================================================================== */
/*  Date-to-Grid helpers                                                      */
/* ========================================================================== */

interface MonthCell {
  year: number;
  /** 0-based month index (0=Jan). */
  month: number;
  /** 1-based column index in the CSS grid. */
  col: number;
  label: string;
  quarterLabel: string | null; // non-null only for the first month of a quarter
  yearLabel: string | null; // non-null only for the first month of a year (or first col)
}

const MONTH_ABBR = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Build an array of MonthCells that spans from `start` through `end`, inclusive of both endpoints' months.
 * Column indices are 1-based to pair with CSS grid-column (col 0 is the label gutter).
 */
function buildMonthGrid(start: Date, end: Date): MonthCell[] {
  const cells: MonthCell[] = [];
  let y = start.getFullYear();
  let m = start.getMonth();
  let col = 1;
  const endY = end.getFullYear();
  const endM = end.getMonth();

  while (y < endY || (y === endY && m <= endM)) {
    const isFirstOfQuarter = m % 3 === 0;
    const qNum = Math.floor(m / 3) + 1;
    const isFirstOfYear = m === 0 || col === 1;

    cells.push({
      year: y,
      month: m,
      col,
      label: MONTH_ABBR[m],
      quarterLabel: isFirstOfQuarter ? `Q${qNum}` : null,
      yearLabel: isFirstOfYear ? String(y) : null,
    });

    col++;
    m++;
    if (m > 11) {
      m = 0;
      y++;
    }
  }
  return cells;
}

/**
 * Convert a Date to a 1-based column index relative to the grid's start month.
 * Clamps to [1, totalCols].
 */
function dateToCol(date: Date, gridStart: Date, totalCols: number): number {
  const diff =
    (date.getFullYear() - gridStart.getFullYear()) * 12 +
    (date.getMonth() - gridStart.getMonth());
  return Math.max(1, Math.min(diff + 1, totalCols));
}

/**
 * Compute colStart and colSpan for a date range.
 */
function rangeToGrid(
  start: Date,
  end: Date,
  gridStart: Date,
  totalCols: number,
): { colStart: number; colSpan: number } {
  const colStart = dateToCol(start, gridStart, totalCols);
  const colEnd = dateToCol(end, gridStart, totalCols);
  return { colStart, colSpan: Math.max(colEnd - colStart + 1, 1) };
}

function fmtDate(d: Date): string {
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

function fmtShortDate(d: Date): string {
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function monthsBetween(a: Date, b: Date): number {
  return (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth());
}

/* ========================================================================== */
/*  Quarter groupings (for the axis header)                                   */
/* ========================================================================== */

interface QuarterGroup {
  label: string;
  year: number;
  startCol: number;
  span: number;
}

function buildQuarterGroups(cells: MonthCell[]): QuarterGroup[] {
  const groups: QuarterGroup[] = [];
  let current: QuarterGroup | null = null;

  for (const c of cells) {
    const qLabel = `Q${Math.floor(c.month / 3) + 1}`;
    if (!current || current.label !== qLabel || current.year !== c.year) {
      current = { label: qLabel, year: c.year, startCol: c.col, span: 1 };
      groups.push(current);
    } else {
      current.span++;
    }
  }
  return groups;
}

interface YearGroup {
  year: number;
  startCol: number;
  span: number;
}

function buildYearGroups(cells: MonthCell[]): YearGroup[] {
  const groups: YearGroup[] = [];
  let current: YearGroup | null = null;
  for (const c of cells) {
    if (!current || current.year !== c.year) {
      current = { year: c.year, startCol: c.col, span: 1 };
      groups.push(current);
    } else {
      current.span++;
    }
  }
  return groups;
}

/* ========================================================================== */
/*  Gantt Chart Component                                                     */
/* ========================================================================== */

function GanttChart({
  onSelectPhase,
  selectedPhaseId,
}: {
  onSelectPhase: (id: PhaseId) => void;
  selectedPhaseId: PhaseId | null;
}) {
  const { plan, modules } = useBlueprint();
  const scrollRef = useRef<HTMLDivElement>(null);

  const { cells, quarters, years, totalCols } = useMemo(() => {
    const c = buildMonthGrid(plan.dateRange.start, plan.dateRange.end);
    return {
      cells: c,
      quarters: buildQuarterGroups(c),
      years: buildYearGroups(c),
      totalCols: c.length,
    };
  }, [plan.dateRange.start, plan.dateRange.end]);

  const gridStart = plan.dateRange.start;

  // Compute "today" column
  const todayCol = dateToCol(new Date(), gridStart, totalCols);
  const showToday = todayCol >= 1 && todayCol <= totalCols;

  // Collect module-injected epic ranges per phase (for the module injection highlight)
  const selectedModuleIds = useMemo(
    () => new Set(modules.filter((m) => m.isSelected && !m.isRequired).map((m) => m.id)),
    [modules],
  );

  // Collect gates across all phases for milestone markers
  const allGates = useMemo(() => {
    const gates: { milestone: Milestone; phaseIdx: number; phaseId: PhaseId }[] = [];
    plan.phases.forEach((phase, idx) => {
      for (const gate of phase.gates) {
        if (gate.isGate) {
          gates.push({ milestone: gate, phaseIdx: idx, phaseId: phase.id });
        }
      }
    });
    return gates;
  }, [plan.phases]);

  // Column width
  const COL_W = 56; // px per month

  return (
    <div className="rounded-xl border border-slate-700/50 bg-slate-900/80 backdrop-blur">
      {/* Scrollable container */}
      <div
        ref={scrollRef}
        className="overflow-x-auto overflow-y-visible"
      >
        <div
          style={{ minWidth: `${totalCols * COL_W + 160}px` }}
          className="relative"
        >
          {/* ============================================================ */}
          {/*  HEADER — Years + Quarters + Months                          */}
          {/* ============================================================ */}
          <div
            className="sticky top-0 z-10 bg-slate-900/95 backdrop-blur"
            style={{
              display: 'grid',
              gridTemplateColumns: `160px repeat(${totalCols}, ${COL_W}px)`,
            }}
          >
            {/* Year row */}
            <div className="border-b border-slate-800 px-3 py-1" />
            {years.map((yg) => (
              <div
                key={`y-${yg.year}`}
                className="border-b border-slate-800 px-1 py-1 text-center text-[10px] font-bold uppercase tracking-wider text-slate-400"
                style={{ gridColumn: `${yg.startCol + 1} / span ${yg.span}` }}
              >
                {yg.year}
              </div>
            ))}

            {/* Quarter row */}
            <div className="border-b border-slate-800 px-3 py-1" />
            {quarters.map((qg, qi) => (
              <div
                key={`q-${qi}`}
                className="border-b border-slate-800 px-1 py-1 text-center text-[10px] font-semibold text-slate-500"
                style={{ gridColumn: `${qg.startCol + 1} / span ${qg.span}` }}
              >
                {qg.label}
              </div>
            ))}

            {/* Month row */}
            <div className="border-b border-slate-700/40 px-3 py-1.5 text-[10px] font-medium uppercase tracking-wider text-slate-600">
              Phase
            </div>
            {cells.map((c) => (
              <div
                key={`m-${c.col}`}
                className={`border-b border-slate-700/40 px-1 py-1.5 text-center text-[10px] text-slate-600 ${
                  c.month % 3 === 0 ? 'border-l border-l-slate-800' : ''
                }`}
              >
                {c.label}
              </div>
            ))}
          </div>

          {/* ============================================================ */}
          {/*  BODY — Phase rows                                           */}
          {/* ============================================================ */}
          {plan.phases.map((phase, phaseIdx) => {
            const style = PHASE_STYLES[phase.id] ?? PHASE_STYLES.foundation;
            const { colStart, colSpan } = rangeToGrid(
              phase.dateRange.start,
              phase.dateRange.end,
              gridStart,
              totalCols,
            );
            const durationMonths = monthsBetween(phase.dateRange.start, phase.dateRange.end);
            const isSelected = selectedPhaseId === phase.id;

            // Module-injected epics for this phase
            const moduleEpics = phase.epics.filter(
              (e) => e.sourceModule && selectedModuleIds.has(e.sourceModule),
            );

            // Gate milestones for this phase
            const phaseGates = allGates.filter((g) => g.phaseId === phase.id);

            return (
              <div
                key={phase.id}
                style={{
                  display: 'grid',
                  gridTemplateColumns: `160px repeat(${totalCols}, ${COL_W}px)`,
                }}
                className={`relative transition-colors ${
                  isSelected ? 'bg-slate-800/50' : 'hover:bg-slate-800/20'
                }`}
              >
                {/* Row label */}
                <div className="flex items-center gap-2 border-b border-slate-800/60 px-3 py-3">
                  <div
                    className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${style.dot} text-slate-950`}
                  >
                    {phaseIdx + 1}
                  </div>
                  <span className={`text-xs font-semibold ${style.text}`}>
                    {phase.label}
                  </span>
                </div>

                {/* Month grid background cells */}
                {cells.map((c) => (
                  <div
                    key={`bg-${phase.id}-${c.col}`}
                    className={`border-b border-slate-800/60 ${
                      c.month % 3 === 0 ? 'border-l border-l-slate-800/40' : ''
                    }`}
                  />
                ))}

                {/* Phase bar (overlaid) */}
                <button
                  onClick={() => onSelectPhase(phase.id)}
                  className={`absolute top-1/2 z-[2] flex -translate-y-1/2 cursor-pointer items-center gap-1.5 rounded-lg bg-gradient-to-r ${style.gradient} px-3 py-1.5 shadow-lg shadow-black/20 transition-all ${style.barHover} ${
                    isSelected ? 'ring-2 ring-white/20' : ''
                  }`}
                  style={{
                    gridRow: 1,
                    left: `${160 + (colStart - 1) * COL_W + 4}px`,
                    width: `${colSpan * COL_W - 8}px`,
                    height: '32px',
                  }}
                  title={`${phase.label}: ${fmtDate(phase.dateRange.start)} → ${fmtDate(phase.dateRange.end)}`}
                >
                  <span className="truncate text-[11px] font-semibold text-white">
                    {phase.label}
                  </span>
                  <span className="ml-auto shrink-0 text-[10px] font-medium text-white/70">
                    {durationMonths} mo
                  </span>
                </button>

                {/* Module-injected epic mini-bar (subtle stripe under phase bar) */}
                {moduleEpics.length > 0 && (
                  <div
                    className="absolute z-[1] rounded-b-md opacity-50"
                    style={{
                      left: `${160 + (colStart - 1) * COL_W + 4}px`,
                      width: `${colSpan * COL_W - 8}px`,
                      top: 'calc(50% + 16px)',
                      height: '3px',
                      background: 'repeating-linear-gradient(90deg, transparent, transparent 4px, rgba(255,255,255,0.25) 4px, rgba(255,255,255,0.25) 8px)',
                    }}
                    title={`${moduleEpics.length} module-injected epics`}
                  />
                )}

                {/* Gate milestone diamonds */}
                {phaseGates.map((g) => {
                  const gateCol = dateToCol(g.milestone.targetDate, gridStart, totalCols);
                  return (
                    <div
                      key={g.milestone.id}
                      className="absolute z-[3] flex flex-col items-center"
                      style={{
                        left: `${160 + (gateCol - 1) * COL_W + COL_W / 2 - 6}px`,
                        top: 'calc(50% - 18px)',
                      }}
                      title={`${g.milestone.name} — ${fmtShortDate(g.milestone.targetDate)}`}
                    >
                      <Diamond size={12} className="fill-amber-400 text-amber-400" />
                    </div>
                  );
                })}
              </div>
            );
          })}

          {/* Today line */}
          {showToday && (
            <div
              className="pointer-events-none absolute z-[4]"
              style={{
                left: `${160 + (todayCol - 1) * COL_W + COL_W / 2}px`,
                top: 0,
                bottom: 0,
                width: '2px',
                background: 'linear-gradient(180deg, rgba(239,68,68,0.7) 0%, rgba(239,68,68,0.2) 100%)',
              }}
            >
              <div className="absolute -left-[11px] -top-0.5 rounded-b bg-red-500 px-1 py-0.5 text-[8px] font-bold uppercase text-white">
                Today
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 border-t border-slate-800 px-4 py-2.5">
        <div className="flex items-center gap-1.5">
          <Diamond size={10} className="fill-amber-400 text-amber-400" />
          <span className="text-[10px] text-slate-500">Governance Gate</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="h-0.5 w-4" style={{ background: 'repeating-linear-gradient(90deg, transparent, transparent 2px, rgba(255,255,255,0.3) 2px, rgba(255,255,255,0.3) 4px)' }} />
          <span className="text-[10px] text-slate-500">Module-Injected Work</span>
        </div>
        {showToday && (
          <div className="flex items-center gap-1.5">
            <div className="h-3 w-0.5 bg-red-500" />
            <span className="text-[10px] text-slate-500">Today</span>
          </div>
        )}
      </div>
    </div>
  );
}

/* ========================================================================== */
/*  Quarterly Breakdown Detail Panel                                          */
/* ========================================================================== */

function PhaseDetailPanel({
  phase,
  phaseIndex,
  isOpen,
  onToggle,
}: {
  phase: Phase;
  phaseIndex: number;
  isOpen: boolean;
  onToggle: () => void;
}) {
  const style = PHASE_STYLES[phase.id] ?? PHASE_STYLES.foundation;
  const durationMonths = monthsBetween(phase.dateRange.start, phase.dateRange.end);
  const moduleEpicCount = phase.epics.filter((e) => e.sourceModule).length;
  const criticalRiskCount = phase.risks.filter((r) => r.severity === 'critical' || r.severity === 'high').length;
  const totalFte = phase.resourcePlan.allocations.reduce((sum, a) => sum + a.fte, 0);

  return (
    <div
      className={`rounded-xl border transition-all ${
        isOpen ? `${style.border} ${style.bg}` : 'border-slate-700/40 bg-slate-800/20'
      }`}
    >
      {/* Header */}
      <button
        onClick={onToggle}
        className="flex w-full items-center gap-3 px-5 py-4 text-left transition-colors hover:bg-slate-800/30"
      >
        <div
          className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold ${style.dot} text-slate-950`}
        >
          {phaseIndex + 1}
        </div>
        <div className="flex-1">
          <h3 className={`text-sm font-semibold ${style.text}`}>{phase.label}</h3>
          <p className="text-[11px] text-slate-500">
            {fmtDate(phase.dateRange.start)} → {fmtDate(phase.dateRange.end)} · {durationMonths} months
          </p>
        </div>

        {/* Quick stats */}
        <div className="hidden gap-5 sm:flex">
          <div className="text-center">
            <p className="text-xs font-bold text-slate-300">{phase.epics.length}</p>
            <p className="text-[9px] uppercase text-slate-600">Epics</p>
          </div>
          <div className="text-center">
            <p className="text-xs font-bold text-slate-300">{phase.gates.length}</p>
            <p className="text-[9px] uppercase text-slate-600">Gates</p>
          </div>
          <div className="text-center">
            <p className={`text-xs font-bold ${criticalRiskCount > 0 ? 'text-rose-400' : 'text-slate-300'}`}>
              {criticalRiskCount}
            </p>
            <p className="text-[9px] uppercase text-slate-600">High Risks</p>
          </div>
          <div className="text-center">
            <p className="text-xs font-bold text-slate-300">{Math.round(totalFte)}</p>
            <p className="text-[9px] uppercase text-slate-600">FTEs</p>
          </div>
        </div>

        {isOpen ? (
          <ChevronDown size={16} className="shrink-0 text-slate-500" />
        ) : (
          <ChevronRight size={16} className="shrink-0 text-slate-500" />
        )}
      </button>

      {/* Expandable content */}
      {isOpen && (
        <div className="border-t border-slate-700/30 px-5 pb-5 pt-4">
          <div className="grid gap-5 xl:grid-cols-3">
            {/* Epics */}
            <div>
              <div className="mb-2 flex items-center gap-1.5">
                <Layers size={13} className={style.text} />
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Epics ({phase.epics.length})
                </h4>
              </div>
              <div className="space-y-1.5">
                {phase.epics.map((epic) => (
                  <div
                    key={epic.id}
                    className="flex items-start gap-2 rounded-lg border border-slate-700/30 bg-slate-800/30 px-3 py-2"
                  >
                    {epic.sourceModule ? (
                      <span className={`mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full ${MODULE_DOT[epic.sourceModule]}`} />
                    ) : (
                      <span className={`mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full ${style.dot}`} />
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-slate-300">
                        {epic.name}
                      </p>
                      <p className="text-[10px] text-slate-600">
                        {epic.effortPoints} pts · {epic.milestones.length} milestones
                        {epic.sourceModule && (
                          <span className="ml-1 text-sky-500">
                            · {epic.sourceModule.replace('_', ' ')}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Governance Gates */}
            <div>
              <div className="mb-2 flex items-center gap-1.5">
                <Flag size={13} className="text-amber-400" />
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Governance Gates ({phase.gates.length})
                </h4>
              </div>
              <div className="space-y-1.5">
                {phase.gates.map((gate) => (
                  <div
                    key={gate.id}
                    className="flex items-center gap-2 rounded-lg border border-slate-700/30 bg-slate-800/30 px-3 py-2"
                  >
                    <Diamond size={10} className="shrink-0 fill-amber-400 text-amber-400" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs text-slate-300">{gate.name}</p>
                    </div>
                    <span className="shrink-0 text-[10px] tabular-nums text-slate-500">
                      {fmtShortDate(gate.targetDate)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Key Deliverables + Risks summary */}
            <div className="space-y-4">
              {/* Deliverables */}
              <div>
                <div className="mb-2 flex items-center gap-1.5">
                  <Clock size={13} className={style.text} />
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Key Deliverables
                  </h4>
                </div>
                <ul className="space-y-1">
                  {phase.keyDeliverables.map((d, i) => (
                    <li key={i} className="flex items-start gap-1.5 text-[11px] text-slate-400">
                      <span className={`mt-0.5 h-1 w-1 shrink-0 rounded-full ${style.dot}`} />
                      <span className="leading-tight">{d}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Risk summary */}
              {phase.risks.length > 0 && (
                <div>
                  <div className="mb-2 flex items-center gap-1.5">
                    <AlertTriangle size={13} className="text-rose-400" />
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Top Risks ({phase.risks.length})
                    </h4>
                  </div>
                  <div className="space-y-1">
                    {phase.risks.slice(0, 3).map((risk) => (
                      <div
                        key={risk.id}
                        className="flex items-center gap-2 text-[11px]"
                      >
                        <span
                          className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                            risk.severity === 'critical'
                              ? 'bg-red-500'
                              : risk.severity === 'high'
                                ? 'bg-rose-400'
                                : 'bg-amber-400'
                          }`}
                        />
                        <span className="truncate text-slate-400">{risk.title}</span>
                      </div>
                    ))}
                    {phase.risks.length > 3 && (
                      <p className="text-[10px] italic text-slate-600">
                        +{phase.risks.length - 3} more...
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Resource FTE */}
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                <Users size={12} />
                <span>{Math.round(totalFte)} FTEs</span>
                {moduleEpicCount > 0 && (
                  <span className="text-sky-500">
                    · {moduleEpicCount} module-injected epics
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ========================================================================== */
/*  KPI strip                                                                 */
/* ========================================================================== */

function RoadmapKpis() {
  const { plan } = useBlueprint();
  const totalMonths = monthsBetween(plan.dateRange.start, plan.dateRange.end);
  const totalGates = plan.phases.reduce((sum, p) => sum + p.gates.length, 0);
  const totalEpics = plan.kpis.totalEpics;
  const totalMilestones = plan.kpis.totalMilestones;

  const items = [
    { label: 'Duration', value: `${totalMonths} mo`, icon: <Clock size={14} /> },
    { label: 'Phases', value: String(plan.phases.length), icon: <CalendarRange size={14} /> },
    { label: 'Epics', value: String(totalEpics), icon: <Layers size={14} /> },
    { label: 'Gates', value: String(totalGates), icon: <Flag size={14} /> },
    { label: 'Milestones', value: String(totalMilestones), icon: <Diamond size={14} /> },
  ];

  return (
    <div className="grid grid-cols-5 gap-3">
      {items.map((item) => (
        <div
          key={item.label}
          className="rounded-lg border border-slate-700/50 bg-slate-800/40 px-3 py-2.5 text-center"
        >
          <div className="mx-auto mb-1 flex h-5 w-5 items-center justify-center text-slate-500">
            {item.icon}
          </div>
          <p className="text-lg font-bold tabular-nums text-white">{item.value}</p>
          <p className="text-[10px] uppercase tracking-wider text-slate-500">{item.label}</p>
        </div>
      ))}
    </div>
  );
}

/* ========================================================================== */
/*  Exported View                                                             */
/* ========================================================================== */

export default function RoadmapView() {
  const { plan } = useBlueprint();
  const [selectedPhaseId, setSelectedPhaseId] = useState<PhaseId | null>(null);
  const detailRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const handleSelectPhase = (id: PhaseId) => {
    setSelectedPhaseId((prev) => (prev === id ? null : id));
    // Scroll into view
    setTimeout(() => {
      detailRefs.current[id]?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 50);
  };

  const totalMonths = monthsBetween(plan.dateRange.start, plan.dateRange.end);

  return (
    <div className="space-y-6">
      {/* Page header */}
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-white">
          Suggested Roadmap
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          {totalMonths}-month migration timeline from {fmtDate(plan.dateRange.start)} to{' '}
          {fmtDate(plan.dateRange.end)}. Click a phase bar to expand details below.
        </p>
      </header>

      {/* KPI strip */}
      <RoadmapKpis />

      {/* Gantt chart */}
      <GanttChart
        onSelectPhase={handleSelectPhase}
        selectedPhaseId={selectedPhaseId}
      />

      {/* Phase detail panels */}
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-gradient-to-r from-transparent via-slate-700 to-transparent" />
          <span className="text-xs font-semibold uppercase tracking-widest text-slate-500">
            Phase Details
          </span>
          <div className="h-px flex-1 bg-gradient-to-r from-transparent via-slate-700 to-transparent" />
        </div>

        {plan.phases.map((phase, idx) => (
          <div
            key={phase.id}
            ref={(el) => {
              detailRefs.current[phase.id] = el;
            }}
          >
            <PhaseDetailPanel
              phase={phase}
              phaseIndex={idx}
              isOpen={selectedPhaseId === phase.id}
              onToggle={() => handleSelectPhase(phase.id)}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
