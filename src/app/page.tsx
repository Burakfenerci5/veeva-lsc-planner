'use client';

import { useBlueprint } from '@/context/BlueprintContext';
import ProjectSummary from '@/components/views/ProjectSummary';
import EpicsFeatures from '@/components/views/EpicsFeatures';
import SolutionApproach from '@/components/views/SolutionApproach';
import RoadmapView from '@/components/views/RoadmapView';
import ResourcePlan from '@/components/views/ResourcePlan';
import ExecutiveSummary from '@/components/views/ExecutiveSummary';

/* ========================================================================== */
/*  Placeholder view for tabs not yet built                                   */
/* ========================================================================== */

function ComingSoon({ label }: { label: string }) {
  return (
    <div className="flex h-[60vh] items-center justify-center">
      <div className="text-center">
        <p className="text-lg font-semibold text-slate-400">{label}</p>
        <p className="mt-1 text-sm text-slate-600">This view is under construction.</p>
      </div>
    </div>
  );
}

/* ========================================================================== */
/*  Tab → View mapping                                                        */
/* ========================================================================== */

const TAB_LABELS: Record<string, string> = {
  summary: 'Project Summary',
  epics: 'Epics & Features',
  solution: 'Solution Approach',
  roadmap: 'Roadmap',
  resources: 'Resource Plan',
  executive: 'Executive Summary',
};

/* ========================================================================== */
/*  Page (Tab Switcher)                                                       */
/* ========================================================================== */

export default function Page() {
  const { activeTab } = useBlueprint();

  switch (activeTab) {
    case 'summary':
      return <ProjectSummary />;
    case 'epics':
      return <EpicsFeatures />;
    case 'solution':
      return <SolutionApproach />;
    case 'roadmap':
      return <RoadmapView />;
    case 'resources':
      return <ResourcePlan />;
    case 'executive':
      return <ExecutiveSummary />;
    default:
      return <ComingSoon label={TAB_LABELS[activeTab] ?? activeTab} />;
  }
}
