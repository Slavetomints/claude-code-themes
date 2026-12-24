// The theme as Claude Code loads it: through hooks.json's module, drawing the view above
// the prompt. Catches a module that won't load or a spec it can't find.
import { expect, test } from 'claude-code/testing'

test('the module draws the view above the prompt', { options: { city: 'chicago' } }, async ($, on) => {
  // No other theme enabled: this one shows.
  on('settings.read', () => ({ value: {} }))
  const ui = await $.ui.mount({
    plugin: 'city-window',
    surface: 'terminal',
    component: 'AbovePrompt',
    // The few props the module reads. Newer engines add more (scroll, view), which it
    // ignores, so the props are cast to keep one test across versions.
    props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 12, bodyColumns: 100 } as never,
  })
  const raster = await ui.find({ type: 'Raster' })
  expect(raster).toBeDefined()
  await ui.unmount()
})
