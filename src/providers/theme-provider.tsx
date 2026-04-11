'use client'

import { ThemeProvider as NextThemesProvider, type ThemeProviderProps } from 'next-themes'

/**
 * ThemeProvider — wraps next-themes for dark/light mode support.
 *
 * Defaults:
 *   - attribute="class"   -> toggles `.dark` on <html>
 *   - defaultTheme="dark" -> Basira AI ships dark-first
 *   - enableSystem=true   -> respects OS preference when no explicit choice
 *   - storageKey           -> persists user choice in localStorage
 *   - disableTransitionOnChange=true -> avoids FOUC flash during toggle
 */
export function ThemeProvider({ children, ...props }: ThemeProviderProps) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem
      storageKey="basira-theme"
      disableTransitionOnChange
      {...props}
    >
      {children}
    </NextThemesProvider>
  )
}
