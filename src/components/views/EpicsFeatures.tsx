'use client';

import { useState } from 'react';
import { useBlueprint } from '@/context/BlueprintContext';
import {
  Layers,
  ChevronRight,
  Flag,
  Clock,
  Zap,
  ListChecks,
  Box,
  GitBranch,
  ArrowRight,
} from 'lucide-react';
import type { Epic, Phase, VeevaModuleId } from '@/types';

/* ========================================================================== */
/*  Constants                                                                 */
/* ========================================================================== */

const PHASE_COLORS: Record<string, { bg: string; border: string; dot: string; text: string; ring: string }> = {
  foundation:      { bg: 'bg-sky-500/10',     border: 'border-sky-500/30',     dot: 'bg-sky-400',     text: 'text-sky-400',     ring: 'ring-sky-500/40' },
  commercial_core: { bg: 'bg-violet-500/10',  border: 'border-violet-500/30',  dot: 'bg-violet-400',  text: 'text-violet-400',  ring: 'ring-violet-500/40' },
  omnichannel:     { bg: 'bg-amber-500/10',   border: 'border-amber-500/30',   dot: 'bg-amber-400',   text: 'text-amber-400',   ring: 'ring-amber-500/40' },
  expansion:       { bg: 'bg-emerald-500/10',  border: 'border-emerald-500/30', dot: 'bg-emerald-400', text: 'text-emerald-400', ring: 'ring-emerald-500/40' },
};

const MODULE_LABELS: Record<VeevaModuleId, { label: string; color: string }> = {
  core_crm:  { label: 'Core CRM',  color: 'bg-slate-500/20 text-slate-300' },
  promomats: { label: 'PromoMats', color: 'bg-pink-500/20 text-pink-300' },
  medical:   { label: 'Medical',   color: 'bg-teal-500/20 text-teal-300' },
  clinical:  { label: 'Clinical',  color: 'bg-orange-500/20 text-orange-300' },
  safety:    { label: 'Safety',    color: 'bg-rose-500/20 text-rose-300' },
  quality:   { label: 'Quality',   color: 'bg-cyan-500/20 text-cyan-300' },
};

function fmtDate(d: Date): string {
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

/* ========================================================================== */
/*  Module Badge                                                              */
/* ========================================================================== */

function ModuleBadge({ moduleId }: { moduleId: VeevaModuleId }) {
  const info = MODULE_LABELS[moduleId];
  return (
    <span className={`inline-flex items-center rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider ${info.color}`}>
      {info.label}
    </span>
  );
}

/* ========================================================================== */
/*  LEFT COLUMN — Epic List                                                   */
/* ========================================================================== */

function EpicListItem({
  epic,
  isSelected,
  onSelect,
}: {
  epic: Epic;
  isSelected: boolean;
  onSelect: () => void;
}) {
  const colors = PHASE_COLORS[epic.phaseId] ?? PHASE_COLORS.foundation;

  return (
    <button
      onClick={onSelect}
      className={`group w-full text-left rounded-lg border p-3 transition-all ${
        isSelected
          ? `${colors.border} ${colors.bg} ring-1 ${colors.ring}`
          : 'border-slate-700/40 bg-slate-800/30 hover:border-slate-600 hover:bg-slate-800/50'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className={`text-sm font-medium leading-snug ${isSelected ? colors.text : 'text-slate-200'}`}>
            {epic.name}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {epic.sourceModule && <ModuleBadge moduleId={epic.sourceModule} />}
            <span className="text-[10px] text-slate-500">
              {epic.effortPoints} pts · {epic.milestones.length} milestones
            </span>
          </div>
        </div>
        <ChevronRight
          size={14}
          className={`mt-0.5 shrink-0 transition-transform ${
            isSelected ? `${colors.text} translate-x-0` : 'text-slate-600 group-hover:translate-x-0.5'
          }`}
        />
      </div>
    </button>
  );
}

function PhaseGroup({
  phase,
  phaseIndex,
  selectedEpicId,
  onSelectEpic,
}: {
  phase: Phase;
  phaseIndex: number;
  selectedEpicId: string | null;
  onSelectEpic: (id: string) => void;
}) {
  const colors = PHASE_COLORS[phase.id] ?? PHASE_COLORS.foundation;

  return (
    <div>
      {/* Phase header */}
      <div className="mb-2 flex items-center gap-2">
        <div
          className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${colors.dot} text-slate-950`}
        >
          {phaseIndex + 1}
        </div>
        <h3 className={`text-xs font-semibold uppercase tracking-wider ${colors.text}`}>
          {phase.label}
        </h3>
        <span className="text-[10px] text-slate-600">
          {phase.epics.length} epics
        </span>
      </div>

      {/* Epic cards */}
      <div className="space-y-1.5 pl-2">
        {phase.epics.map((epic) => (
          <EpicListItem
            key={epic.id}
            epic={epic}
            isSelected={selectedEpicId === epic.id}
            onSelect={() => onSelectEpic(epic.id)}
          />
        ))}
      </div>
    </div>
  );
}

/* ========================================================================== */
/*  RIGHT COLUMN — Epic Detail                                                */
/* ========================================================================== */

function EpicDetail({ epic }: { epic: Epic }) {
  const colors = PHASE_COLORS[epic.phaseId] ?? PHASE_COLORS.foundation;
  const gateCount = epic.milestones.filter((m) => m.isGate).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          {epic.sourceModule && <ModuleBadge moduleId={epic.sourceModule} />}
          <span className={`text-[10px] font-medium uppercase tracking-wider ${colors.text}`}>
            {epic.phaseId.replace('_', ' ')}
          </span>
        </div>
        <h2 className="text-xl font-bold text-white">{epic.name}</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-400">
          {epic.description}
        </p>
      </div>

      {/* Stats strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-lg border border-slate-700/50 bg-slate-800/40 px-3 py-2.5">
          <div className="flex items-center gap-1.5 text-slate-500">
            <Zap size={12} />
            <span className="text-[10px] uppercase tracking-wider">Effort</span>
          </div>
          <p className="mt-1 text-lg font-bold tabular-nums text-sky-400">{epic.effortPoints} pts</p>
        </div>
        <div className="rounded-lg border border-slate-700/50 bg-slate-800/40 px-3 py-2.5">
          <div className="flex items-center gap-1.5 text-slate-500">
            <Flag size={12} />
            <span className="text-[10px] uppercase tracking-wider">Milestones</span>
          </div>
          <p className="mt-1 text-lg font-bold tabular-nums text-violet-400">{epic.milestones.length}</p>
        </div>
        <div className="rounded-lg border border-slate-700/50 bg-slate-800/40 px-3 py-2.5">
          <div className="flex items-center gap-1.5 text-slate-500">
            <Clock size={12} />
            <span className="text-[10px] uppercase tracking-wider">Gates</span>
          </div>
          <p className="mt-1 text-lg font-bold tabular-nums text-amber-400">{gateCount}</p>
        </div>
        <div className="rounded-lg border border-slate-700/50 bg-slate-800/40 px-3 py-2.5">
          <div className="flex items-center gap-1.5 text-slate-500">
            <GitBranch size={12} />
            <span className="text-[10px] uppercase tracking-wider">Deps</span>
          </div>
          <p className="mt-1 text-lg font-bold tabular-nums text-slate-300">{epic.dependencies.length}</p>
        </div>
      </div>

      {/* Features / User Stories */}
      <div>
        <div className="mb-3 flex items-center gap-2">
          <ListChecks size={16} className="text-sky-400" />
          <h3 className="text-sm font-semibold text-white">
            Features & User Stories
          </h3>
          <span className="text-xs text-slate-500">({epic.features.length})</span>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {epic.features.map((feature, i) => (
            <div
              key={i}
              className="flex items-start gap-2.5 rounded-lg border border-slate-700/40 bg-slate-800/30 px-3 py-2.5"
            >
              <div className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded text-[10px] font-bold ${colors.bg} ${colors.text} border ${colors.border}`}>
                {i + 1}
              </div>
              <span className="text-sm leading-snug text-slate-300">{feature}</span>
            </div>
          ))}
        </div>
      </div>

      {/* LSC Objects */}
      {epic.lscObjects.length > 0 && (
        <div>
          <div className="mb-3 flex items-center gap-2">
            <Box size={16} className="text-violet-400" />
            <h3 className="text-sm font-semibold text-white">
              LSC Objects Touched
            </h3>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {epic.lscObjects.map((obj) => (
              <span
                key={obj}
                className="rounded-md border border-violet-500/20 bg-violet-500/10 px-2 py-1 text-xs font-medium text-violet-300"
              >
                {obj}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Veeva Modules Replaced */}
      {epic.veevaModulesReplaced.length > 0 && (
        <div>
          <div className="mb-3 flex items-center gap-2">
            <ArrowRight size={16} className="text-rose-400" />
            <h3 className="text-sm font-semibold text-white">
              Veeva Modules Replaced
            </h3>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {epic.veevaModulesReplaced.map((mod) => (
              <span
                key={mod}
                className="rounded-md border border-rose-500/20 bg-rose-500/10 px-2 py-1 text-xs font-medium text-rose-300"
              >
                {mod}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Milestones timeline */}
      <div>
        <div className="mb-3 flex items-center gap-2">
          <Flag size={16} className="text-amber-400" />
          <h3 className="text-sm font-semibold text-white">Milestones</h3>
        </div>
        <div className="space-y-1.5">
          {epic.milestones.map((ms) => (
            <div
              key={ms.id}
              className="flex items-center gap-3 rounded-lg border border-slate-700/30 bg-slate-800/20 px-3 py-2"
            >
              <div
                className={`h-2 w-2 shrink-0 rounded-full ${
                  ms.isGate ? 'bg-amber-400' : 'bg-slate-500'
                }`}
              />
              <span className="flex-1 text-xs text-slate-300">{ms.name}</span>
              <span className="shrink-0 text-[10px] tabular-nums text-slate-500">
                {fmtDate(ms.targetDate)}
              </span>
              {ms.isGate && (
                <span className="shrink-0 rounded bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-amber-400">
                  Gate
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------- Empty state ---------- */

function EmptyDetail() {
  return (
    <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-700/50 bg-slate-800/20 p-12">
      <div className="text-center">
        <Layers className="mx-auto mb-3 text-slate-600" size={40} />
        <p className="text-sm font-medium text-slate-400">Select an Epic to view details</p>
        <p className="mt-1 text-xs text-slate-600">
          Click any epic from the list on the left
        </p>
      </div>
    </div>
  );
}

/* ========================================================================== */
/*  Exported View                                                             */
/* ========================================================================== */

export default function EpicsFeatures() {
  const { plan } = useBlueprint();
  const [selectedEpicId, setSelectedEpicId] = useState<string | null>(null);

  // Find the selected epic across all phases
  const selectedEpic = selectedEpicId
    ? plan.phases.flatMap((p) => p.epics).find((e) => e.id === selectedEpicId) ?? null
    : null;

  const totalEpics = plan.phases.reduce((sum, p) => sum + p.epics.length, 0);

  return (
    <div className="space-y-6">
      {/* Page header */}
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-white">
          Epics & Features
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          {totalEpics} epics across {plan.phases.length} phases — select an epic
          to drill into features, milestones, and dependencies.
        </p>
      </header>

      {/* Master-Detail layout */}
      <div className="grid gap-6 xl:grid-cols-[380px_1fr]">
        {/* LEFT — scrollable epic list */}
        <div className="h-[calc(100vh-180px)] space-y-5 overflow-y-auto pr-1 scrollbar-thin">
          {plan.phases.map((phase, i) => (
            <PhaseGroup
              key={phase.id}
              phase={phase}
              phaseIndex={i}
              selectedEpicId={selectedEpicId}
              onSelectEpic={setSelectedEpicId}
            />
          ))}
        </div>

        {/* RIGHT — detail pane */}
        <div className="h-[calc(100vh-180px)] overflow-y-auto rounded-xl border border-slate-700/50 bg-gradient-to-b from-slate-800/60 to-slate-800/30 p-6 backdrop-blur scrollbar-thin">
          {selectedEpic ? <EpicDetail epic={selectedEpic} /> : <EmptyDetail />}
        </div>
      </div>
    </div>
  );
}
