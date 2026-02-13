'use client';

import { useMemo, useState } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import {
  Users,
  DollarSign,
  TrendingUp,
  Flame,
  ChevronDown,
  ChevronUp,
  ExternalLink,
} from 'lucide-react';

import { useBlueprint } from '@/context/BlueprintContext';
import {
  MONTHLY_COST_PER_FTE,
  ROLE_LABELS,
  ROLE_CATEGORY,
  ROLE_WORKSTREAM,
  PHASE_ORDER,
  PHASE_LABELS,
} from '@/data/blueprintData';
import type {
  TeamRole,
  PhaseId,
  Phase,
  Workstream,
} from '@/types';

/* ========================================================================== */
/*  Constants                                                                  */
/* ========================================================================== */

/** Render order for the 6 workstreams in the staffing table. */
const WORKSTREAM_ORDER: Workstream[] = [
  'PMO & Governance',
  'Functional & Product',
  'Technical & Architecture',
  'Data & Migration',
  'Quality & Validation',
  'OCM & Training',
];

/** Visual styling for each workstream section header. */
const WORKSTREAM_STYLE: Record<Workstream, { bg: string; text: string }> = {
  'PMO & Governance': { bg: 'bg-slate-700/30', text: 'text-slate-300' },
  'Functional & Product': { bg: 'bg-indigo-900/25', text: 'text-indigo-400' },
  'Technical & Architecture': { bg: 'bg-sky-900/25', text: 'text-sky-400' },
  'Data & Migration': { bg: 'bg-amber-900/25', text: 'text-amber-400' },
  'Quality & Validation': { bg: 'bg-emerald-900/25', text: 'text-emerald-400' },
  'OCM & Training': { bg: 'bg-violet-900/25', text: 'text-violet-400' },
};

/* ========================================================================== */
/*  Helpers                                                                    */
/* ========================================================================== */

function addMonths(date: Date, months: number): Date {
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d;
}

/** Format currency: $1.2M, $150k, $900 */
function fmtCurrency(value: number): string {
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `$${Math.round(value / 1_000)}k`;
  return `$${Math.round(value)}`;
}

/** Short month label: "Jan 25" */
function monthLabel(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
}

/** Check if a month (1st day) falls within a phase's date range */
function isMonthInPhase(monthStart: Date, phase: Phase): boolean {
  const monthEnd = addMonths(monthStart, 1);
  return phase.dateRange.start < monthEnd && phase.dateRange.end > monthStart;
}

/** Collect unique roles across all phases, sorted by workstream then alphabetically. */
function collectAllRoles(phases: Phase[]): TeamRole[] {
  const roleSet = new Set<TeamRole>();
  for (const phase of phases) {
    for (const alloc of phase.resourcePlan.allocations) {
      roleSet.add(alloc.role);
    }
  }
  const wsIndex = (r: TeamRole) => WORKSTREAM_ORDER.indexOf(ROLE_WORKSTREAM[r]);
  return Array.from(roleSet).sort((a, b) => {
    const wa = wsIndex(a);
    const wb = wsIndex(b);
    if (wa !== wb) return wa - wb;
    return ROLE_LABELS[a].localeCompare(ROLE_LABELS[b]);
  });
}

/* ========================================================================== */
/*  Monthly burn rate computation                                              */
/* ========================================================================== */

interface MonthlyDataPoint {
  label: string;
  date: Date;
  technical: number;
  business: number;
  total: number;
  totalFte: number;
}

function computeMonthlyBurn(
  phases: Phase[],
  programStart: Date,
  programEnd: Date,
): MonthlyDataPoint[] {
  const data: MonthlyDataPoint[] = [];
  let cursor = new Date(programStart.getFullYear(), programStart.getMonth(), 1);
  const end = new Date(programEnd.getFullYear(), programEnd.getMonth() + 1, 1);

  while (cursor < end) {
    let technical = 0;
    let business = 0;
    let totalFte = 0;

    for (const phase of phases) {
      if (!isMonthInPhase(cursor, phase)) continue;
      for (const alloc of phase.resourcePlan.allocations) {
        const cost = alloc.fte * MONTHLY_COST_PER_FTE[alloc.role];
        if (ROLE_CATEGORY[alloc.role] === 'Technical') {
          technical += cost;
        } else {
          business += cost;
        }
        totalFte += alloc.fte;
      }
    }

    data.push({
      label: monthLabel(cursor),
      date: new Date(cursor),
      technical: Math.round(technical),
      business: Math.round(business),
      total: Math.round(technical + business),
      totalFte: Math.round(totalFte * 10) / 10,
    });

    cursor = addMonths(cursor, 1);
  }

  return data;
}

/* ========================================================================== */
/*  Staffing table data                                                        */
/* ========================================================================== */

interface StaffingRow {
  role: TeamRole;
  label: string;
  workstream: Workstream;
  isExternal: boolean;
  fteByPhase: Record<PhaseId, number>;
  totalCost: number;
}

function computeStaffingRows(phases: Phase[]): StaffingRow[] {
  const roles = collectAllRoles(phases);
  const rows: StaffingRow[] = [];

  for (const role of roles) {
    const fteByPhase: Record<PhaseId, number> = {} as Record<PhaseId, number>;
    let totalCost = 0;
    let ext = false;

    for (const phase of phases) {
      const alloc = phase.resourcePlan.allocations.find((a) => a.role === role);
      const fte = alloc?.fte ?? 0;
      fteByPhase[phase.id] = fte;
      if (alloc?.isExternal) ext = true;

      // Compute phase duration in months for cost
      const durationMs = phase.dateRange.end.getTime() - phase.dateRange.start.getTime();
      const durationMonths = durationMs / (1000 * 60 * 60 * 24 * 30.44);
      totalCost += fte * MONTHLY_COST_PER_FTE[role] * durationMonths;
    }

    rows.push({
      role,
      label: ROLE_LABELS[role],
      workstream: ROLE_WORKSTREAM[role],
      isExternal: ext,
      fteByPhase,
      totalCost: Math.round(totalCost),
    });
  }

  return rows;
}

/* ========================================================================== */
/*  Subcomponents                                                              */
/* ========================================================================== */

/* ---- KPI Card ---- */

function KpiCard({
  icon,
  title,
  value,
  subtitle,
  accent,
}: {
  icon: React.ReactNode;
  title: string;
  value: string;
  subtitle?: string;
  accent: string;
}) {
  return (
    <div className="rounded-xl border border-slate-700/60 bg-slate-800/70 p-5 backdrop-blur">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">{title}</p>
          <p className={`mt-1.5 text-2xl font-bold ${accent}`}>{value}</p>
          {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
        </div>
        <div className={`rounded-lg p-2 ${accent.replace('text-', 'bg-').replace(/\d+$/, '900/40')}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}

/* ---- Custom Tooltip ---- */

interface TooltipPayloadItem {
  name: string;
  value: number;
  color: string;
}

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;

  const total = payload.reduce((s, p) => s + (p.value ?? 0), 0);

  return (
    <div className="rounded-lg border border-slate-600 bg-slate-800 px-4 py-3 shadow-xl">
      <p className="mb-2 text-xs font-semibold text-slate-300">{label}</p>
      {payload.map((entry) => (
        <div key={entry.name} className="flex items-center justify-between gap-6 text-xs">
          <span className="flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: entry.color }}
            />
            {entry.name}
          </span>
          <span className="font-mono text-slate-200">{fmtCurrency(entry.value)}</span>
        </div>
      ))}
      <div className="mt-2 border-t border-slate-600 pt-1.5 text-xs font-bold text-white">
        Total: {fmtCurrency(total)}
      </div>
    </div>
  );
}

/* ---- Heat-map FTE cell ---- */

function FteCell({ value }: { value: number }) {
  if (value === 0) return <td className="px-3 py-2.5 text-center text-xs text-slate-600">—</td>;

  let bg = 'bg-slate-800/40';
  let text = 'text-slate-300';
  if (value >= 3.0) {
    bg = 'bg-red-900/40';
    text = 'text-red-300 font-semibold';
  } else if (value >= 2.0) {
    bg = 'bg-amber-900/30';
    text = 'text-amber-300 font-medium';
  } else if (value >= 1.0) {
    bg = 'bg-sky-900/30';
    text = 'text-sky-300';
  }

  return (
    <td className={`px-3 py-2.5 text-center text-xs ${bg} ${text}`}>
      {value.toFixed(1)}
    </td>
  );
}

/* ---- Workstream section header ---- */

function WorkstreamHeader({ ws }: { ws: Workstream }) {
  const style = WORKSTREAM_STYLE[ws];
  return (
    <tr>
      <td
        colSpan={PHASE_ORDER.length + 2}
        className={`${style.bg} px-4 py-1.5 text-[10px] font-bold uppercase tracking-widest ${style.text}`}
      >
        {ws}
      </td>
    </tr>
  );
}

/* ---- Staffing Row ---- */

function StaffingRowView({ row }: { row: StaffingRow }) {
  return (
    <tr className="border-b border-slate-700/30 transition-colors hover:bg-slate-700/20">
      <td className="px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-slate-200">{row.label}</span>
          {row.isExternal ? (
            <span className="rounded bg-amber-900/40 px-1.5 py-0.5 text-[10px] font-medium text-amber-400">
              Partner
            </span>
          ) : (
            <span className="rounded bg-sky-900/30 px-1.5 py-0.5 text-[10px] font-medium text-sky-400">
              Internal
            </span>
          )}
        </div>
      </td>
      {PHASE_ORDER.map((pid) => (
        <FteCell key={pid} value={row.fteByPhase[pid] ?? 0} />
      ))}
      <td className="px-4 py-2.5 text-right text-xs font-medium text-slate-300">
        {fmtCurrency(row.totalCost)}
      </td>
    </tr>
  );
}

/* ========================================================================== */
/*  Main Component                                                             */
/* ========================================================================== */

export default function ResourcePlan() {
  const { plan } = useBlueprint();
  const [tableExpanded, setTableExpanded] = useState(true);

  // Derived data
  const monthlyData = useMemo(
    () => computeMonthlyBurn(plan.phases, plan.dateRange.start, plan.dateRange.end),
    [plan],
  );

  const staffingRows = useMemo(() => computeStaffingRows(plan.phases), [plan]);

  // Group rows by workstream for table rendering
  const rowsByWorkstream = useMemo(() => {
    const map = new Map<Workstream, StaffingRow[]>();
    for (const ws of WORKSTREAM_ORDER) {
      const rows = staffingRows.filter((r) => r.workstream === ws);
      if (rows.length > 0) map.set(ws, rows);
    }
    return map;
  }, [staffingRows]);

  // Count active workstreams
  const activeWorkstreams = rowsByWorkstream.size;

  // KPI computations
  const peakHeadcount = useMemo(
    () => Math.max(...monthlyData.map((d) => d.totalFte)),
    [monthlyData],
  );

  const totalLaborCost = useMemo(
    () => monthlyData.reduce((sum, d) => sum + d.total, 0),
    [monthlyData],
  );

  const avgBurnRate = useMemo(
    () => (monthlyData.length > 0 ? totalLaborCost / monthlyData.length : 0),
    [totalLaborCost, monthlyData],
  );

  const peakBurnRate = useMemo(
    () => Math.max(...monthlyData.map((d) => d.total)),
    [monthlyData],
  );

  const totalMonths = monthlyData.length;
  const durationYears = (totalMonths / 12).toFixed(1);

  // Staffing totals per phase (for footer)
  const phaseFteTotals = useMemo(() => {
    const totals: Record<PhaseId, number> = {} as Record<PhaseId, number>;
    for (const pid of PHASE_ORDER) {
      totals[pid] = staffingRows.reduce((s, r) => s + (r.fteByPhase[pid] ?? 0), 0);
    }
    return totals;
  }, [staffingRows]);

  const grandTotalCost = useMemo(
    () => staffingRows.reduce((s, r) => s + r.totalCost, 0),
    [staffingRows],
  );

  return (
    <div className="space-y-6 p-6">
      {/* ---- Header ---- */}
      <div>
        <h1 className="text-2xl font-bold text-white">Resource Plan</h1>
        <p className="mt-1 text-sm text-slate-400">
          Multi-workstream staffing &amp; budget model across {totalMonths} months (
          {durationYears} yrs) • {activeWorkstreams} workstreams • {staffingRows.length} roles
        </p>
      </div>

      {/* ---- KPI Strip ---- */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          icon={<Users className="h-5 w-5 text-sky-400" />}
          title="Peak Headcount"
          value={`${peakHeadcount.toFixed(1)} FTEs`}
          subtitle="Max in any single month"
          accent="text-sky-400"
        />
        <KpiCard
          icon={<DollarSign className="h-5 w-5 text-emerald-400" />}
          title="Total Labor Cost"
          value={fmtCurrency(totalLaborCost)}
          subtitle={`Over ${totalMonths} months`}
          accent="text-emerald-400"
        />
        <KpiCard
          icon={<TrendingUp className="h-5 w-5 text-violet-400" />}
          title="Avg. Burn Rate"
          value={`${fmtCurrency(avgBurnRate)}/mo`}
          subtitle={`Peak: ${fmtCurrency(peakBurnRate)}/mo`}
          accent="text-violet-400"
        />
        <KpiCard
          icon={<Flame className="h-5 w-5 text-amber-400" />}
          title="Cost Efficiency"
          value={fmtCurrency(totalLaborCost / (plan.kpis.totalEpics || 1))}
          subtitle={`Per epic (${plan.kpis.totalEpics} total)`}
          accent="text-amber-400"
        />
      </div>

      {/* ---- Cost Curve Chart ---- */}
      <div className="rounded-xl border border-slate-700/60 bg-slate-800/70 p-5 backdrop-blur">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-white">Monthly Burn Rate</h2>
            <p className="text-xs text-slate-400">
              Stacked area: Technical (build, data &amp; QA) vs Business (PMO, functional &amp;
              OCM)
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-sky-500/80" />
              Technical
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-violet-500/80" />
              Business
            </span>
          </div>
        </div>

        <div className="h-[340px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={monthlyData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorTech" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0.05} />
                </linearGradient>
                <linearGradient id="colorBiz" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.05} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis
                dataKey="label"
                tick={{ fill: '#94a3b8', fontSize: 11 }}
                tickLine={false}
                axisLine={{ stroke: '#475569' }}
                interval={Math.max(0, Math.floor(monthlyData.length / 12) - 1)}
              />
              <YAxis
                tick={{ fill: '#94a3b8', fontSize: 11 }}
                tickLine={false}
                axisLine={{ stroke: '#475569' }}
                tickFormatter={(v: number) => fmtCurrency(v)}
                width={65}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend
                wrapperStyle={{ fontSize: 12, color: '#94a3b8', paddingTop: 8 }}
                iconType="square"
                iconSize={10}
              />
              <Area
                type="monotone"
                dataKey="technical"
                name="Technical"
                stackId="1"
                stroke="#0ea5e9"
                fill="url(#colorTech)"
                strokeWidth={2}
              />
              <Area
                type="monotone"
                dataKey="business"
                name="Business"
                stackId="1"
                stroke="#8b5cf6"
                fill="url(#colorBiz)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* ---- Staffing Table ---- */}
      <div className="rounded-xl border border-slate-700/60 bg-slate-800/70 backdrop-blur">
        {/* Header */}
        <button
          onClick={() => setTableExpanded((p) => !p)}
          className="flex w-full items-center justify-between px-5 py-4 text-left"
        >
          <div>
            <h2 className="text-lg font-semibold text-white">Staffing Matrix by Workstream</h2>
            <p className="text-xs text-slate-400">
              {activeWorkstreams} workstreams • {staffingRows.length} roles • FTE heat-mapped
              for high-demand positions
            </p>
          </div>
          {tableExpanded ? (
            <ChevronUp className="h-5 w-5 text-slate-400" />
          ) : (
            <ChevronDown className="h-5 w-5 text-slate-400" />
          )}
        </button>

        {tableExpanded && (
          <div className="overflow-x-auto px-1 pb-4">
            <table className="w-full min-w-[750px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-700/60">
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Role
                  </th>
                  {PHASE_ORDER.map((pid) => (
                    <th
                      key={pid}
                      className="px-3 py-3 text-center text-xs font-semibold uppercase tracking-wider text-slate-400"
                    >
                      {PHASE_LABELS[pid]}
                    </th>
                  ))}
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Total Cost
                  </th>
                </tr>
              </thead>

              <tbody>
                {WORKSTREAM_ORDER.map((ws) => {
                  const rows = rowsByWorkstream.get(ws);
                  if (!rows || rows.length === 0) return null;
                  return (
                    <WorkstreamGroup key={ws} ws={ws} rows={rows} />
                  );
                })}
              </tbody>

              {/* Footer totals */}
              <tfoot>
                <tr className="border-t border-slate-600">
                  <td className="px-4 py-3 text-xs font-bold uppercase text-white">
                    Total FTEs
                  </td>
                  {PHASE_ORDER.map((pid) => (
                    <td
                      key={pid}
                      className="px-3 py-3 text-center text-xs font-bold text-white"
                    >
                      {phaseFteTotals[pid].toFixed(1)}
                    </td>
                  ))}
                  <td className="px-4 py-3 text-right text-xs font-bold text-emerald-400">
                    {fmtCurrency(grandTotalCost)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      {/* ---- Footer Note ---- */}
      <div className="flex items-center gap-2 rounded-lg border border-slate-700/40 bg-slate-800/40 px-4 py-3">
        <ExternalLink className="h-4 w-4 flex-shrink-0 text-slate-500" />
        <p className="text-xs text-slate-500">
          Rates are blended monthly estimates (USD). Actual costs vary by geography, vendor
          contracts, and internal/partner mix. Strategy &quot;Speed&quot; applies a 20%
          compression premium; &quot;Compliance&quot; adds 15% validation overhead. Ramping curves
          reflect typical enterprise transformation patterns (Data peaks mid-program, OCM peaks
          at rollout).
        </p>
      </div>
    </div>
  );
}

/* ========================================================================== */
/*  Workstream Group (header + rows)                                           */
/* ========================================================================== */

function WorkstreamGroup({ ws, rows }: { ws: Workstream; rows: StaffingRow[] }) {
  return (
    <>
      <WorkstreamHeader ws={ws} />
      {rows.map((row) => (
        <StaffingRowView key={row.role} row={row} />
      ))}
    </>
  );
}
