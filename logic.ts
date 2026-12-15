import type { ActionResult, AppData, Booking, Category, Level, Offer, Transaction } from './types'
import { CATEGORIES, LEVELS } from './types'

export const STARTING_CREDITS = 10
export const MIN_COST = 1
export const MAX_COST = 5
export const MAX_ACTIVE_BOOKINGS = 3
export const FULL_REFUND_WINDOW_MS = 2 * 60 * 60 * 1000
const HOUR = 60 * 60 * 1000

export function uid(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-4)}`
}

export function generateBookingId(existing: Booking[]) {
  const taken = new Set(existing.map((b) => b.id))
  let id = ''
  do {
    id = `BK-${Math.random().toString(36).slice(2, 8).toUpperCase()}`
  } while (taken.has(id))
  return id
}

export function balanceOf(data: AppData, memberId: string) {
  return data.transactions.filter((t) => t.memberId === memberId).reduce((sum, t) => sum + t.amount, 0)
}

export function memberName(data: AppData, memberId: string) {
  return data.members.find((m) => m.id === memberId)?.name ?? 'Unknown'
}

export function slotHolder(data: AppData, slotId: string) {
  return data.bookings.find((b) => b.slotId === slotId && b.status !== 'Cancelled')
}

export function availableSlots(data: AppData, offer: Offer, now: number) {
  return offer.slots
    .filter((s) => new Date(s.start).getTime() > now && !slotHolder(data, s.id))
    .sort((a, b) => a.start.localeCompare(b.start))
}

export function offerRating(data: AppData, offer: Offer) {
  const rated = data.bookings.filter((b) => b.offerId === offer.id && typeof b.rating === 'number')
  const count = offer.seedRatingCount + rated.length
  const sum = offer.seedRatingSum + rated.reduce((s, b) => s + (b.rating ?? 0), 0)
  return { avg: count ? sum / count : 0, count }
}

export function activeBookingsAsLearner(data: AppData, memberId: string) {
  return data.bookings.filter((b) => b.learnerId === memberId && b.status === 'Booked')
}

function overlaps(aStart: number, aMin: number, bStart: number, bMin: number) {
  return aStart < bStart + bMin * 60000 && bStart < aStart + aMin * 60000
}

function tx(memberId: string, type: Transaction['type'], amount: number, description: string, now: number, bookingId?: string): Transaction {
  return { id: uid('tx'), memberId, type, amount, description, bookingId, createdAt: new Date(now).toISOString() }
}

export function bookSession(data: AppData, learnerId: string, offerId: string, slotId: string, now: number): ActionResult {
  const offer = data.offers.find((o) => o.id === offerId)
  if (!offer) return { ok: false, message: 'This skill offer no longer exists.' }
  if (offer.mentorId === learnerId) return { ok: false, message: 'You cannot book your own skill offer.' }
  if (!Number.isInteger(offer.credits) || offer.credits < MIN_COST || offer.credits > MAX_COST)
    return { ok: false, message: `Session cost must be between ${MIN_COST} and ${MAX_COST} credits.` }

  const slot = offer.slots.find((s) => s.id === slotId)
  if (!slot) return { ok: false, message: 'Please select a valid time slot.' }
  const start = new Date(slot.start).getTime()
  if (start <= now) return { ok: false, message: 'This time slot is in the past and can no longer be booked.' }
  if (slotHolder(data, slotId)) return { ok: false, message: 'This time slot has already been booked by another learner.' }

  const balance = balanceOf(data, learnerId)
  if (balance < offer.credits)
    return { ok: false, message: `Insufficient balance: this session costs ${offer.credits} credits but you have ${balance}.` }

  const active = activeBookingsAsLearner(data, learnerId)
  if (active.length >= MAX_ACTIVE_BOOKINGS)
    return { ok: false, message: `You already have ${MAX_ACTIVE_BOOKINGS} active bookings. Complete or cancel one first.` }

  const commitments = data.bookings.filter(
    (b) => b.status === 'Booked' && (b.learnerId === learnerId || b.mentorId === learnerId),
  )
  const clash = commitments.find((b) => overlaps(start, offer.durationMin, new Date(b.start).getTime(), b.durationMin))
  if (clash) {
    const clashOffer = data.offers.find((o) => o.id === clash.offerId)
    return { ok: false, message: `This overlaps with your session "${clashOffer?.title ?? clash.id}" (${clash.id}).` }
  }

  const booking: Booking = {
    id: generateBookingId(data.bookings),
    offerId,
    slotId,
    learnerId,
    mentorId: offer.mentorId,
    start: slot.start,
    durationMin: offer.durationMin,
    credits: offer.credits,
    status: 'Booked',
    createdAt: new Date(now).toISOString(),
  }
  return {
    ok: true,
    message: `Booked! ${offer.credits} credits deducted. Booking ID: ${booking.id}`,
    data: {
      ...data,
      bookings: [...data.bookings, booking],
      transactions: [
        ...data.transactions,
        tx(learnerId, 'Booking Deduction', -offer.credits, `Booked "${offer.title}"`, now, booking.id),
      ],
    },
  }
}

export function refundFor(booking: Booking, now: number) {
  const msUntil = new Date(booking.start).getTime() - now
  return msUntil >= FULL_REFUND_WINDOW_MS ? booking.credits : Math.floor(booking.credits / 2)
}

export function cancelBooking(data: AppData, learnerId: string, bookingId: string, now: number): ActionResult {
  const booking = data.bookings.find((b) => b.id === bookingId)
  if (!booking) return { ok: false, message: 'Booking not found.' }
  if (booking.learnerId !== learnerId) return { ok: false, message: 'Only the learner who made this booking can cancel it.' }
  if (booking.status !== 'Booked') return { ok: false, message: `Only Booked sessions can be cancelled (this one is ${booking.status}).` }
  if (new Date(booking.start).getTime() <= now) return { ok: false, message: 'This session has already started and cannot be cancelled.' }

  const refund = refundFor(booking, now)
  const offer = data.offers.find((o) => o.id === booking.offerId)
  const full = refund === booking.credits
  const transactions = [...data.transactions]
  if (refund > 0) {
    transactions.push(
      tx(learnerId, 'Refund', refund, `${full ? 'Full' : '50%'} refund for "${offer?.title ?? 'session'}"`, now, booking.id),
    )
  }
  return {
    ok: true,
    message: `Cancelled ${booking.id}. ${refund} credit${refund === 1 ? '' : 's'} refunded (${full ? 'full refund' : '50% late-cancellation refund'}). Slot released.`,
    data: {
      ...data,
      transactions,
      bookings: data.bookings.map((b) =>
        b.id === bookingId ? { ...b, status: 'Cancelled', refund, cancelledAt: new Date(now).toISOString() } : b,
      ),
    },
  }
}

export function completeBooking(data: AppData, mentorId: string, bookingId: string, now: number): ActionResult {
  const booking = data.bookings.find((b) => b.id === bookingId)
  if (!booking) return { ok: false, message: 'Booking not found.' }
  if (booking.mentorId !== mentorId) return { ok: false, message: 'Only the mentor of this session can mark it complete.' }
  if (booking.status === 'Cancelled') return { ok: false, message: 'Cancelled sessions cannot be completed.' }
  if (booking.status === 'Completed') return { ok: false, message: 'This session is already completed.' }
  if (new Date(booking.start).getTime() > now)
    return { ok: false, message: 'You can only complete a session after its start time.' }

  const offer = data.offers.find((o) => o.id === booking.offerId)
  return {
    ok: true,
    message: `Session ${booking.id} completed. ${booking.credits} credits transferred to your wallet.`,
    data: {
      ...data,
      bookings: data.bookings.map((b) =>
        b.id === bookingId ? { ...b, status: 'Completed', completedAt: new Date(now).toISOString() } : b,
      ),
      transactions: [
        ...data.transactions,
        tx(mentorId, 'Mentor Earning', booking.credits, `Taught "${offer?.title ?? 'session'}" to ${memberName(data, booking.learnerId)}`, now, booking.id),
      ],
    },
  }
}

export function rateBooking(data: AppData, learnerId: string, bookingId: string, rating: number): ActionResult {
  const booking = data.bookings.find((b) => b.id === bookingId)
  if (!booking) return { ok: false, message: 'Booking not found.' }
  if (booking.learnerId !== learnerId) return { ok: false, message: 'Only the learner can rate this session.' }
  if (booking.status !== 'Completed') return { ok: false, message: 'You can rate a session only after it is completed.' }
  if (typeof booking.rating === 'number') return { ok: false, message: 'You have already rated this session.' }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { ok: false, message: 'Rating must be a whole number from 1 to 5.' }
  return {
    ok: true,
    message: `Thanks! You rated this session ${rating}/5.`,
    data: { ...data, bookings: data.bookings.map((b) => (b.id === bookingId ? { ...b, rating } : b)) },
  }
}

export interface NewOfferInput {
  title: string
  category: string
  level: string
  durationMin: number
  credits: number
  description: string
  slotStarts: string[]
}

export function createOffer(data: AppData, mentorId: string, input: NewOfferInput, now: number): ActionResult {
  const title = input.title.trim()
  if (title.length < 3 || title.length > 80) return { ok: false, message: 'Title is required (3-80 characters).' }
  if (!CATEGORIES.includes(input.category as Category)) return { ok: false, message: 'Please choose a category.' }
  if (!LEVELS.includes(input.level as Level)) return { ok: false, message: 'Please choose a level.' }
  if (!Number.isInteger(input.durationMin) || input.durationMin < 15 || input.durationMin > 240)
    return { ok: false, message: 'Duration is required (15-240 minutes).' }
  if (!Number.isInteger(input.credits) || input.credits < MIN_COST || input.credits > MAX_COST)
    return { ok: false, message: `Credit cost must be a whole number between ${MIN_COST} and ${MAX_COST}.` }

  const starts = input.slotStarts.filter((s) => s.trim() !== '')
  if (starts.length === 0) return { ok: false, message: 'Add at least one time slot.' }
  const times = starts.map((s) => new Date(s).getTime())
  if (times.some((t) => Number.isNaN(t))) return { ok: false, message: 'One of the time slots is not a valid date.' }
  if (times.some((t) => t <= now)) return { ok: false, message: 'All time slots must be in the future.' }
  const sorted = [...times].sort((a, b) => a - b)
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] - sorted[i - 1] < input.durationMin * 60000)
      return { ok: false, message: 'Time slots overlap each other. Space them at least one session apart.' }
  }

  const offer: Offer = {
    id: uid('of'),
    title,
    mentorId,
    category: input.category as Category,
    level: input.level as Level,
    durationMin: input.durationMin,
    credits: input.credits,
    description: input.description.trim().slice(0, 240),
    seedRatingSum: 0,
    seedRatingCount: 0,
    slots: sorted.map((t) => ({ id: uid('sl'), start: new Date(t).toISOString() })),
    createdAt: new Date(now).toISOString(),
  }
  return {
    ok: true,
    message: `"${title}" is now live in the marketplace with ${offer.slots.length} slot${offer.slots.length === 1 ? '' : 's'}.`,
    data: { ...data, offers: [offer, ...data.offers] },
  }
}

export function hoursFromNow(now: number, hours: number) {
  const d = new Date(now + hours * HOUR)
  d.setMinutes(0, 0, 0)
  return d.toISOString()
}
