'use client';

/**
 * Basira AI - useScoring Hooks
 * خطافات جلب بيانات التقييم
 *
 * useAreaScores(neighborhoodId) — جلب درجات الحي الحالية
 * useScoreHistory(neighborhoodId, dateRange) — جلب تاريخ الدرجات
 */

import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { AreaScore } from '@/types/database';
import type { DateRange } from '@/types/common';

// ============================================================================
// انواع — Types
// ============================================================================

interface FetchState<T> {
  data: T | null;
  isLoading: boolean;
  error: Error | null;
}

/** درجات الحي مع بيانات وصفية */
export interface AreaScoreResult {
  /** الدرجات الحالية */
  current: AreaScore | null;
  /** جميع الدرجات المتاحة */
  all: AreaScore[];
}

// ============================================================================
// useAreaScores — جلب درجات حي معين
// ============================================================================

/**
 * جلب درجات التقييم لحي محدد
 *
 * @param neighborhoodId معرف الحي
 * @returns { data, isLoading, error, refetch }
 */
export function useAreaScores(neighborhoodId: string | null | undefined) {
  const [state, setState] = useState<FetchState<AreaScoreResult>>({
    data: null,
    isLoading: !!neighborhoodId,
    error: null,
  });

  const fetchScores = useCallback(async () => {
    if (!neighborhoodId) {
      setState({ data: null, isLoading: false, error: null });
      return;
    }

    setState((prev) => ({ ...prev, isLoading: true, error: null }));

    try {
      const supabase = createClient();

      const { data: scores, error } = await supabase
        .from('area_scores')
        .select('*')
        .eq('neighborhood_id', neighborhoodId)
        .order('calculated_at', { ascending: false });

      if (error) {
        throw new Error(error.message);
      }

      const typedScores = (scores ?? []) as AreaScore[];

      setState({
        data: {
          current: typedScores.length > 0 ? typedScores[0] : null,
          all: typedScores,
        },
        isLoading: false,
        error: null,
      });
    } catch (err) {
      setState({
        data: null,
        isLoading: false,
        error: err instanceof Error ? err : new Error('خطأ في جلب درجات التقييم'),
      });
    }
  }, [neighborhoodId]);

  useEffect(() => {
    fetchScores();
  }, [fetchScores]);

  return {
    data: state.data,
    isLoading: state.isLoading,
    error: state.error,
    refetch: fetchScores,
  };
}

// ============================================================================
// useScoreHistory — جلب تاريخ الدرجات
// ============================================================================

/**
 * جلب تاريخ الدرجات لحي محدد ضمن نطاق زمني
 *
 * @param neighborhoodId معرف الحي
 * @param dateRange النطاق الزمني (اختياري — يجلب كل البيانات عند عدم التحديد)
 * @returns { data, isLoading, error, refetch }
 */
export function useScoreHistory(
  neighborhoodId: string | null | undefined,
  dateRange?: DateRange,
) {
  const [state, setState] = useState<FetchState<AreaScore[]>>({
    data: null,
    isLoading: !!neighborhoodId,
    error: null,
  });

  const fetchHistory = useCallback(async () => {
    if (!neighborhoodId) {
      setState({ data: null, isLoading: false, error: null });
      return;
    }

    setState((prev) => ({ ...prev, isLoading: true, error: null }));

    try {
      const supabase = createClient();

      let query = supabase
        .from('area_scores')
        .select('*')
        .eq('neighborhood_id', neighborhoodId)
        .order('calculated_at', { ascending: true });

      // تطبيق النطاق الزمني
      if (dateRange?.from) {
        query = query.gte('calculated_at', dateRange.from);
      }

      if (dateRange?.to) {
        query = query.lte('calculated_at', dateRange.to);
      }

      const { data, error } = await query;

      if (error) {
        throw new Error(error.message);
      }

      setState({
        data: (data ?? []) as AreaScore[],
        isLoading: false,
        error: null,
      });
    } catch (err) {
      setState({
        data: null,
        isLoading: false,
        error: err instanceof Error ? err : new Error('خطأ في جلب تاريخ الدرجات'),
      });
    }
  }, [neighborhoodId, dateRange?.from, dateRange?.to]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  return {
    data: state.data,
    isLoading: state.isLoading,
    error: state.error,
    refetch: fetchHistory,
  };
}
