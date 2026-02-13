'use client';

import { useMemo } from 'react';
import {
  Calendar,
  DollarSign,
  CheckCircle2,
  AlertTriangle,
  Printer,
  TrendingUp,
  Shield,
} from 'lucide-react';

import { useBlueprint } from '@/context/BlueprintContext';
import { getExecutiveSummary, PHASE_LABELS } from '@/data/blueprintData';
import type { Risk } from '@/types';

/* ========================================================================== */
/*  Helpers                                                                    */
/* ========================================================================== */

function fmtCurrency(value: number): string {
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `$${Math.round(value / 1_000)}k`;
  return `$${Math.round(value)}`;
}

function fmtQuarter(date: Date): string {
  const q = Math.floor(date.getMonth() / 3) + 1;
  return `Q${q} ${date.getFullYear()}`;
}

function fmtFullDate(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

function getSeverityStyle(severity: Risk['severity']): { bg: string; text: string; label: string } {
  switch (severity) {
    case 'critical':
      return { bg: 'bg-red-900/50', text: 'text-red-300', label: 'Critical' };
    case 'high':
      return { bg: 'bg-orange-900/40', text: 'text-orange-300', label: 'High' };
    case 'medium':
      return { bg: 'bg-amber-900/40', text: 'text-amber-300', label: 'Medium' };
    case 'low':
      return { bg: 'bg-slate-700/60', text: 'text-slate-300', label: 'Low' };
  }
}

/* ========================================================================== */
/*  Phase stepper colors                                                       */
/* ========================================================================== */

const PHASE_DOT_COLORS = [
  'bg-sky-600',    // Foundation
  'bg-blue-600',   // Commercial Core
  'bg-indigo-600', // Omnichannel
  'bg-violet-600', // Expansion
];

/* ========================================================================== */
/*  Main Component                                                             */
/* ========================================================================== */

export default function ExecutiveSummary() {
  const { plan } = useBlueprint();
  const summary = useMemo(() => getExecutiveSummary(plan), [plan]);

  return (
    <div className="executive-summary space-y-6 p-6">
      {/* ---- Print Button ---- */}
      <div className="no-print flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Executive Summary</h1>
          <p className="mt-1 text-sm text-slate-400">
            C-Suite overview • {plan.constraints.strategy} strategy •{' '}
            {plan.constraints.modules.filter((m) => m.isSelected).length} modules in scope
          </p>
        </div>
        <button
          onClick={() => window.print()}
          className="flex items-center gap-2 rounded-lg border border-slate-600 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-200 shadow-sm transition-colors hover:bg-slate-700"
        >
          <Printer className="h-4 w-4" />
          Print / Export PDF
        </button>
      </div>

      {/* ---- Print-only header (hidden on screen) ---- */}
      <div className="print-only hidden">
        <div className="mb-1 text-xs font-medium uppercase tracking-wider text-gray-500">
          Executive Summary
        </div>
        <h1 className="text-3xl font-bold text-gray-900">
          Veeva → Salesforce Life Sciences Cloud
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Strategic Migration Blueprint • {plan.constraints.strategy} Strategy •{' '}
          {plan.constraints.modules.filter((m) => m.isSelected).length} Modules in Scope •
          Generated {plan.generatedAt.toLocaleDateString('en-US')}
        </p>
        <hr className="mt-3 border-gray-300" />
      </div>

      {/* ---- Hero Header (screen) ---- */}
      <div className="no-print rounded-xl border border-slate-700/60 bg-gradient-to-r from-slate-800 to-slate-800/80 p-6 backdrop-blur">
        <div className="mb-2 flex items-center gap-2 text-sm font-medium uppercase tracking-wider text-slate-400">
          <TrendingUp className="h-4 w-4 text-sky-400" />
          Program Catalyst
        </div>
        <h2 className="mb-2 text-3xl font-bold text-white">
          Veeva → Salesforce Life Sciences Cloud
        </h2>
        <p className="text-sm text-slate-400">
          Strategic Migration Blueprint • {plan.constraints.strategy} Strategy •{' '}
          {plan.constraints.modules.filter((m) => m.isSelected).length} Modules in Scope
        </p>
      </div>

      {/* ---- Bento Grid: Metrics + Benefits ---- */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Left: Key Metrics */}
        <div className="space-y-6">
          {/* Go-Live Date */}
          <div className="exec-card rounded-xl border border-slate-700/60 bg-slate-800/70 p-6 backdrop-blur">
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <Calendar className="h-4 w-4 text-sky-400" />
              Target Go-Live
            </div>
            <div className="text-3xl font-bold text-white">{fmtQuarter(summary.goLiveDate)}</div>
            <div className="mt-1 text-sm text-slate-300">{fmtFullDate(summary.goLiveDate)}</div>
            <div className="mt-3 text-xs text-slate-500">
              Commercial Core deployment complete — full field force enabled
            </div>
          </div>

          {/* Investment */}
          <div className="exec-card rounded-xl border border-slate-700/60 bg-slate-800/70 p-6 backdrop-blur">
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <DollarSign className="h-4 w-4 text-emerald-400" />
              Program Investment
            </div>
            <div className="text-3xl font-bold text-white">
              {fmtCurrency(summary.totalBudget.low)} – {fmtCurrency(summary.totalBudget.high)}
            </div>
            <div className="mt-1 text-sm text-slate-300">
              Blended labor cost estimate (internal + partner)
            </div>
            <div className="mt-3 flex items-center gap-4 text-xs text-slate-500">
              <span>
                Strategy:{' '}
                <span
                  className={
                    plan.constraints.strategy === 'Speed'
                      ? 'font-semibold text-sky-400'
                      : 'font-semibold text-violet-400'
                  }
                >
                  {plan.constraints.strategy}
                </span>
              </span>
              <span className="text-slate-600">•</span>
              <span>Affiliates: {plan.constraints.affiliateCount}</span>
            </div>
          </div>
        </div>

        {/* Right: Strategic Benefits */}
        <div className="exec-card rounded-xl border border-slate-700/60 bg-slate-800/70 p-6 backdrop-blur">
          <div className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <Shield className="h-4 w-4 text-emerald-400" />
            Strategic Benefits
          </div>
          <ul className="space-y-3">
            {summary.strategicBenefits.map((benefit, i) => (
              <li key={i} className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-400" />
                <span className="text-sm leading-relaxed text-slate-200">{benefit}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* ---- High-Level Roadmap (Stepper) ---- */}
      <div className="exec-card rounded-xl border border-slate-700/60 bg-slate-800/70 p-6 backdrop-blur">
        <h2 className="mb-6 text-lg font-bold text-white">Program Timeline</h2>
        <div className="relative">
          {/* Horizontal track */}
          <div className="absolute left-0 right-0 top-6 h-0.5 bg-slate-600" />

          {/* Phase markers */}
          <div className="relative grid grid-cols-4 gap-4">
            {plan.phases.map((phase, i) => (
              <div key={phase.id} className="text-center">
                <div
                  className={`relative z-10 mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border-4 border-slate-900 ${PHASE_DOT_COLORS[i]} font-bold text-white shadow-lg`}
                >
                  {i + 1}
                </div>
                <div className="text-xs font-semibold text-slate-200">
                  {PHASE_LABELS[phase.id]}
                </div>
                <div className="mt-1 text-[10px] text-slate-500">
                  {fmtQuarter(phase.dateRange.start)}
                </div>
                {i === 1 && (
                  <div className="mt-2 inline-block rounded-full bg-emerald-900/50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                    GO-LIVE
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Duration summary */}
        <div className="mt-6 border-t border-slate-700/60 pt-4 text-center text-xs text-slate-500">
          Program duration: {fmtQuarter(plan.dateRange.start)} → {fmtQuarter(plan.dateRange.end)} ({plan.kpis.totalEpics} epics, {plan.kpis.totalMilestones} milestones)
        </div>
      </div>

      {/* ---- Executive Risk Watch ---- */}
      <div className="exec-card rounded-xl border border-slate-700/60 bg-slate-800/70 p-6 backdrop-blur">
        <div className="mb-5 flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-amber-400" />
          <h2 className="text-lg font-bold text-white">Top Risks Requiring Executive Attention</h2>
        </div>

        <div className="space-y-4">
          {summary.topRisks.map((risk, i) => {
            const style = getSeverityStyle(risk.severity);
            return (
              <div
                key={risk.id}
                className="exec-risk-card rounded-lg border border-slate-700/50 bg-slate-900/60 p-4"
              >
                <div className="mb-2 flex items-start gap-4">
                  <div className="flex-1">
                    <div className="mb-1 flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-100">
                        #{i + 1} — {risk.title}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${style.bg} ${style.text}`}
                      >
                        {style.label}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-400">{risk.description}</p>
                  </div>
                </div>
                <div className="mt-3 border-t border-slate-700/50 pt-3">
                  <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    Mitigation Strategy
                  </div>
                  <p className="text-xs leading-relaxed text-slate-300">{risk.mitigation}</p>
                </div>
                <div className="mt-3 flex items-center gap-4 text-[10px] text-slate-500">
                  <span>
                    Impact:{' '}
                    <span className="font-semibold text-slate-400">
                      {Math.round(risk.impact * 100)}%
                    </span>
                  </span>
                  <span className="text-slate-600">•</span>
                  <span>
                    Likelihood:{' '}
                    <span className="font-semibold text-slate-400">
                      {Math.round(risk.likelihood * 100)}%
                    </span>
                  </span>
                  <span className="text-slate-600">•</span>
                  <span>
                    Owner:{' '}
                    <span className="capitalize text-slate-400">
                      {risk.owner.replace(/_/g, ' ')}
                    </span>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ---- Footer ---- */}
      <div className="border-t border-slate-700/40 pt-5 text-center text-xs text-slate-600">
        <p>
          Generated on {plan.generatedAt.toLocaleDateString('en-US')} • Blueprint v1.0
        </p>
        <p className="mt-1">
          For detailed project plans, risk registers, and resource allocations, refer to the full
          program documentation.
        </p>
      </div>
    </div>
  );
}
