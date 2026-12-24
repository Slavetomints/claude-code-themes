import { expect, test } from 'claude-code/testing'

import { CHICAGO } from '../hooks/cities/chicago'
import { CLEAR } from '../hooks/shared/conditions'
import { makeSkyline, weekdayIn } from '../hooks/shared/skyline'

// Navy Pier's fireworks are on Wednesday and Saturday nights, Chicago time. The skyline takes
// its clock as an option, so the day is the one the scene is given, not the day the test runs.
const night = { ...CLEAR, phase: 'night' as const }
// 21:00 in Chicago (CDT, UTC-5): a Wednesday, then a Thursday.
const WEDNESDAY = Date.parse('2026-07-02T02:00:00Z')
const THURSDAY = Date.parse('2026-07-03T02:00:00Z')

test('the fireworks follow the clock the skyline is given', async () => {
  expect(makeSkyline(CHICAGO, 120, 10, 'summer', night, { now: () => WEDNESDAY }).fireworks).toBeDefined()
  expect(makeSkyline(CHICAGO, 120, 10, 'summer', night, { now: () => THURSDAY }).fireworks).toBe(undefined)
})

test("the fireworks night is the city's weekday, not the viewer's", async () => {
  // Wednesday night in Chicago is already Thursday morning in Tokyo.
  expect(weekdayIn(new Date(WEDNESDAY), 'America/Chicago')).toBe(3)
  expect(weekdayIn(new Date(WEDNESDAY), 'Asia/Tokyo')).toBe(4)
  expect(weekdayIn(new Date(WEDNESDAY), 'Not/A_Zone')).toBe(new Date(WEDNESDAY).getDay())
})
