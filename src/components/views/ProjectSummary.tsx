'use client';

import { useBlueprint } from '@/context/BlueprintContext';
import {
  Calendar,
  DollarSign,
  Layers,
  AlertTriangle,
  Zap,
  ShieldCheck,
  ArrowRight,
  Clock,
  Gauge,
  Globe,
  ChevronDown,
  Check,
  Lock,
  Package,
} from 'lucide-react';
import type { MigrationStrategy, ModuleComplexity, Phase, VeevaModule } from '@/types';

/* ========================================================================== */
/*  Helper utilities                                                          */
/* ========================================================================== */

function fmtDate(d: Date): string {
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

function toInputDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function monthsBetween(a: Date, b: Date): number {
  return (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth());
}

function fmtUsd(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(0)}K`;
  return `$${n}`;
}

function affiliateLabel(n: number): string {
  if (n <= 1) return 'Pilot (1)';
  if (n <= 5) return `Regional (${n})`;
  if (n <= 15) return `Multi-Market (${n})`;
  if (n <= 30) return `Large Scale (${n})`;
  return `Global (${n})`;
}

/* Phase colour mapping */
const PHASE_COLORS: Record<string, { bg: string; border: string; dot: string; text: string }> = {
  foundation:      { bg: 'bg-sky-500/10',     border: 'border-sky-500/30',     dot: 'bg-sky-400',     text: 'text-sky-400' },
  commercial_core: { bg: 'bg-violet-500/10',  border: 'border-violet-500/30',  dot: 'bg-violet-400',  text: 'text-violet-400' },
  omnichannel:     { bg: 'bg-amber-500/10',   border: 'border-amber-500/30',   dot: 'bg-amber-400',   text: 'text-amber-400' },
  expansion:       { bg: 'bg-emerald-500/10',  border: 'border-emerald-500/30', dot: 'bg-emerald-400', text: 'text-emerald-400' },
};

/* Complexity colour mapping */
const COMPLEXITY_COLORS: Record<ModuleComplexity, string> = {
  Low: 'text-emerald-400',
  Medium: 'text-amber-400',
  High: 'text-rose-400',
};

const COMPLEXITY_BG: Record<ModuleComplexity, string> = {
  Low: 'bg-emerald-500/10 border-emerald-500/30',
  Medium: 'bg-amber-500/10 border-amber-500/30',
  High: 'bg-rose-500/10 border-rose-500/30',
};

/* ========================================================================== */
/*  INPUT ZONE components                                                     */
/* ========================================================================== */

/* ---------- Program Basics ---------- */

function ProgramBasics() {
  const {
    startDate,
    setStartDate,
    strategy,
    setStrategy,
    affiliateCount,
    setAffiliateCount,
  } = useBlueprint();

  return (
    <div className="space-y-4">
      {/* Start Date */}
      <div>
        <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-slate-400">
          Program Start Date
        </label>
        <div className="relative">
          <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="date"
            value={toInputDate(startDate)}
            onChange={(e) => {
              const d = new Date(e.target.value + 'T00:00:00');
              if (!isNaN(d.getTime())) setStartDate(d);
            }}
            className="w-full rounded-lg border border-slate-600 bg-slate-900 py-2 pl-10 pr-3 text-sm text-slate-200 outline-none transition focus:border-sky-500 focus:ring-1 focus:ring-sky-500/40"
          />
        </div>
      </div>

      {/* Strategy Toggle */}
      <div>
        <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-slate-400">
          Migration Strategy
        </label>
        <div className="flex overflow-hidden rounded-lg border border-slate-600">
          {(['Speed', 'Compliance'] as MigrationStrategy[]).map((s) => (
            <button
              key={s}
              onClick={() => setStrategy(s)}
              className={`flex flex-1 items-center justify-center gap-1.5 py-2 text-sm font-medium transition-all ${
                strategy === s
                  ? s === 'Speed'
                    ? 'bg-sky-500 text-white'
                    : 'bg-violet-500 text-white'
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200'
              }`}
            >
              {s === 'Speed' ? <Zap size={14} /> : <ShieldCheck size={14} />}
              {s}
            </button>
          ))}
        </div>
        <p className="mt-1 text-[10px] leading-snug text-slate-500">
          {strategy === 'Speed'
            ? 'Parallel phases · higher velocity · elevated risk.'
            : 'Sequential phases · GxP validation gates · lower risk.'}
        </p>
      </div>

      {/* Affiliate Count */}
      <div>
        <label className="mb-1 flex items-baseline justify-between text-[11px] font-medium uppercase tracking-wider text-slate-400">
          <span className="flex items-center gap-1">
            <Globe size={12} />
            Countries / Affiliates
          </span>
          <span className="text-sm font-semibold tabular-nums text-sky-400">
            {affiliateLabel(affiliateCount)}
          </span>
        </label>
        <input
          type="range"
          min={1}
          max={50}
          value={affiliateCount}
          onChange={(e) => setAffiliateCount(Number(e.target.value))}
          className="mt-1 w-full"
        />
        <div className="mt-1 flex justify-between text-[10px] text-slate-600">
          <span>1 (Pilot)</span>
          <span>10</span>
          <span>25</span>
          <span>50+ (Global)</span>
        </div>
      </div>
    </div>
  );
}

/* ---------- Scope Selector (Module Grid) ---------- */

function ModuleRow({ module }: { module: VeevaModule }) {
  const { toggleModule, setModuleComplexity } = useBlueprint();
  const complexities: ModuleComplexity[] = ['Low', 'Medium', 'High'];

  return (
    <div
      className={`group flex flex-col gap-2 rounded-lg border p-2 transition-all ${
        module.isSelected
          ? 'border-sky-500/30 bg-sky-500/5'
          : 'border-slate-700/40 bg-slate-800/30 opacity-60'
      }`}
    >
      {/* Top row: checkbox + name + badge */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => toggleModule(module.id)}
          disabled={module.isRequired}
          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
            module.isRequired
              ? 'cursor-default border-sky-500/50 bg-sky-500/20 text-sky-400'
              : module.isSelected
                ? 'border-sky-500 bg-sky-500 text-white'
                : 'border-slate-600 bg-slate-900 text-transparent hover:border-slate-400'
          }`}
        >
          {module.isRequired ? <Lock size={8} /> : <Check size={10} />}
        </button>
        <span className="text-xs font-medium text-slate-200">{module.name}</span>
        {module.isRequired && (
          <span className="ml-auto rounded bg-sky-500/15 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-sky-400">
            Req
          </span>
        )}
      </div>

      {/* Bottom row: complexity */}
      <div className="relative">
        <select
          value={module.complexity}
          onChange={(e) =>
            setModuleComplexity(module.id, e.target.value as ModuleComplexity)
          }
          disabled={!module.isSelected}
          className={`w-full appearance-none rounded border py-1 pl-2 pr-6 text-[11px] font-medium outline-none transition ${
            module.isSelected
              ? `${COMPLEXITY_BG[module.complexity]} ${COMPLEXITY_COLORS[module.complexity]}`
              : 'border-slate-700 bg-slate-800 text-slate-600'
          }`}
        >
          {complexities.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <ChevronDown
          size={10}
          className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-500"
        />
      </div>
    </div>
  );
}

function ScopeSelector() {
  const { modules } = useBlueprint();
  const selectedCount = modules.filter((m) => m.isSelected).length;

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <label className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-slate-400">
          <Package size={12} />
          Module Scope
        </label>
        <span className="text-xs text-slate-500">
          {selectedCount} of {modules.length} selected
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {modules.map((m) => (
          <ModuleRow key={m.id} module={m} />
        ))}
      </div>
    </div>
  );
}

/* ---------- Full Input Zone ---------- */

function InputZone() {
  return (
    <section className="rounded-xl border border-slate-700/50 bg-gradient-to-b from-slate-800/80 to-slate-800/40 p-5 backdrop-blur">
      <div className="mb-4">
        <h2 className="text-base font-semibold text-white">
          Project Requirements
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Adjust constraints below — the plan regenerates instantly.
        </p>
      </div>

      <div className="space-y-5">
        <ProgramBasics />
        <div className="border-t border-slate-700/40" />
        <ScopeSelector />
      </div>
    </section>
  );
}

/* ========================================================================== */
/*  OUTPUT ZONE components                                                    */
/* ========================================================================== */

/* ---------- Complexity Gauge ---------- */

function ComplexityGauge() {
  const { plan } = useBlueprint();
  const score = plan.kpis.complexityScore;

  const label =
    score <= 25
      ? 'Low'
      : score <= 50
        ? 'Moderate'
        : score <= 75
          ? 'High'
          : 'Very High';

  const color =
    score <= 25
      ? 'text-emerald-400'
      : score <= 50
        ? 'text-sky-400'
        : score <= 75
          ? 'text-amber-400'
          : 'text-rose-400';

  const barColor =
    score <= 25
      ? 'bg-emerald-500'
      : score <= 50
        ? 'bg-sky-500'
        : score <= 75
          ? 'bg-amber-500'
          : 'bg-rose-500';

  return (
    <div className="rounded-xl border border-slate-700/60 bg-slate-800/50 p-5 backdrop-blur card-glow">
      <div className="mb-3 flex items-center gap-2 text-slate-400">
        <Gauge size={16} />
        <span className="text-xs font-medium uppercase tracking-wider">
          Complexity Score
        </span>
      </div>
      <div className="flex items-baseline gap-2">
        <p className={`text-2xl font-bold tabular-nums ${color}`}>{score}</p>
        <span className={`text-sm font-medium ${color}`}>/ 100 — {label}</span>
      </div>
      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-700">
        <div
          className={`h-full rounded-full transition-all duration-500 ${barColor}`}
          style={{ width: `${score}%` }}
        />
      </div>
    </div>
  );
}

/* ---------- KPI Card ---------- */

interface KpiCardProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
  accent?: string;
}

function KpiCard({ icon, label, value, sub, accent = 'text-sky-400' }: KpiCardProps) {
  return (
    <div className="rounded-xl border border-slate-700/60 bg-slate-800/50 p-5 backdrop-blur card-glow">
      <div className="mb-3 flex items-center gap-2 text-slate-400">
        {icon}
        <span className="text-xs font-medium uppercase tracking-wider">{label}</span>
      </div>
      <p className={`text-2xl font-bold tabular-nums ${accent}`}>{value}</p>
      {sub && <p className="mt-1 text-xs text-slate-500">{sub}</p>}
    </div>
  );
}

/* ---------- Key Metrics ---------- */

function KeyMetrics() {
  const { plan } = useBlueprint();
  const { kpis, dateRange } = plan;
  const months = monthsBetween(dateRange.start, dateRange.end);

  return (
    <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
      <KpiCard
        icon={<Clock size={16} />}
        label="Total Duration"
        value={`${months} months`}
        sub={`${fmtDate(dateRange.start)} → ${fmtDate(dateRange.end)}`}
      />
      <KpiCard
        icon={<DollarSign size={16} />}
        label="Est. Budget"
        value={`${fmtUsd(kpis.totalEstimatedCost.low)} – ${fmtUsd(kpis.totalEstimatedCost.high)}`}
        sub={`${kpis.totalFTE} FTEs across all phases`}
        accent="text-emerald-400"
      />
      <KpiCard
        icon={<Layers size={16} />}
        label="Total Epics"
        value={String(kpis.totalEpics)}
        sub={`${kpis.totalMilestones} milestones tracked`}
        accent="text-violet-400"
      />
      <KpiCard
        icon={<AlertTriangle size={16} />}
        label="Critical Risks"
        value={String(kpis.criticalRisks)}
        sub="Require immediate mitigation"
        accent="text-rose-400"
      />
    </div>
  );
}

/* ---------- Scope Impact Summary ---------- */

function ScopeImpactSummary() {
  const { modules, plan } = useBlueprint();
  const optionalSelected = modules.filter((m) => m.isSelected && !m.isRequired);
  const moduleEpics = plan.phases.flatMap((p) =>
    p.epics.filter((e) => e.sourceModule),
  );
  const moduleRisks = plan.phases.flatMap((p) =>
    p.risks.filter((r) => r.sourceModule),
  );

  if (optionalSelected.length === 0) return null;

  return (
    <div className="rounded-xl border border-sky-500/20 bg-sky-500/5 p-4">
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-sky-400">
        Scope Impact from Selected Modules
      </h3>
      <div className="grid grid-cols-3 gap-4 text-center">
        <div>
          <p className="text-lg font-bold text-white">{optionalSelected.length}</p>
          <p className="text-[11px] text-slate-400">Add-On Modules</p>
        </div>
        <div>
          <p className="text-lg font-bold text-violet-400">+{moduleEpics.length}</p>
          <p className="text-[11px] text-slate-400">Injected Epics</p>
        </div>
        <div>
          <p className="text-lg font-bold text-rose-400">+{moduleRisks.length}</p>
          <p className="text-[11px] text-slate-400">Added Risks</p>
        </div>
      </div>
    </div>
  );
}

/* ---------- Phase Card ---------- */

function PhaseCard({ phase, index }: { phase: Phase; index: number }) {
  const colors = PHASE_COLORS[phase.id] ?? PHASE_COLORS.foundation;
  const months = monthsBetween(phase.dateRange.start, phase.dateRange.end);
  const moduleEpicCount = phase.epics.filter((e) => e.sourceModule).length;
  const displayDeliverables = phase.keyDeliverables.slice(0, 3);

  return (
    <div
      className={`relative flex flex-1 flex-col rounded-xl border ${colors.border} ${colors.bg} p-5 backdrop-blur card-glow`}
    >
      <div
        className={`mb-3 flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${colors.dot} text-slate-950`}
      >
        {index + 1}
      </div>

      <h3 className={`mb-2 text-sm font-semibold ${colors.text}`}>
        {phase.label}
      </h3>

      {/* Key Deliverables */}
      <ul className="mb-4 space-y-1">
        {displayDeliverables.map((d, i) => (
          <li key={i} className="flex items-start gap-1.5 text-[11px] text-slate-400">
            <span className={`mt-0.5 h-1 w-1 shrink-0 rounded-full ${colors.dot}`} />
            <span className="leading-tight">{d}</span>
          </li>
        ))}
        {phase.keyDeliverables.length > 3 && (
          <li className="text-[10px] italic text-slate-500">
            +{phase.keyDeliverables.length - 3} more...
          </li>
        )}
      </ul>

      <div className="mt-auto grid grid-cols-2 gap-x-4 gap-y-2 border-t border-slate-700/40 pt-3 text-xs">
        <div>
          <span className="text-slate-500">Duration</span>
          <p className="font-medium text-slate-300">{months} mo</p>
        </div>
        <div>
          <span className="text-slate-500">Epics</span>
          <p className="font-medium text-slate-300">
            {phase.epics.length}
            {moduleEpicCount > 0 && (
              <span className="ml-1 text-sky-400">(+{moduleEpicCount})</span>
            )}
          </p>
        </div>
        <div>
          <span className="text-slate-500">Start</span>
          <p className="font-medium text-slate-300">{fmtDate(phase.dateRange.start)}</p>
        </div>
        <div>
          <span className="text-slate-500">End</span>
          <p className="font-medium text-slate-300">{fmtDate(phase.dateRange.end)}</p>
        </div>
      </div>
    </div>
  );
}

/* ---------- Phase Timeline ---------- */

function PhaseTimeline() {
  const { plan } = useBlueprint();

  return (
    <div>
      <h3 className="mb-1 text-sm font-semibold text-white">Phase Overview</h3>
      <p className="mb-4 text-xs text-slate-400">
        Four sequential phases drive the migration. Module selections inject
        additional epics, primarily into the Expansion phase.
      </p>

      <div className="flex flex-col gap-3 xl:flex-row">
        {plan.phases.map((phase, i) => (
          <div key={phase.id} className="flex flex-1 items-center gap-2">
            <PhaseCard phase={phase} index={i} />
            {i < plan.phases.length - 1 && (
              <ArrowRight
                className="hidden shrink-0 text-slate-600 xl:block"
                size={16}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- Full Output Zone ---------- */

function OutputZone() {
  return (
    <section className="space-y-6">
      {/* Section header */}
      <div className="flex items-center gap-3">
        <div className="h-px flex-1 bg-gradient-to-r from-transparent via-slate-700 to-transparent" />
        <span className="text-xs font-semibold uppercase tracking-widest text-slate-500">
          Generated Plan Output
        </span>
        <div className="h-px flex-1 bg-gradient-to-r from-transparent via-slate-700 to-transparent" />
      </div>

      {/* Complexity + KPI row */}
      <div className="grid gap-4 xl:grid-cols-[1fr_3fr]">
        <div className="space-y-4">
          <ComplexityGauge />
          <ScopeImpactSummary />
        </div>
        <KeyMetrics />
      </div>

      {/* Phase timeline */}
      <PhaseTimeline />
    </section>
  );
}

/* ========================================================================== */
/*  Exported View                                                             */
/* ========================================================================== */

export default function ProjectSummary() {
  const { plan } = useBlueprint();

  return (
    <div className="space-y-8">
      {/* Page header */}
      <header>
        <h1 className="text-xl font-bold leading-snug tracking-tight text-white sm:text-2xl">
          Veeva to Salesforce Life Sciences Cloud Migration Planner
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Strategic Scoping &amp; Roadmap Engine for CRM Transformation
        </p>
        <p className="mt-0.5 text-xs text-slate-500">
          {plan.constraints.strategy} Strategy &middot; Generated{' '}
          {plan.generatedAt.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          })}
        </p>
      </header>

      {/* Two-zone layout */}
      <div className="grid gap-8 xl:grid-cols-[380px_1fr]">
        {/* INPUT ZONE — left column */}
        <InputZone />

        {/* OUTPUT ZONE — right column */}
        <OutputZone />
      </div>
    </div>
  );
}
