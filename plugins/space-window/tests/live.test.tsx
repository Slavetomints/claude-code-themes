// The live feeds (the ISS, the weather under it, the Kp index) each run on one timer per
// load, however many conversations start: /clear starts a new one each time.
import { expect, mock, test } from 'claude-code/testing'
import type { On } from 'claude-code'
import type { Engine } from 'claude-code/testing'

const fetched: string[] = []

const run = (stdout: string) => ({ value: { exitCode: 0, stdout, stderr: '', isStdoutTruncated: false, isStderrTruncated: false } })

const mockSession = (on: On) => {
  fetched.length = 0
  on('settings.read', () => ({ value: {} }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.version', () => ({ value: { version: '2.1.329', base: '2.1.329' } }))
  on('session.model', () => ({ value: 'Opus 5.5' }))
  on('command.register', (_, e) => ({ value: { command: e.name } }))
  on('env.get', () => ({ value: '/home/mints' }))
  on('process.run', (_, e) => (e.argv[0] === 'date' ? run('-0600\n') : run('## main\n')))
  on('session.repo', () => ({ value: null }))
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 200000 }, rateLimits: [], cost: { usd: 0 } } }))
  on('http.fetch', (_, e) => {
    fetched.push(e.url)
    return { value: { status: 200, ok: true, headers: {}, text: '{}' } }
  })
  on('store.get', () => ({ value: undefined }))
  on('store.set', () => ({ value: undefined }))
  on('fs.exists', () => ({ value: true }))
  on('fs.read', () => ({ value: '{}' }))
  on('fs.write', () => ({ value: undefined }))
  on('ui.place', () => ({ value: { isPlaced: true, requestId: 'card-1' } }))
}

const start = ($: Engine) => $.session.start({ cwd: '/home/mints/code', surface: 'terminal', isInteractive: true })

const issFetches = () => fetched.filter(url => url.includes('wheretheiss.at')).length

test('three conversations fetch the ISS once a minute, not three times', async ($, on) => {
  const clock = mock.clock(on)
  mockSession(on)
  await start($)
  await start($)
  await start($)
  const before = issFetches()
  await clock.advance(60_000)
  expect(issFetches() - before).toBe(1)
})
