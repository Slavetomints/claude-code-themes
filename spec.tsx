// Not a theme. shared/register.tsx imports `../spec`, which in each plugin's copy
// (plugins/<theme>/hooks/shared/) is that theme's own hooks/spec.tsx. This stand-in gives the
// canonical shared/ at the repo root the same import, so editors, CodeQL and a type check can
// read it here. It is never copied into a plugin and never runs.
import type { SpecFor } from './shared/theme'

/** Throws: a type stand-in for a plugin's own specFor, never called. */
export const specFor: SpecFor = () => {
  throw new Error('spec.tsx at the repo root is a type stand-in; each plugin has its own hooks/spec.tsx')
}
