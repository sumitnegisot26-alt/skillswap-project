export type Level = 'Beginner' | 'Intermediate' | 'Advanced'
export type BookingStatus = 'Booked' | 'Cancelled' | 'Completed'
export type TransactionType = 'Starting Credits' | 'Booking Deduction' | 'Refund' | 'Mentor Earning'

export const CATEGORIES = [
  'Programming',
  'Design',
  'Music',
  'Languages',
  'Data Science',
  'Wellness',
  'Academics',
] as const
export type Category = (typeof CATEGORIES)[number]

export const LEVELS: Level[] = ['Beginner', 'Intermediate', 'Advanced']

export interface Member {
  id: string
  name: string
  initials: string
  program: string
}

export interface Slot {
  id: string
  start: string
}

export interface Offer {
  id: string
  title: string
  mentorId: string
  category: Category
  level: Level
  durationMin: number
  credits: number
  description: string
  seedRatingSum: number
  seedRatingCount: number
  slots: Slot[]
  createdAt: string
}

export interface Booking {
  id: string
  offerId: string
  slotId: string
  learnerId: string
  mentorId: string
  start: string
  durationMin: number
  credits: number
  status: BookingStatus
  createdAt: string
  cancelledAt?: string
  refund?: number
  completedAt?: string
  rating?: number
}

export interface Transaction {
  id: string
  memberId: string
  type: TransactionType
  amount: number
  bookingId?: string
  description: string
  createdAt: string
}

export interface AppData {
  version: 1
  members: Member[]
  offers: Offer[]
  bookings: Booking[]
  transactions: Transaction[]
  currentMemberId: string
}

export type ActionResult = { ok: true; data: AppData; message: string } | { ok: false; message: string }
