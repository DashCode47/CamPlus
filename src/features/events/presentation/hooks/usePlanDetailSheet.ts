import { useEffect, useRef, useState } from 'react';
import { Animated, Dimensions } from 'react-native';
import { Plan, PlanParticipantStatus } from '../../domain/entities/plan.entity';
import { usePlanStore } from '../store/plan.store';
import { parsePlanDate } from '../utils/plan-format';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export const usePlanDetailSheet = (
  planId: string | null,
  visible: boolean,
  onClose: () => void,
  onJoin: (leave: boolean) => Promise<void> | void,
) => {
  const [plan, setPlan] = useState<Plan | null>(null);
  const [loading, setLoading] = useState(false);
  const [joiningLoading, setJoiningLoading] = useState(false);
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const fetchPlanById = usePlanStore(s => s.fetchPlanById);
  const currentPlan = usePlanStore(s => s.currentPlan);

  // A join from the feed row can finish after the sheet opened; take the
  // fresher copy so the button never shows a stale state.
  useEffect(() => {
    if (visible && currentPlan && currentPlan.id === planId) {
      setPlan(currentPlan);
    }
  }, [currentPlan, visible, planId]);

  useEffect(() => {
    if (visible && planId) {
      slideAnim.setValue(SCREEN_HEIGHT);
      fetchPlanDetails();
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        damping: 20,
        stiffness: 90,
      }).start();
    } else if (!visible) {
      Animated.timing(slideAnim, {
        toValue: SCREEN_HEIGHT,
        duration: 250,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, planId]);

  const fetchPlanDetails = async () => {
    if (!planId) return;
    try {
      setLoading(true);
      const data = await fetchPlanById(planId);
      if (data) {
        setPlan(data);
      }
    } catch (error) {
      console.error('Error fetching plan details:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    Animated.timing(slideAnim, {
      toValue: SCREEN_HEIGHT,
      duration: 250,
      useNativeDriver: true,
    }).start(() => {
      onClose();
    });
  };

  const handleJoinPress = async () => {
    try {
      setJoiningLoading(true);
      // onJoin now calls store.joinPlan / store.leavePlan which refreshes the list
      // Decide from the plan this sheet shows, not from the feed list.
      await onJoin(!!plan?.isParticipating);
      // Refetch this plan's detail so the sheet UI updates too
      await fetchPlanDetails();
    } catch (error) {
      console.error('Error in handleJoinPress:', error);
    } finally {
      setJoiningLoading(false);
    }
  };

  const getCategoryEmoji = (category?: string): string => {
    const emojis: Record<string, string> = {
      CAFE: '☕',
      FIESTA: '🎉',
      ESTUDIO: '📚',
      DEPORTE: '⚽',
      CINE: '🎬',
      MUSICA: '🎵',
      VIDEOJUEGOS: '🎮',
      VIAJE: '✈️',
      COMIDA: '🍕',
      OTRO: '⭐',
    };
    return category ? (emojis[category] || '📅') : '📅';
  };

  const formatTime = (time: string) => time.slice(0, 5);

  const formatDate = (dateStr: string) => {
    const date = parsePlanDate(dateStr);
    return date.toLocaleDateString('es-ES', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });
  };

  const activeParticipants = plan?.participants?.filter(
    p => p.leftAt === null && p.status === PlanParticipantStatus.APPROVED,
  ) ?? [];
  const displayParticipants = activeParticipants.slice(0, 3);
  const additionalCount = Math.max(activeParticipants.length - 3, 0);

  return {
    plan,
    loading,
    joiningLoading,
    slideAnim,
    handleClose,
    handleJoinPress,
    getCategoryEmoji,
    formatTime,
    formatDate,
    displayParticipants,
    additionalCount,
  };
};
