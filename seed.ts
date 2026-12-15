import { bookSession, completeBooking, hoursFromNow, STARTING_CREDITS, uid } from './logic'
import type { AppData, Category, Level, Member, Offer } from './types'

const members: Member[] = [
  { id: 'm1', name: 'Aarav Sharma', initials: 'AS', program: 'B.Tech Computer Science' },
  { id: 'm2', name: 'Priya Nair', initials: 'PN', program: 'B.Des Interaction Design' },
  { id: 'm3', name: 'Daniel Okafor', initials: 'DO', program: 'B.Mus Performance' },
  { id: 'm4', name: 'Mei Lin', initials: 'ML', program: 'M.Sc Data Science' },
  { id: 'm5', name: 'Sofia Rossi', initials: 'SR', program: 'B.A. Modern Languages' },
  { id: 'm6', name: 'Jordan Lee', initials: 'JL', program: 'B.Sc Kinesiology' },
]

type OfferSeed = [
  id: string,
  title: string,
  mentorId: string,
  category: Category,
  level: Level,
  durationMin: number,
  credits: number,
  description: string,
  ratingSum: number,
  ratingCount: number,
  slotHours: number[],
]

const offerSeeds: OfferSeed[] = [
  ['o1', 'React Hooks in Practice', 'm1', 'Programming', 'Intermediate', 60, 3, 'Build a small app while mastering useState, useEffect and custom hooks.', 23, 5, [-3, 20, 44, 70]],
  ['o2', 'Figma UI Design Basics', 'm2', 'Design', 'Beginner', 60, 3, 'Frames, auto-layout and components — design your first mobile screen.', 28, 6, [26, 50, 98]],
  ['o3', 'Acoustic Guitar Chords', 'm3', 'Music', 'Beginner', 45, 2, 'Learn the eight open chords that unlock hundreds of songs.', 19, 4, [30]],
  ['o4', 'Python for Data Analysis', 'm4', 'Data Science', 'Intermediate', 90, 4, 'Clean, group and visualise real datasets with pandas.', 31, 7, [-28, 22, 46, 118]],
  ['o5', 'Conversational Spanish', 'm5', 'Languages', 'Beginner', 30, 1, 'Everyday phrases and confident small talk, no textbooks.', 13, 3, [2, 30, 54, 78]],
  ['o6', 'Data Structures Interview Prep', 'm1', 'Programming', 'Advanced', 90, 5, 'Trees, graphs and dynamic programming with mock interview questions.', 14, 3, [27, 75, 123]],
  ['o7', 'Logo & Brand Identity', 'm2', 'Design', 'Advanced', 60, 4, 'From moodboard to final mark: a compact brand identity workflow.', 9, 2, [34, 82]],
  ['o8', 'Music Production in GarageBand', 'm3', 'Music', 'Intermediate', 60, 3, 'Record, loop and mix a full track on your laptop.', 16, 4, [9, 57, 105]],
  ['o9', 'SQL Fundamentals', 'm4', 'Data Science', 'Beginner', 60, 2, 'SELECT, JOIN and GROUP BY explained with campus datasets.', 36, 8, [8, 32, 80, 128]],
  ['o10', 'Italian for Travelers', 'm5', 'Languages', 'Beginner', 45, 2, 'Order food, ask directions and survive the train station.', 8, 2, [12, 60]],
  ['o11', 'Yoga for Desk Workers', 'm6', 'Wellness', 'Beginner', 30, 1, 'Gentle stretches to undo long study sessions.', 24, 5, [7, 31, 55, 103]],
  ['o12', 'Calculus I Problem Solving', 'm6', 'Academics', 'Intermediate', 60, 3, 'Limits, derivatives and integrals through past exam problems.', 17, 4, [24, 72, 120]],
  ['o13', 'Machine Learning Intuition', 'm4', 'Data Science', 'Advanced', 90, 5, 'How models actually learn — gradient descent without the jargon.', 0, 0, [52, 148]],
]

export function createSeedData(now: number): AppData {
  const offers: Offer[] = offerSeeds.map(([id, title, mentorId, category, level, durationMin, credits, description, ratingSum, ratingCount, hours]) => ({
    id,
    title,
    mentorId,
    category,
    level,
    durationMin,
    credits,
    description,
    seedRatingSum: ratingSum,
    seedRatingCount: ratingCount,
    slots: hours.map((h, i) => ({ id: `${id}-s${i}`, start: hoursFromNow(now, h) })),
    createdAt: new Date(now - 10 * 24 * 3600 * 1000).toISOString(),
  }))

  let data: AppData = {
    version: 1,
    members,
    offers,
    bookings: [],
    transactions: members.map((m) => ({
      id: uid('tx'),
      memberId: m.id,
      type: 'Starting Credits',
      amount: STARTING_CREDITS,
      description: 'Welcome bonus for new members',
      createdAt: new Date(now - 14 * 24 * 3600 * 1000).toISOString(),
    })),
    currentMemberId: 'm1',
  }

  const H = 3600 * 1000
  const steps: Array<(d: AppData) => ReturnType<typeof bookSession>> = [
    (d) => bookSession(d, 'm1', 'o4', 'o4-s0', now - 72 * H),
    (d) => completeBooking(d, 'm4', d.bookings[d.bookings.length - 1].id, now - 20 * H),
    (d) => bookSession(d, 'm3', 'o1', 'o1-s0', now - 30 * H),
    (d) => bookSession(d, 'm1', 'o2', 'o2-s0', now - 5 * H),
    (d) => bookSession(d, 'm1', 'o5', 'o5-s0', now - 4 * H),
    (d) => bookSession(d, 'm5', 'o3', 'o3-s0', now - 3 * H),
    (d) => bookSession(d, 'm2', 'o6', 'o6-s0', now - 2 * H),
  ]
  for (const step of steps) {
    const result = step(data)
    if (result.ok) data = result.data
  }
  return data
}
