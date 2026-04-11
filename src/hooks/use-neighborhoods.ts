'use client';

/**
 * Basira AI - useNeighborhoods / useNeighborhood Hooks
 * خطافات جلب بيانات الاحياء
 *
 * useNeighborhoods(filters?) — جلب قائمة الاحياء مع حالة التحميل والخطأ
 * useNeighborhood(id) — جلب حي واحد مع الدرجات
 */

import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/providers/auth-provider';
import type { Neighborhood, AreaScore } from '@/types/database';
import type { FilterParams } from '@/types/common';

// ============================================================================
// انواع مشتركة — Shared Types
// ============================================================================

/** حالة الجلب القياسية */
interface FetchState<T> {
  data: T | null;
  isLoading: boolean;
  error: Error | null;
}

/** حي مع درجاته */
export interface NeighborhoodWithScores extends Neighborhood {
  area_scores?: AreaScore[];
  latest_score?: AreaScore | null;
}

/** فلاتر الاحياء */
export interface NeighborhoodFilters extends FilterParams {
  city_id?: string;
  district_id?: string;
  search?: string;
}

// ============================================================================
// useNeighborhoods — جلب قائمة الاحياء
// ============================================================================

/**
 * جلب قائمة الاحياء مع امكانية الفلترة
 *
 * @param filters فلاتر اختيارية (مدينة، منطقة، بحث)
 * @returns { data, isLoading, error, refetch }
 */
export function useNeighborhoods(filters?: NeighborhoodFilters) {
  const [state, setState] = useState<FetchState<Neighborhood[]>>({
    data: null,
    isLoading: true,
    error: null,
  });

  const fetchNeighborhoods = useCallback(async () => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));

    try {
      const supabase = createClient();
      // Reference data — not org-scoped.
      let query = supabase
        .from('neighborhoods')
        .select('*')
        .order('name_ar', { ascending: true });

      // تطبيق الفلاتر
      if (filters?.city_id) {
        query = query.eq('city_id', filters.city_id);
      }

      if (filters?.district_id) {
        query = query.eq('district_id', filters.district_id);
      }

      if (filters?.search) {
        query = query.or(
          `name_ar.ilike.%${filters.search}%,name.ilike.%${filters.search}%`,
        );
      }

      const { data, error } = await query;

      if (error) {
        throw new Error(error.message);
      }

      setState({ data: data as Neighborhood[], isLoading: false, error: null });
    } catch (err) {
      setState({
        data: null,
        isLoading: false,
        error: err instanceof Error ? err : new Error('خطأ في جلب بيانات الاحياء'),
      });
    }
  }, [filters?.city_id, filters?.district_id, filters?.search]);

  useEffect(() => {
    fetchNeighborhoods();
  }, [fetchNeighborhoods]);

  return {
    data: state.data,
    isLoading: state.isLoading,
    error: state.error,
    refetch: fetchNeighborhoods,
  };
}

// ============================================================================
// useNeighborhood — جلب حي واحد مع الدرجات
// ============================================================================

/**
 * جلب حي واحد مع درجاته الاخيرة
 *
 * @param id معرف الحي
 * @returns { data, isLoading, error, refetch }
 */
export function useNeighborhood(id: string | null | undefined) {
  const { organization, isLoading: isAuthLoading } = useAuth();
  const orgId = organization?.id ?? null;

  const [state, setState] = useState<FetchState<NeighborhoodWithScores>>({
    data: null,
    isLoading: !!id,
    error: null,
  });

  const fetchNeighborhood = useCallback(async () => {
    if (!id) {
      setState({ data: null, isLoading: false, error: null });
      return;
    }

    // Gate on auth/org readiness — area_scores is org-scoped, so we must
    // not query until the current organization_id is known.
    if (isAuthLoading) {
      setState((prev) => ({ ...prev, isLoading: true, error: null }));
      return;
    }
    if (!orgId) {
      setState({ data: null, isLoading: false, error: null });
      return;
    }

    setState((prev) => ({ ...prev, isLoading: true, error: null }));

    try {
      const supabase = createClient();

      // Reference data — not org-scoped.
      const { data: neighborhood, error: neighborhoodError } = await supabase
        .from('neighborhoods')
        .select('*')
        .eq('id', id)
        .single();

      if (neighborhoodError) {
        throw new Error(neighborhoodError.message);
      }

      // area_scores is org-scoped — filter by organization_id explicitly.
      const { data: scoresData, error: scoresError } = await supabase
        .from('area_scores')
        .select('*')
        .eq('neighborhood_id', id)
        .eq('organization_id', orgId)
        .order('calculated_at', { ascending: false });

      if (scoresError) {
        throw new Error(scoresError.message);
      }

      const sortedScores: AreaScore[] = (scoresData as AreaScore[] | null) ?? [];

      const result: NeighborhoodWithScores = {
        ...(neighborhood as Neighborhood),
        area_scores: sortedScores,
        latest_score: sortedScores.length > 0 ? sortedScores[0] : null,
      };

      setState({ data: result, isLoading: false, error: null });
    } catch (err) {
      setState({
        data: null,
        isLoading: false,
        error: err instanceof Error ? err : new Error('خطأ في جلب بيانات الحي'),
      });
    }
  }, [id, orgId, isAuthLoading]);

  useEffect(() => {
    fetchNeighborhood();
  }, [fetchNeighborhood]);

  return {
    data: state.data,
    isLoading: state.isLoading,
    error: state.error,
    refetch: fetchNeighborhood,
  };
}
