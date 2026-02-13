'use client';

import { useBlueprint } from '@/context/BlueprintContext';
import {
  LayoutDashboard,
  Layers,
  Cpu,
  CalendarRange,
  Users,
  PieChart,
} from 'lucide-react';
import type { ReactNode } from 'react';

/* -------------------------------------------------------------------------- */
/*  Navigation items                                                          */
/* -------------------------------------------------------------------------- */

interface NavItem {
  id: string;
  label: string;
  icon: ReactNode;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'summary', label: 'Project Summary', icon: <LayoutDashboard size={20} /> },
  { id: 'epics', label: 'Epics & Features', icon: <Layers size={20} /> },
  { id: 'solution', label: 'Solution Approach', icon: <Cpu size={20} /> },
  { id: 'roadmap', label: 'Roadmap', icon: <CalendarRange size={20} /> },
  { id: 'resources', label: 'Resource Plan', icon: <Users size={20} /> },
  { id: 'executive', label: 'Executive Summary', icon: <PieChart size={20} /> },
];

/* -------------------------------------------------------------------------- */
/*  Component                                                                 */
/* -------------------------------------------------------------------------- */

export default function Sidebar() {
  const { activeTab, setActiveTab } = useBlueprint();

  return (
    <aside className="fixed inset-y-0 left-0 z-40 flex w-[72px] flex-col items-center bg-slate-900 py-6 shadow-xl lg:w-64">
      {/* ---- Brand ---- */}
      <div className="mb-10 flex items-center gap-2.5 px-4">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-500 font-bold text-white text-sm">
          Bp
        </div>
        <span className="hidden text-base font-semibold tracking-tight text-white lg:block">
          Blueprint
        </span>
      </div>

      {/* ---- Nav ---- */}
      <nav className="flex w-full flex-1 flex-col gap-1 px-2">
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              title={item.label}
              className={`
                group relative flex items-center gap-3 rounded-lg px-3 py-2.5
                text-left text-sm font-medium transition-all duration-150
                ${
                  isActive
                    ? 'bg-sky-500/15 text-sky-400'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                }
              `}
            >
              {/* Active indicator bar */}
              {isActive && (
                <span className="absolute -left-2 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-sky-400" />
              )}

              <span className="shrink-0">{item.icon}</span>
              <span className="hidden lg:block">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* ---- Footer ---- */}
      <div className="mt-auto px-4 pb-4 text-center lg:text-left">
        <p className="hidden text-xs leading-snug text-slate-300 lg:block">
          Created by
          <br />
          <span className="font-medium text-slate-200">Burak Fenercioglu</span>
        </p>
        <p className="mt-1 hidden text-[10px] text-slate-500 lg:block">v1.0</p>
      </div>
    </aside>
  );
}
