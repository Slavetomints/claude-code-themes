// Keeps motion on real time. A scene moves one step a frame, and a frame that comes late (a wide
// terminal, a busy machine, a slower Claude Code) used to slow everything on screen down with it.
// Shared by every theme: edit shared/ at the repo root, then run tools/sync-shared.sh.

/** The most steps one frame may owe: after a long pause, a scene carries on instead of leaping. */
const MOST = 4
/** How late a frame may be and still count as on time, so a steady clock moves steadily. */
const SLACK = 1.15

/**
 * Counts the steps each frame owes. Call it with the time in milliseconds on every tick; it
 * answers one for a frame that's on time and more for a late one, carrying what's left over to
 * the next, so on average there's a step every `frameMs` however far apart the frames are.
 */
export const makePace = (frameMs: number) => {
  let last: number | undefined
  let owed = 0
  return (now: number) => {
    const late = last === undefined ? 1 : (now - last) / frameMs
    last = now
    if (late <= SLACK) return 1
    owed += late
    const steps = Math.min(MOST, Math.floor(owed))
    owed = steps === MOST ? 0 : owed - steps
    return steps
  }
}
