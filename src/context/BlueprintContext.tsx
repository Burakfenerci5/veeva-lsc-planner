'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type {
  MigrationPlan,
  MigrationStrategy,
  ModuleComplexity,
  VeevaModule,
  VeevaModuleId,
} from '@/types';
import { DEFAULT_MODULES, generateBlueprint } from '@/data/blueprintData';

/* -------------------------------------------------------------------------- */
/*  Context shape                                                             */
/* -------------------------------------------------------------------------- */

interface BlueprintContextValue {
  /* User-controllable inputs */
  startDate: Date;
  strategy: MigrationStrategy;
  affiliateCount: number;
  modules: VeevaModule[];

  /* Setters */
  setStartDate: (d: Date) => void;
  setStrategy: (s: MigrationStrategy) => void;
  setAffiliateCount: (n: number) => void;

  /** Toggle a module's selection state (required modules cannot be toggled off). */
  toggleModule: (id: VeevaModuleId) => void;
  /** Set the complexity rating for a specific module. */
  setModuleComplexity: (id: VeevaModuleId, level: ModuleComplexity) => void;

  /* Derived plan */
  plan: MigrationPlan;

  /* Navigation */
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

const BlueprintContext = createContext<BlueprintContextValue | null>(null);

/* -------------------------------------------------------------------------- */
/*  Provider                                                                  */
/* -------------------------------------------------------------------------- */

export function BlueprintProvider({ children }: { children: ReactNode }) {
  /* --- User inputs --- */
  const [startDate, setStartDate] = useState<Date>(() => new Date());
  const [strategy, setStrategy] = useState<MigrationStrategy>('Speed');
  const [affiliateCount, setAffiliateCount] = useState<number>(1);
  const [modules, setModules] = useState<VeevaModule[]>(() =>
    DEFAULT_MODULES.map((m) => ({ ...m })),
  );
  const [activeTab, setActiveTab] = useState<string>('summary');

  /* --- Derived plan (seeded with initial generation) --- */
  const [plan, setPlan] = useState<MigrationPlan>(() =>
    generateBlueprint(new Date(), 'Speed', 1, DEFAULT_MODULES),
  );

  /* --- Regenerate whenever ANY input changes --- */
  useEffect(() => {
    const nextPlan = generateBlueprint(startDate, strategy, affiliateCount, modules);
    setPlan(nextPlan);
  }, [startDate, strategy, affiliateCount, modules]);

  /* --- Module mutators --- */
  const toggleModule = useCallback((id: VeevaModuleId) => {
    setModules((prev) =>
      prev.map((m) => {
        if (m.id !== id || m.isRequired) return m;
        return { ...m, isSelected: !m.isSelected };
      }),
    );
  }, []);

  const setModuleComplexity = useCallback(
    (id: VeevaModuleId, level: ModuleComplexity) => {
      setModules((prev) =>
        prev.map((m) => (m.id === id ? { ...m, complexity: level } : m)),
      );
    },
    [],
  );

  /* --- Stable setters --- */
  const stableSetStartDate = useCallback((d: Date) => setStartDate(d), []);
  const stableSetStrategy = useCallback(
    (s: MigrationStrategy) => setStrategy(s),
    [],
  );
  const stableSetAffiliateCount = useCallback(
    (n: number) => setAffiliateCount(n),
    [],
  );
  const stableSetActiveTab = useCallback((tab: string) => setActiveTab(tab), []);

  const value = useMemo<BlueprintContextValue>(
    () => ({
      startDate,
      strategy,
      affiliateCount,
      modules,
      setStartDate: stableSetStartDate,
      setStrategy: stableSetStrategy,
      setAffiliateCount: stableSetAffiliateCount,
      toggleModule,
      setModuleComplexity,
      plan,
      activeTab,
      setActiveTab: stableSetActiveTab,
    }),
    [
      startDate,
      strategy,
      affiliateCount,
      modules,
      stableSetStartDate,
      stableSetStrategy,
      stableSetAffiliateCount,
      toggleModule,
      setModuleComplexity,
      plan,
      activeTab,
      stableSetActiveTab,
    ],
  );

  return (
    <BlueprintContext.Provider value={value}>
      {children}
    </BlueprintContext.Provider>
  );
}

/* -------------------------------------------------------------------------- */
/*  Hook                                                                      */
/* -------------------------------------------------------------------------- */

export function useBlueprint(): BlueprintContextValue {
  const ctx = useContext(BlueprintContext);
  if (!ctx) {
    throw new Error('useBlueprint must be used within a <BlueprintProvider>');
  }
  return ctx;
}
