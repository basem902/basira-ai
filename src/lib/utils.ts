import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format as dateFnsFormat, formatDistanceToNow } from 'date-fns'
import { arSA } from 'date-fns/locale/ar-SA'

// ── Tailwind class merging ───────────────────────────────────────────────────

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// ── Currency & number formatting ─────────────────────────────────────────────

const currencyFormatter = new Map<string, Intl.NumberFormat>()

/**
 * Format an amount as Arabic-locale currency.
 *
 * @example formatCurrency(1500000)       // "١٬٥٠٠٬٠٠٠٫٠٠ ر.س."
 * @example formatCurrency(250000, 'USD') // "٢٥٠٬٠٠٠٫٠٠ US$"
 */
export function formatCurrency(
  amount: number,
  currency: string = 'SAR'
): string {
  const key = currency
  if (!currencyFormatter.has(key)) {
    currencyFormatter.set(
      key,
      new Intl.NumberFormat('ar-SA', {
        style: 'currency',
        currency,
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      })
    )
  }
  return currencyFormatter.get(key)!.format(amount)
}

const numberFormatter = new Intl.NumberFormat('ar-SA')

/**
 * Format a number with Arabic-Saudi locale grouping.
 *
 * @example formatNumber(1500000) // "١٬٥٠٠٬٠٠٠"
 */
export function formatNumber(num: number): string {
  return numberFormatter.format(num)
}

// ── Date formatting ──────────────────────────────────────────────────────────

/**
 * Format a date using date-fns with the Arabic-Saudi locale.
 *
 * @param date    - The date to format (Date, number timestamp, or ISO string).
 * @param pattern - A date-fns format pattern (default: 'dd MMMM yyyy').
 *
 * @example formatDate(new Date())               // "٠٩ أبريل ٢٠٢٦"
 * @example formatDate(new Date(), 'yyyy/MM/dd') // "٢٠٢٦/٠٤/٠٩"
 */
export function formatDate(
  date: Date | number | string,
  pattern: string = 'dd MMMM yyyy'
): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return dateFnsFormat(d, pattern, { locale: arSA })
}

/**
 * Format a date as relative time in Arabic.
 *
 * @example formatRelativeDate(someDate) // "منذ ٣ ساعات"
 */
export function formatRelativeDate(date: Date | number | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return formatDistanceToNow(d, { addSuffix: true, locale: arSA })
}

// ── Area formatting ──────────────────────────────────────────────────────────

/**
 * Format an area value in square meters with Arabic locale.
 *
 * @example formatArea(1500) // "١٬٥٠٠ م²"
 */
export function formatArea(sqm: number): string {
  return `${numberFormatter.format(sqm)} م²`
}

// ── Text utilities ───────────────────────────────────────────────────────────

/**
 * Truncate text to a maximum length, appending an ellipsis when clipped.
 *
 * @example truncateText('Hello World', 5) // "Hello..."
 */
export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text
  return `${text.slice(0, maxLength).trimEnd()}...`
}

/**
 * Generate an Arabic-safe URL slug from arbitrary text.
 *
 * Converts spaces and special characters to hyphens, strips diacritics and
 * non-alphanumeric characters (keeping Arabic, Latin letters, and digits),
 * lowercases Latin letters, and collapses repeated hyphens.
 *
 * @example generateSlug('حي الشاطئ - جدة') // "حي-الشاطئ-جدة"
 * @example generateSlug('Hello World!')     // "hello-world"
 */
export function generateSlug(text: string): string {
  return text
    .normalize('NFKD')
    // Remove Arabic diacritics (tashkeel) but keep Arabic letters
    .replace(/[\u064B-\u065F\u0670]/g, '')
    // Replace non-alphanumeric (preserving Arabic [\u0600-\u06FF]) with hyphens
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
}

// ── Numeric utilities ────────────────────────────────────────────────────────

/**
 * Clamp a number between a minimum and maximum value.
 *
 * @example clamp(150, 0, 100) // 100
 * @example clamp(-5, 0, 100)  // 0
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}
