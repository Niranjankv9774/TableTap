import { useEffect, useState } from 'react'
import { getMyRole } from '../lib/api'
import { supabase } from '../lib/supabase'
import type { StaffRole } from '../lib/types'

export function useRole() {
  const [role, setRole] = useState<StaffRole | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = () =>
      getMyRole().then((r) => {
        setRole(r)
        setLoading(false)
      })
    load()
    const { data: sub } = supabase.auth.onAuthStateChange(() => load())
    return () => sub.subscription.unsubscribe()
  }, [])

  return { role, loading }
}