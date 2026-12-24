import { useCallback, useEffect, useState } from 'react';
import { Plan } from '../../domain/entities/plan.entity';
import { usePlanStore } from '../store/plan.store';

/** Loads the plan of the detail sheet and joins or leaves it. */
export const usePlanDetailSheet = (
  planId: string | null,
  visible: boolean,
  onJoin: (leave: boolean) => Promise<boolean>,
) => {
  const [loaded, setLoaded] = useState<Plan | null>(null);
  const [failed, setFailed] = useState(false);
  const [joining, setJoining] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const fetchPlanById = usePlanStore(s => s.fetchPlanById);
  const currentPlan = usePlanStore(s => s.currentPlan);
  // Never the plan that was open before this one.
  const plan = loaded?.id === planId ? loaded : null;

  // A join from the feed row can finish after the sheet opened; take the
  // fresher copy so the button never shows a stale state.
  useEffect(() => {
    if (visible && currentPlan && currentPlan.id === planId) {
      setLoaded(currentPlan);
    }
  }, [currentPlan, visible, planId]);

  const load = useCallback(async () => {
    if (!planId) {return;}
    setFailed(false);
    const data = await fetchPlanById(planId);
    if (data) {setLoaded(data);} else {setFailed(true);}
  }, [planId, fetchPlanById]);

  useEffect(() => {
    if (!visible) {return;}
    setProblem(null);
    load();
  }, [visible, load]);

  const joinOrLeave = async () => {
    setProblem(null);
    setJoining(true);
    try {
      // Decide from the plan this sheet shows, not from the feed list.
      const leave = !!plan?.isParticipating || !!plan?.isRequested;
      if (!(await onJoin(leave))) {
        setProblem(leave ? 'No pudimos sacarte del plan. Intenta de nuevo.' : 'No pudimos unirte al plan. Intenta de nuevo.');
      }
    } finally {
      setJoining(false);
    }
  };

  return { plan, failed, joining, problem, load, joinOrLeave };
};
