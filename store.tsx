'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { createSeedData } from '@/lib/skillswap/seed'
import type { ActionResult, AppData, Member } from '@/lib/skillswap/types'

const STORAGE_KEY = 'skillswap:data:v1'

export type Toast = { id: number; kind: 'success' | 'error'; message: string }

interface StoreValue {
  data: AppData
  now: number
  currentMember: Member
  run: (action: (data: AppData, now: number) => ActionResult) => boolean
  switchMember: (memberId: string) => void
  resetDemo: () => void
  toasts: Toast[]
  dismissToast: (id: number) => void
}

const StoreContext = createContext<StoreValue | null>(null)

function isValidData(value: unknown): value is AppData {
  const d = value as AppData
  return (
    d?.version === 1 &&
    Array.isArray(d.members) &&
    d.members.length > 0 &&
    Array.isArray(d.offers) &&
    Array.isArray(d.bookings) &&
    Array.isArray(d.transactions) &&
    typeof d.currentMemberId === 'string'
  )
}

function readStored(): AppData | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return isValidData(parsed) ? parsed : null
  } catch {
    return null
  }
}

function writeStored(data: AppData) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}

function loadData(): AppData {
  const stored = readStored()
  if (stored) return stored
  const seeded = createSeedData(Date.now())
  writeStored(seeded)
  return seeded
}

export function SkillSwapProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AppData | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const [toasts, setToasts] = useState<Toast[]>([])
  const toastId = useRef(0)
  // Actions read the latest committed state so rapid repeated clicks never act on a stale snapshot.
  const dataRef = useRef<AppData | null>(null)

  useEffect(() => {
    const initial = loadData()
    dataRef.current = initial
    setData(initial)
    const timer = window.setInterval(() => setNow(Date.now()), 30000)
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY) return
      const next = readStored()
      if (next) {
        dataRef.current = next
        setData(next)
        setNow(Date.now())
      }
    }
    window.addEventListener('storage', onStorage)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  const persist = useCallback((next: AppData) => {
    dataRef.current = next
    setData(next)
    return writeStored(next)
  }, [])

  const pushToast = useCallback((kind: Toast['kind'], message: string) => {
    const id = ++toastId.current
    setToasts((t) => [...t.slice(-3), { id, kind, message }])
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 5000)
  }, [])

  const dismissToast = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), [])

  const run = useCallback<StoreValue['run']>(
    (action) => {
      const latest = dataRef.current
      if (!latest) return false
      const current = Date.now()
      setNow(current)
      const result = action(latest, current)
      if (result.ok) {
        const saved = persist(result.data)
        pushToast('success', result.message)
        if (!saved) pushToast('error', 'Browser storage is unavailable, so this change will not survive a refresh.')
      } else {
        pushToast('error', result.message)
      }
      return result.ok
    },
    [persist, pushToast],
  )

  const switchMember = useCallback(
    (memberId: string) => {
      const latest = dataRef.current
      if (!latest || !latest.members.some((m) => m.id === memberId)) return
      persist({ ...latest, currentMemberId: memberId })
      pushToast('success', `Now acting as ${latest.members.find((m) => m.id === memberId)?.name}.`)
    },
    [persist, pushToast],
  )

  const resetDemo = useCallback(() => {
    const fresh = createSeedData(Date.now())
    persist(fresh)
    setNow(Date.now())
    pushToast('success', 'Demo data has been reset to the original sample data.')
  }, [persist, pushToast])

  const value = useMemo<StoreValue | null>(() => {
    if (!data) return null
    const currentMember = data.members.find((m) => m.id === data.currentMemberId) ?? data.members[0]
    return { data, now, currentMember, run, switchMember, resetDemo, toasts, dismissToast }
  }, [data, now, run, switchMember, resetDemo, toasts, dismissToast])

  if (!value) {
    return (
      <div className="flex min-h-screen items-center justify-center text-muted-foreground" role="status">
        Loading SkillSwap…
      </div>
    )
  }
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useSkillSwap() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useSkillSwap must be used within SkillSwapProvider')
  return ctx
}
