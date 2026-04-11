'use client';

/**
 * Basira AI - useAppTheme Hook
 * غلاف مريح حول useTheme من next-themes
 *
 * يضيف: isDark، isLight، toggleTheme
 */

import { useTheme } from 'next-themes';
import { useCallback, useMemo } from 'react';

/**
 * خطاف الثيم مع مساعدات اضافية
 *
 * @returns كائن يحتوي على حالة الثيم ودوال التحكم
 */
export function useAppTheme() {
  const { theme, setTheme, resolvedTheme, systemTheme, themes } = useTheme();

  /** هل الوضع الداكن مفعل (يأخذ في الاعتبار اعدادات النظام) */
  const isDark = useMemo(() => resolvedTheme === 'dark', [resolvedTheme]);

  /** هل الوضع الفاتح مفعل */
  const isLight = useMemo(() => resolvedTheme === 'light', [resolvedTheme]);

  /** هل الثيم يتبع النظام */
  const isSystem = useMemo(() => theme === 'system', [theme]);

  /**
   * تبديل الثيم بين الفاتح والداكن
   *
   * اذا كان الوضع الحالي داكن → ينتقل الى الفاتح
   * اذا كان الوضع الحالي فاتح → ينتقل الى الداكن
   */
  const toggleTheme = useCallback(() => {
    setTheme(isDark ? 'light' : 'dark');
  }, [isDark, setTheme]);

  /**
   * تفعيل الوضع الداكن
   */
  const setDark = useCallback(() => {
    setTheme('dark');
  }, [setTheme]);

  /**
   * تفعيل الوضع الفاتح
   */
  const setLight = useCallback(() => {
    setTheme('light');
  }, [setTheme]);

  /**
   * اتباع اعدادات النظام
   */
  const setSystem = useCallback(() => {
    setTheme('system');
  }, [setTheme]);

  return {
    /** الثيم الحالي (قد يكون 'system') */
    theme,
    /** الثيم الفعلي المحسوب ('light' او 'dark') */
    resolvedTheme,
    /** ثيم النظام */
    systemTheme,
    /** قائمة الثيمات المتاحة */
    themes,
    /** هل الوضع الداكن مفعل */
    isDark,
    /** هل الوضع الفاتح مفعل */
    isLight,
    /** هل يتبع النظام */
    isSystem,
    /** تعيين الثيم */
    setTheme,
    /** تبديل بين الداكن والفاتح */
    toggleTheme,
    /** تفعيل الوضع الداكن */
    setDark,
    /** تفعيل الوضع الفاتح */
    setLight,
    /** اتباع النظام */
    setSystem,
  };
}
