'use client';

/**
 * Basira AI - useMobile Hook
 * كشف نوع الشاشة (موبايل، تابلت، سطح مكتب)
 *
 * يستخدم window.matchMedia مع معالجة SSR
 * نقاط القطع:
 *   - موبايل: <= 768px
 *   - تابلت: 769px - 1024px
 *   - سطح المكتب: > 1024px
 */

import { useState, useEffect } from 'react';

// ============================================================================
// الثوابت — Constants
// ============================================================================

/** نقاط قطع الشاشة */
const BREAKPOINTS = {
  mobile: '(max-width: 768px)',
  tablet: '(min-width: 769px) and (max-width: 1024px)',
  desktop: '(min-width: 1025px)',
} as const;

// ============================================================================
// انواع — Types
// ============================================================================

/** نتيجة كشف نوع الشاشة */
export interface MobileDetection {
  /** شاشة موبايل (768px وأقل) */
  isMobile: boolean;
  /** شاشة تابلت (769px - 1024px) */
  isTablet: boolean;
  /** شاشة سطح مكتب (اكبر من 1024px) */
  isDesktop: boolean;
}

// ============================================================================
// useMobile — الخطاف الرئيسي
// ============================================================================

/**
 * كشف نوع شاشة المستخدم
 *
 * يعيد false لجميع القيم اثناء SSR (الافتراض: سطح مكتب)
 * يتحدث تلقائياً عند تغيير حجم النافذة
 *
 * @returns { isMobile, isTablet, isDesktop }
 *
 * @example
 * ```tsx
 * const { isMobile, isTablet, isDesktop } = useMobile();
 *
 * return (
 *   <div>
 *     {isMobile && <MobileNav />}
 *     {isDesktop && <DesktopSidebar />}
 *   </div>
 * );
 * ```
 */
export function useMobile(): MobileDetection {
  const [detection, setDetection] = useState<MobileDetection>({
    isMobile: false,
    isTablet: false,
    isDesktop: false,
  });

  useEffect(() => {
    // التحقق من دعم المتصفح
    if (typeof window === 'undefined' || !window.matchMedia) {
      return;
    }

    const mobileQuery = window.matchMedia(BREAKPOINTS.mobile);
    const tabletQuery = window.matchMedia(BREAKPOINTS.tablet);
    const desktopQuery = window.matchMedia(BREAKPOINTS.desktop);

    /** تحديث الحالة */
    const updateDetection = () => {
      setDetection({
        isMobile: mobileQuery.matches,
        isTablet: tabletQuery.matches,
        isDesktop: desktopQuery.matches,
      });
    };

    // القراءة الاولية
    updateDetection();

    // الاستماع للتغييرات
    mobileQuery.addEventListener('change', updateDetection);
    tabletQuery.addEventListener('change', updateDetection);
    desktopQuery.addEventListener('change', updateDetection);

    return () => {
      mobileQuery.removeEventListener('change', updateDetection);
      tabletQuery.removeEventListener('change', updateDetection);
      desktopQuery.removeEventListener('change', updateDetection);
    };
  }, []);

  return detection;
}
