'use client';

/**
 * Basira AI - useWatchlist Hooks
 * خطافات قوائم المتابعة
 *
 * useWatchlists() — جلب كل قوائم المتابعة
 * useWatchlist(id) — جلب قائمة واحدة مع عناصرها
 * useAddToWatchlist() — اضافة حي لقائمة متابعة
 * useRemoveFromWatchlist() — ازالة حي من قائمة متابعة
 */

import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Watchlist, WatchlistItem } from '@/types/database';

// ============================================================================
// انواع — Types
// ============================================================================

interface FetchState<T> {
  data: T | null;
  isLoading: boolean;
  error: Error | null;
}

/** حالة عملية التعديل */
interface MutationState {
  isLoading: boolean;
  error: Error | null;
}

/** قائمة متابعة مع عناصرها */
export interface WatchlistWithItems extends Watchlist {
  items: WatchlistItem[];
  item_count: number;
}

// ============================================================================
// useWatchlists — جلب كل القوائم
// ============================================================================

/**
 * جلب كل قوائم المتابعة للمنظمة
 *
 * @returns { data, isLoading, error, refetch }
 */
export function useWatchlists() {
  const [state, setState] = useState<FetchState<Watchlist[]>>({
    data: null,
    isLoading: true,
    error: null,
  });

  const fetchWatchlists = useCallback(async () => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));

    try {
      const supabase = createClient();

      const { data, error } = await supabase
        .from('watchlists')
        .select('*')
        .order('updated_at', { ascending: false });

      if (error) {
        throw new Error(error.message);
      }

      setState({
        data: (data ?? []) as Watchlist[],
        isLoading: false,
        error: null,
      });
    } catch (err) {
      setState({
        data: null,
        isLoading: false,
        error: err instanceof Error ? err : new Error('خطأ في جلب قوائم المتابعة'),
      });
    }
  }, []);

  useEffect(() => {
    fetchWatchlists();
  }, [fetchWatchlists]);

  return {
    data: state.data,
    isLoading: state.isLoading,
    error: state.error,
    refetch: fetchWatchlists,
  };
}

// ============================================================================
// useWatchlist — جلب قائمة واحدة مع عناصرها
// ============================================================================

/**
 * جلب قائمة متابعة واحدة مع عناصرها
 *
 * @param id معرف القائمة
 * @returns { data, isLoading, error, refetch }
 */
export function useWatchlist(id: string | null | undefined) {
  const [state, setState] = useState<FetchState<WatchlistWithItems>>({
    data: null,
    isLoading: !!id,
    error: null,
  });

  const fetchWatchlist = useCallback(async () => {
    if (!id) {
      setState({ data: null, isLoading: false, error: null });
      return;
    }

    setState((prev) => ({ ...prev, isLoading: true, error: null }));

    try {
      const supabase = createClient();

      // جلب القائمة + العناصر في استعلام واحد (nested select) لتجنب N+1
      const { data: watchlist, error: watchlistError } = await supabase
        .from('watchlists')
        .select('*, watchlist_items(*)')
        .eq('id', id)
        .single();

      if (watchlistError) {
        throw new Error(watchlistError.message);
      }

      const wlRow = watchlist as Watchlist & { watchlist_items?: WatchlistItem[] };
      const rawItems: WatchlistItem[] = Array.isArray(wlRow.watchlist_items)
        ? [...wlRow.watchlist_items]
        : [];

      // ترتيب تنازلي حسب added_at للتطابق مع السلوك السابق
      const typedItems = rawItems.sort((a, b) => {
        const ta = new Date((a as { added_at?: string }).added_at ?? 0).getTime();
        const tb = new Date((b as { added_at?: string }).added_at ?? 0).getTime();
        return tb - ta;
      });

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { watchlist_items: _omitItems, ...watchlistOnly } = wlRow;

      const result: WatchlistWithItems = {
        ...(watchlistOnly as Watchlist),
        items: typedItems,
        item_count: typedItems.length,
      };

      setState({ data: result, isLoading: false, error: null });
    } catch (err) {
      setState({
        data: null,
        isLoading: false,
        error: err instanceof Error ? err : new Error('خطأ في جلب قائمة المتابعة'),
      });
    }
  }, [id]);

  useEffect(() => {
    fetchWatchlist();
  }, [fetchWatchlist]);

  return {
    data: state.data,
    isLoading: state.isLoading,
    error: state.error,
    refetch: fetchWatchlist,
  };
}

// ============================================================================
// useAddToWatchlist — اضافة عنصر
// ============================================================================

/**
 * اضافة حي لقائمة متابعة
 *
 * @returns { addToWatchlist, isLoading, error }
 */
export function useAddToWatchlist() {
  const [state, setState] = useState<MutationState>({
    isLoading: false,
    error: null,
  });

  const addToWatchlist = useCallback(
    async (params: {
      watchlist_id: string;
      neighborhood_id: string;
      property_type_id?: string;
      note?: string;
    }): Promise<WatchlistItem | null> => {
      setState({ isLoading: true, error: null });

      try {
        const supabase = createClient();

        const { data, error } = await supabase
          .from('watchlist_items')
          .insert({
            watchlist_id: params.watchlist_id,
            neighborhood_id: params.neighborhood_id,
            property_type_id: params.property_type_id ?? null,
            note: params.note ?? null,
          })
          .select()
          .single();

        if (error) {
          throw new Error(error.message);
        }

        // تحديث تاريخ القائمة
        await supabase
          .from('watchlists')
          .update({ updated_at: new Date().toISOString() })
          .eq('id', params.watchlist_id);

        setState({ isLoading: false, error: null });
        return data as WatchlistItem;
      } catch (err) {
        const error = err instanceof Error ? err : new Error('خطأ في اضافة العنصر');
        setState({ isLoading: false, error });
        return null;
      }
    },
    [],
  );

  return {
    addToWatchlist,
    isLoading: state.isLoading,
    error: state.error,
  };
}

// ============================================================================
// useRemoveFromWatchlist — ازالة عنصر
// ============================================================================

/**
 * ازالة حي من قائمة متابعة
 *
 * @returns { removeFromWatchlist, isLoading, error }
 */
export function useRemoveFromWatchlist() {
  const [state, setState] = useState<MutationState>({
    isLoading: false,
    error: null,
  });

  const removeFromWatchlist = useCallback(
    async (itemId: string): Promise<boolean> => {
      setState({ isLoading: true, error: null });

      try {
        const supabase = createClient();

        const { error } = await supabase
          .from('watchlist_items')
          .delete()
          .eq('id', itemId);

        if (error) {
          throw new Error(error.message);
        }

        setState({ isLoading: false, error: null });
        return true;
      } catch (err) {
        const error = err instanceof Error ? err : new Error('خطأ في ازالة العنصر');
        setState({ isLoading: false, error });
        return false;
      }
    },
    [],
  );

  return {
    removeFromWatchlist,
    isLoading: state.isLoading,
    error: state.error,
  };
}
