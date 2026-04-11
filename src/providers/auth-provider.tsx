'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { createBrowserClient } from '@supabase/ssr'
import type { Session, User, SupabaseClient } from '@supabase/supabase-js'
import type { Profile, Organization, UserRole } from '@/types/database'

// Re-export for backwards compatibility with existing consumers.
export type { Profile, Organization, UserRole }

/** Narrow projection of the `profiles` row loaded by the auth provider. */
type ProfileSummary = Pick<
  Profile,
  'id' | 'full_name' | 'avatar_url' | 'role'
>

/** Summary of the user's org membership as derived by the provider. */
export interface OrgSummary {
  org_id: string | null
  onboarding_completed: boolean
}

// ---------------------------------------------------------------------------
// Context shape
// ---------------------------------------------------------------------------

interface AuthContextValue {
  /** Supabase user object (null when signed out or still loading). */
  user: User | null
  /** Supabase session (null when signed out or still loading). */
  session: Session | null
  /** User profile row from `profiles` table (narrow projection). */
  profile: ProfileSummary | null
  /** Organisation the user belongs to (first membership). */
  organization: Organization | null
  /** True while the initial session check or profile fetch is in progress. */
  isLoading: boolean
  /** Convenience: user !== null && !isLoading. */
  isAuthenticated: boolean
  /** True when the user has at least one org membership (onboarding complete). */
  isOnboarded: boolean

  // --- Auth actions ---------------------------------------------------
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: Error | null }>
  signOut: () => Promise<{ error: Error | null }>
  resetPassword: (email: string) => Promise<{ error: Error | null }>
  updatePassword: (newPassword: string) => Promise<{ error: Error | null }>
}

const AuthContext = createContext<AuthContextValue | null>(null)

// ---------------------------------------------------------------------------
// Browser Supabase singleton
// ---------------------------------------------------------------------------

let browserClient: SupabaseClient | null = null

function getSupabaseBrowser(): SupabaseClient {
  if (browserClient) return browserClient

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!url || !key) {
    throw new Error(
      'Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY env variables.',
    )
  }

  browserClient = createBrowserClient(url, key)
  return browserClient
}

// ---------------------------------------------------------------------------
// Provider
// ---------------------------------------------------------------------------

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<ProfileSummary | null>(null)
  const [organization, setOrganization] = useState<Organization | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // Ref to avoid stale closures in the auth listener callback.
  const mountedRef = useRef(true)

  const supabase = useMemo(() => getSupabaseBrowser(), [])

  // -----------------------------------------------------------------------
  // Fetch profile + org membership for a given user id
  // -----------------------------------------------------------------------
  const fetchUserData = useCallback(
    async (userId: string) => {
      try {
        // Fetch profile (narrow projection — only the columns the UI reads)
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('id, full_name, avatar_url, role')
          .eq('id', userId)
          .maybeSingle()

        if (!profileError && profileData && mountedRef.current) {
          setProfile(profileData as ProfileSummary)
        } else if (mountedRef.current) {
          setProfile(null)
        }

        // Fetch first org membership -> organisation
        const { data: memberData, error: memberError } = await supabase
          .from('organization_members')
          .select('organization:organizations(*)')
          .eq('user_id', userId)
          .limit(1)
          .maybeSingle()

        const rawOrg = memberData?.organization as
          | Organization
          | Organization[]
          | null
          | undefined
        const orgRow: Organization | null = Array.isArray(rawOrg)
          ? rawOrg[0] ?? null
          : rawOrg ?? null

        if (!memberError && orgRow && mountedRef.current) {
          setOrganization(orgRow)
        } else if (mountedRef.current) {
          setOrganization(null)
        }
      } catch {
        // Network or unexpected error — keep previous state and let the UI
        // handle it via isLoading / isAuthenticated flags.
        if (mountedRef.current) {
          setProfile(null)
          setOrganization(null)
        }
      }
    },
    [supabase],
  )

  // -----------------------------------------------------------------------
  // Clear all auth-related state
  // -----------------------------------------------------------------------
  const clearState = useCallback(() => {
    setUser(null)
    setSession(null)
    setProfile(null)
    setOrganization(null)
  }, [])

  // -----------------------------------------------------------------------
  // Bootstrap: get existing session + subscribe to auth changes
  // -----------------------------------------------------------------------
  useEffect(() => {
    mountedRef.current = true

    // 1. Read the current session
    const initSession = async () => {
      try {
        const {
          data: { session: currentSession },
        } = await supabase.auth.getSession()

        if (!mountedRef.current) return

        if (currentSession?.user) {
          setSession(currentSession)
          setUser(currentSession.user)
          await fetchUserData(currentSession.user.id)
        } else {
          clearState()
        }
      } catch {
        if (mountedRef.current) clearState()
      } finally {
        if (mountedRef.current) setIsLoading(false)
      }
    }

    initSession()

    // 2. Subscribe to future auth events
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, newSession) => {
      if (!mountedRef.current) return

      if (newSession?.user) {
        setSession(newSession)
        setUser(newSession.user)
        await fetchUserData(newSession.user.id)
      } else {
        clearState()
      }

      setIsLoading(false)
    })

    return () => {
      mountedRef.current = false
      subscription.unsubscribe()
    }
  }, [supabase, fetchUserData, clearState])

  // -----------------------------------------------------------------------
  // Auth actions
  // -----------------------------------------------------------------------

  const signIn = useCallback(
    async (email: string, password: string): Promise<{ error: Error | null }> => {
      setIsLoading(true)
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) {
        setIsLoading(false)
        return { error }
      }
      // onAuthStateChange will handle state updates + setIsLoading(false)
      return { error: null }
    },
    [supabase],
  )

  const signUp = useCallback(
    async (
      email: string,
      password: string,
      fullName: string,
    ): Promise<{ error: Error | null }> => {
      setIsLoading(true)
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
        },
      })
      if (error) {
        setIsLoading(false)
        return { error }
      }
      // onAuthStateChange will handle state updates
      return { error: null }
    },
    [supabase],
  )

  const signOut = useCallback(async (): Promise<{ error: Error | null }> => {
    setIsLoading(true)
    const { error } = await supabase.auth.signOut()
    if (error) {
      setIsLoading(false)
      return { error }
    }
    // onAuthStateChange fires SIGNED_OUT -> clearState
    return { error: null }
  }, [supabase])

  const resetPassword = useCallback(
    async (email: string): Promise<{ error: Error | null }> => {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      })
      return { error: error ?? null }
    },
    [supabase],
  )

  const updatePassword = useCallback(
    async (newPassword: string): Promise<{ error: Error | null }> => {
      const { error } = await supabase.auth.updateUser({ password: newPassword })
      return { error: error ?? null }
    },
    [supabase],
  )

  // -----------------------------------------------------------------------
  // Derived flags
  // -----------------------------------------------------------------------
  const isAuthenticated = !isLoading && user !== null
  const isOnboarded = isAuthenticated && organization !== null

  // -----------------------------------------------------------------------
  // Memoised context value
  // -----------------------------------------------------------------------
  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      session,
      profile,
      organization,
      isLoading,
      isAuthenticated,
      isOnboarded,
      signIn,
      signUp,
      signOut,
      resetPassword,
      updatePassword,
    }),
    [
      user,
      session,
      profile,
      organization,
      isLoading,
      isAuthenticated,
      isOnboarded,
      signIn,
      signUp,
      signOut,
      resetPassword,
      updatePassword,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

/**
 * useAuth — consume the auth context from any Client Component.
 *
 * Throws when called outside <AuthProvider>.
 */
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within an <AuthProvider>')
  }
  return ctx
}
