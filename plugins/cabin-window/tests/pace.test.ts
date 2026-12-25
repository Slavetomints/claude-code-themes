// Motion keeps real time however late the frames come: the engine asks how many steps each frame
// owes. One theme tests it for all of them, since they share the engine.
import { expect, test } from 'claude-code/testing'

import { makePace } from '../hooks/shared/pace'

/** The steps taken over `frames` frames, `gap` ms apart. */
const stepsOver = (gap: number, frames: number) => {
  const pace = makePace(120)
  let at = 1_000_000
  let steps = 0
  for (let i = 0; i < frames; i++) {
    steps += pace(at)
    at += gap
  }
  return steps
}

test('on time or a little late, a frame is one step', () => {
  for (const gap of [0, 90, 120, 128, 133]) expect(stepsOver(gap, 100)).toBe(100)
})

test('late frames make up their steps, so motion runs at the same speed', () => {
  // The gaps a real session had at 116, 151 and 269 columns under Claude Code 2.1.358.
  for (const gap of [156, 179, 218, 400]) {
    const due = (gap * 99) / 120 + 1
    const steps = stepsOver(gap, 100)
    expect(steps).toBeGreaterThan(due - 2)
    expect(steps).toBeLessThan(due + 1)
  }
})

test('after a long pause, or a clock set back, the scene carries on instead of leaping', () => {
  const pace = makePace(120)
  pace(1_000_000)
  expect(pace(9_000_000)).toBe(4)
  expect(pace(9_000_120)).toBe(1)
  expect(pace(5_000_000)).toBe(1)
  expect(pace(5_000_120)).toBe(1)
})
