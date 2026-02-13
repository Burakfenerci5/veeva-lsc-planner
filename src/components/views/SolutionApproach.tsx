'use client';

import { useMemo } from 'react';
import { useBlueprint } from '@/context/BlueprintContext';
import { ARCHITECTURE_MAPPINGS } from '@/data/blueprintData';
import {
  Database,
  Cloud,
  ArrowRightLeft,
  Server,
  Shield,
  FlaskConical,
  Microscope,
  FileCheck,
  FileText,
  Megaphone,
  ArrowRight,
  Table2,
} from 'lucide-react';
import type { ModuleComplexity, VeevaModuleId } from '@/types';

/* ========================================================================== */
/*  Constants                                                                 */
/* ========================================================================== */

const MODULE_LABELS: Record<VeevaModuleId, string> = {
  core_crm: 'Core CRM',
  promomats: 'PromoMats',
  medical: 'Medical',
  clinical: 'Clinical',
  safety: 'Safety',
  quality: 'Quality',
};

const MODULE_COLORS: Record<VeevaModuleId, { bg: string; border: string; text: string; dot: string }> = {
  core_crm:  { bg: 'bg-sky-500/10',    border: 'border-sky-500/30',    text: 'text-sky-400',    dot: 'bg-sky-400' },
  promomats: { bg: 'bg-pink-500/10',   border: 'border-pink-500/30',   text: 'text-pink-400',   dot: 'bg-pink-400' },
  medical:   { bg: 'bg-teal-500/10',   border: 'border-teal-500/30',   text: 'text-teal-400',   dot: 'bg-teal-400' },
  clinical:  { bg: 'bg-orange-500/10', border: 'border-orange-500/30', text: 'text-orange-400', dot: 'bg-orange-400' },
  safety:    { bg: 'bg-rose-500/10',   border: 'border-rose-500/30',   text: 'text-rose-400',   dot: 'bg-rose-400' },
  quality:   { bg: 'bg-cyan-500/10',   border: 'border-cyan-500/30',   text: 'text-cyan-400',   dot: 'bg-cyan-400' },
};

const COMPLEXITY_BADGE: Record<ModuleComplexity, { bg: string; text: string }> = {
  Low:    { bg: 'bg-emerald-500/15 border-emerald-500/30', text: 'text-emerald-400' },
  Medium: { bg: 'bg-amber-500/15 border-amber-500/30',    text: 'text-amber-400' },
  High:   { bg: 'bg-rose-500/15 border-rose-500/30',      text: 'text-rose-400' },
};

const METHOD_BADGE: Record<string, string> = {
  'Re-implementation': 'bg-violet-500/15 border-violet-500/30 text-violet-400',
  'Data Migration':    'bg-sky-500/15 border-sky-500/30 text-sky-400',
  'Lift & Shift':      'bg-emerald-500/15 border-emerald-500/30 text-emerald-400',
  'API Integration':   'bg-amber-500/15 border-amber-500/30 text-amber-400',
  'Configuration':     'bg-slate-500/15 border-slate-500/30 text-slate-400',
};

/* ========================================================================== */
/*  Architecture Diagram — Top Section                                        */
/* ========================================================================== */

/** A single block in the architecture diagram. */
function ArchBlock({
  label,
  sublabel,
  icon,
  active = false,
  colorClass = 'border-slate-700/50 bg-slate-800/40',
  activeClass = 'border-sky-500/40 bg-sky-500/10',
  textClass = 'text-slate-400',
  activeTextClass = 'text-sky-400',
}: {
  label: string;
  sublabel?: string;
  icon: React.ReactNode;
  active?: boolean;
  colorClass?: string;
  activeClass?: string;
  textClass?: string;
  activeTextClass?: string;
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-xl border px-3 py-3 text-center transition-all duration-300 ${
        active ? activeClass : colorClass
      }`}
    >
      <div className={`mb-1.5 ${active ? activeTextClass : textClass}`}>{icon}</div>
      <p className={`text-xs font-semibold leading-tight ${active ? activeTextClass : 'text-slate-300'}`}>
        {label}
      </p>
      {sublabel && (
        <p className="mt-0.5 text-[10px] leading-tight text-slate-500">{sublabel}</p>
      )}
    </div>
  );
}

function ArchitectureDiagram() {
  const { modules } = useBlueprint();
  const selected = new Set(modules.filter((m) => m.isSelected).map((m) => m.id));

  return (
    <div className="rounded-xl border border-slate-700/50 bg-gradient-to-b from-slate-800/60 to-slate-800/30 p-6 backdrop-blur">
      <h3 className="mb-1 text-sm font-semibold text-white">Target Architecture</h3>
      <p className="mb-5 text-xs text-slate-500">
        Active modules are highlighted. Greyed blocks are not in scope.
      </p>

      {/* ---- Integration Layer (top) ---- */}
      <div className="mb-3">
        <p className="mb-1.5 text-[10px] font-medium uppercase tracking-wider text-slate-600">
          Integration Layer
        </p>
        <div className="grid grid-cols-3 gap-2">
          <ArchBlock
            label="MuleSoft"
            sublabel="Anypoint Platform"
            icon={<ArrowRightLeft size={18} />}
            active
            activeClass="border-amber-500/40 bg-amber-500/10"
            activeTextClass="text-amber-400"
          />
          <ArchBlock
            label="Platform Events"
            sublabel="Real-Time Sync"
            icon={<Server size={18} />}
            active
            activeClass="border-amber-500/40 bg-amber-500/10"
            activeTextClass="text-amber-400"
          />
          <ArchBlock
            label="Marketing Cloud"
            sublabel="Journeys & Email"
            icon={<Megaphone size={18} />}
            active={selected.has('core_crm')}
          />
        </div>
      </div>

      {/* ---- Connector ---- */}
      <div className="flex items-center justify-center py-1">
        <div className="h-4 w-px bg-slate-700" />
      </div>

      {/* ---- Application Layer (middle) ---- */}
      <div className="mb-3">
        <p className="mb-1.5 text-[10px] font-medium uppercase tracking-wider text-slate-600">
          Life Sciences Cloud — Application Modules
        </p>
        <div className="grid grid-cols-3 gap-2 lg:grid-cols-6">
          <ArchBlock
            label="HCP 360"
            sublabel="Visit & Call Mgmt"
            icon={<Cloud size={18} />}
            active={selected.has('core_crm')}
          />
          <ArchBlock
            label="PromoMats"
            sublabel="MLR & Content"
            icon={<FileText size={18} />}
            active={selected.has('promomats')}
            activeClass="border-pink-500/40 bg-pink-500/10"
            activeTextClass="text-pink-400"
          />
          <ArchBlock
            label="Medical Affairs"
            sublabel="MSL & MI"
            icon={<Microscope size={18} />}
            active={selected.has('medical')}
            activeClass="border-teal-500/40 bg-teal-500/10"
            activeTextClass="text-teal-400"
          />
          <ArchBlock
            label="Clinical / CTMS"
            sublabel="Trials & Sites"
            icon={<FlaskConical size={18} />}
            active={selected.has('clinical')}
            activeClass="border-orange-500/40 bg-orange-500/10"
            activeTextClass="text-orange-400"
          />
          <ArchBlock
            label="Safety"
            sublabel="AE & Pharmacovigilance"
            icon={<Shield size={18} />}
            active={selected.has('safety')}
            activeClass="border-rose-500/40 bg-rose-500/10"
            activeTextClass="text-rose-400"
          />
          <ArchBlock
            label="Quality / QMS"
            sublabel="CAPA & Deviations"
            icon={<FileCheck size={18} />}
            active={selected.has('quality')}
            activeClass="border-cyan-500/40 bg-cyan-500/10"
            activeTextClass="text-cyan-400"
          />
        </div>
      </div>

      {/* ---- Connector ---- */}
      <div className="flex items-center justify-center py-1">
        <div className="h-4 w-px bg-slate-700" />
      </div>

      {/* ---- Platform Layer (bottom) ---- */}
      <div className="space-y-2">
        <p className="mb-1.5 text-[10px] font-medium uppercase tracking-wider text-slate-600">
          Platform Foundation
        </p>
        
        {/* Data Cloud sub-layer */}
        <div>
          <p className="mb-1 text-[9px] font-medium uppercase tracking-wider text-slate-600/80">
            Data Cloud
          </p>
          <div className="grid grid-cols-2 gap-2">
            <ArchBlock
              label="Semantic Layer"
              sublabel="Unified Data Model"
              icon={<Database size={18} />}
              active
              activeClass="border-indigo-500/40 bg-indigo-500/10"
              activeTextClass="text-indigo-400"
            />
            <ArchBlock
              label="Vector DB"
              sublabel="Intelligent Context"
              icon={<Database size={18} />}
              active
              activeClass="border-indigo-500/40 bg-indigo-500/10"
              activeTextClass="text-indigo-400"
            />
          </div>
        </div>

        {/* Intelligence & Analytics */}
        <div className="grid grid-cols-3 gap-2">
          <ArchBlock
            label="Agentforce"
            sublabel="Autonomous Sales Agent"
            icon={<Server size={18} />}
            active={selected.has('core_crm')}
            activeClass="border-violet-500/40 bg-violet-500/10"
            activeTextClass="text-violet-400"
          />
          <ArchBlock
            label="Tableau Next"
            sublabel="Pulse Insights"
            icon={<Table2 size={18} />}
            active={selected.has('core_crm')}
            activeClass="border-emerald-500/40 bg-emerald-500/10"
            activeTextClass="text-emerald-400"
          />
          <ArchBlock
            label="OmniStudio"
            sublabel="FlexCards & OmniScripts"
            icon={<Server size={18} />}
            active
            activeClass="border-indigo-500/40 bg-indigo-500/10"
            activeTextClass="text-indigo-400"
          />
        </div>
      </div>

      {/* ---- Legend ---- */}
      <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-slate-700/40 pt-3">
        <div className="flex items-center gap-1.5">
          <div className="h-2.5 w-2.5 rounded-sm border border-sky-500/40 bg-sky-500/20" />
          <span className="text-[10px] text-slate-500">Active / In Scope</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="h-2.5 w-2.5 rounded-sm border border-slate-700/50 bg-slate-800/40" />
          <span className="text-[10px] text-slate-500">Not Selected</span>
        </div>
      </div>
    </div>
  );
}

/* ========================================================================== */
/*  Migration Matrix — Bottom Section                                         */
/* ========================================================================== */

function MigrationMatrix() {
  const { modules } = useBlueprint();
  const selectedIds = useMemo(
    () => new Set(modules.filter((m) => m.isSelected).map((m) => m.id)),
    [modules],
  );

  // Filter mappings to only selected modules, group by module
  const filteredMappings = useMemo(
    () => ARCHITECTURE_MAPPINGS.filter((m) => selectedIds.has(m.module)),
    [selectedIds],
  );

  const grouped = useMemo(() => {
    const map = new Map<VeevaModuleId, typeof filteredMappings>();
    for (const m of filteredMappings) {
      const arr = map.get(m.module) ?? [];
      arr.push(m);
      map.set(m.module, arr);
    }
    return map;
  }, [filteredMappings]);

  const stats = useMemo(() => {
    const byMethod = new Map<string, number>();
    const byComplexity = new Map<ModuleComplexity, number>();
    for (const m of filteredMappings) {
      byMethod.set(m.migrationMethod, (byMethod.get(m.migrationMethod) ?? 0) + 1);
      byComplexity.set(m.complexity, (byComplexity.get(m.complexity) ?? 0) + 1);
    }
    return { byMethod, byComplexity, total: filteredMappings.length };
  }, [filteredMappings]);

  return (
    <div className="rounded-xl border border-slate-700/50 bg-gradient-to-b from-slate-800/60 to-slate-800/30 p-6 backdrop-blur">
      <div className="mb-5 flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Table2 size={16} className="text-sky-400" />
            <h3 className="text-sm font-semibold text-white">Migration Matrix</h3>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {stats.total} component mappings across {grouped.size} module{grouped.size !== 1 ? 's' : ''} in scope.
          </p>
        </div>
        {/* Quick stats */}
        <div className="hidden gap-3 sm:flex">
          {(['High', 'Medium', 'Low'] as ModuleComplexity[]).map((c) => (
            <div key={c} className="text-center">
              <p className={`text-lg font-bold tabular-nums ${COMPLEXITY_BADGE[c].text}`}>
                {stats.byComplexity.get(c) ?? 0}
              </p>
              <p className="text-[10px] text-slate-500">{c}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[700px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-700/50">
              <th className="pb-2 pr-3 text-[10px] font-medium uppercase tracking-wider text-slate-500">
                Veeva Component
              </th>
              <th className="pb-2 px-3 text-[10px] font-medium uppercase tracking-wider text-slate-500 text-center w-8">
                {/* arrow */}
              </th>
              <th className="pb-2 px-3 text-[10px] font-medium uppercase tracking-wider text-slate-500">
                LSC Target
              </th>
              <th className="pb-2 px-3 text-[10px] font-medium uppercase tracking-wider text-slate-500">
                Method
              </th>
              <th className="pb-2 px-3 text-[10px] font-medium uppercase tracking-wider text-slate-500">
                Complexity
              </th>
              <th className="pb-2 pl-3 text-[10px] font-medium uppercase tracking-wider text-slate-500">
                Rationale
              </th>
            </tr>
          </thead>
          <tbody>
            {Array.from(grouped.entries()).map(([moduleId, mappings]) => {
              const mc = MODULE_COLORS[moduleId];
              return mappings.map((mapping, idx) => (
                <tr
                  key={`${moduleId}-${idx}`}
                  className="border-b border-slate-800/60 transition-colors hover:bg-slate-800/30"
                >
                  {/* Veeva source */}
                  <td className="py-2.5 pr-3">
                    <div className="flex items-center gap-2">
                      {idx === 0 && (
                        <span
                          className={`inline-flex shrink-0 items-center rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider border ${mc.bg} ${mc.border} ${mc.text}`}
                        >
                          {MODULE_LABELS[moduleId]}
                        </span>
                      )}
                      <span className="text-xs text-slate-300">{mapping.veevaComponent}</span>
                    </div>
                  </td>

                  {/* Arrow */}
                  <td className="px-3 text-center">
                    <ArrowRight size={12} className="mx-auto text-slate-600" />
                  </td>

                  {/* LSC target */}
                  <td className="px-3 py-2.5">
                    <span className="text-xs font-medium text-sky-300">{mapping.lscComponent}</span>
                  </td>

                  {/* Migration method */}
                  <td className="px-3 py-2.5">
                    <span
                      className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-medium ${
                        METHOD_BADGE[mapping.migrationMethod] ?? METHOD_BADGE['Configuration']
                      }`}
                    >
                      {mapping.migrationMethod}
                    </span>
                  </td>

                  {/* Complexity */}
                  <td className="px-3 py-2.5">
                    <span
                      className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold ${COMPLEXITY_BADGE[mapping.complexity].bg} ${COMPLEXITY_BADGE[mapping.complexity].text}`}
                    >
                      {mapping.complexity}
                    </span>
                  </td>

                  {/* Rationale */}
                  <td className="pl-3 py-2.5">
                    <p className="max-w-xs text-[11px] leading-relaxed text-slate-500">
                      {mapping.rationale}
                    </p>
                  </td>
                </tr>
              ));
            })}
          </tbody>
        </table>
      </div>

      {filteredMappings.length === 0 && (
        <div className="py-12 text-center">
          <p className="text-sm text-slate-500">No modules selected. Enable modules in the Project Summary to see mappings.</p>
        </div>
      )}
    </div>
  );
}

/* ========================================================================== */
/*  Exported View                                                             */
/* ========================================================================== */

export default function SolutionApproach() {
  const { modules } = useBlueprint();
  const selectedCount = modules.filter((m) => m.isSelected).length;
  const mappingCount = ARCHITECTURE_MAPPINGS.filter((m) =>
    modules.some((mod) => mod.id === m.module && mod.isSelected),
  ).length;

  return (
    <div className="space-y-6">
      {/* Page header */}
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-white">
          Solution Approach
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Target architecture and component-level migration mapping — {selectedCount} module{selectedCount !== 1 ? 's' : ''} in scope, {mappingCount} component mappings.
        </p>
      </header>

      {/* Architecture Diagram */}
      <ArchitectureDiagram />

      {/* Migration Matrix */}
      <MigrationMatrix />
    </div>
  );
}
