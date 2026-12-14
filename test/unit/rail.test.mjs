import test from 'node:test'
import assert from 'node:assert/strict'

import {
  RAIL_FLAGS,
  RAIL_HIDDEN_HINT,
  RAIL_MARKS,
  installRail,
  planRailCounts,
  railHiddenTitle,
  readRailRows,
} from '../../src/client/046-rail.js'
import { DEFAULT_SETTINGS, createSettingsStore, normalizeSettings } from '../../src/client/02-state.js'
import { createNode, createShell, fakeSlots, railEntries } from '../helpers/mini-dom.mjs'

function fakeContext(entries) {
  const slots = fakeSlots(entries)
  return slots
}

function rowButton(entry) {
  return entry.querySelector('button[aria-label]')
}

test('planRailCounts counts what the rail actually shows', () => {
  const entries = railEntries([
    { id: 'plugins', order: 0, label: '插件' },
    { id: 'dsh-client-ui-schedule', order: 10, label: '自动化任务' },
    { id: 'forge', order: 20, label: '代码评审' },
  ])
  assert.deepEqual(planRailCounts(entries, ['插件', '自动化任务', '代码评审']), { total: 3, shown: 3, hidden: 0 })
  assert.deepEqual(planRailCounts(entries, ['插件']), { total: 3, shown: 1, hidden: 2 })
  assert.deepEqual(planRailCounts(entries, []), { total: 3, shown: 0, hidden: 3 })
  assert.deepEqual(planRailCounts(entries, ['别的东西']), { total: 3, shown: 0, hidden: 3 })
  assert.deepEqual(planRailCounts(entries, new Set(['代码评审'])), { total: 3, shown: 1, hidden: 2 })
})

test('planRailCounts ignores entries it cannot match or count', () => {
  const entries = [
    { options: { id: 'a', order: 1, label: '甲' } },
    { options: { id: '', order: 2, label: '乙' } },
    { options: { id: 'c', order: 3 } },
    null,
  ]
  assert.deepEqual(planRailCounts(entries, ['甲']), { total: 1, shown: 1, hidden: 0 })
  assert.deepEqual(planRailCounts(undefined, []), { total: 0, shown: 0, hidden: 0 })
})

test('railHiddenTitle fills the template and falls back to the shipped hint', () => {
  assert.equal(railHiddenTitle(3, '更多 · 已收起 {n} 个面板'), '更多 · 已收起 3 个面板')
  assert.equal(railHiddenTitle(2, 'More · {n} panels hidden'), 'More · 2 panels hidden')
  assert.equal(railHiddenTitle(1), RAIL_HIDDEN_HINT.replace('{n}', '1'))
  assert.equal(railHiddenTitle(4, ''), RAIL_HIDDEN_HINT.replace('{n}', '4'))
  assert.equal(railHiddenTitle(4, () => 'More · 4 hidden'), 'More · 4 hidden')
  assert.equal(railHiddenTitle(5, (n) => 'More · ' + n + ' hidden'), 'More · 5 hidden')
  assert.equal(railHiddenTitle(4, () => ''), RAIL_HIDDEN_HINT.replace('{n}', '4'))
})

test('readRailRows separates panel rows from the More launcher', () => {
  const shell = createShell(['插件', '设计台'])
  const rail = readRailRows(shell.nav)
  assert.deepEqual(rail.rows.map((row) => row.label), ['插件', '设计台'])
  assert.equal(rail.moreButton, shell.more)
  assert.equal(rail.rows[0].button, rowButton(shell.entries[0]))
})

test('installRail lays the wide rail out as an icon grid and restores it on dispose', () => {
  const shell = createShell(['插件', '设计台'])
  const entries = railEntries([
    { id: 'plugins', order: 0, label: '插件' },
    { id: 'dsh-design-studio', order: 24, label: '设计台' },
  ])
  const store = createSettingsStore(DEFAULT_SETTINGS)
  const ctx = { slots: fakeContext(entries) }
  const original = rowButton(shell.entries[0])
  original.setAttribute('title', '宿主标题')
  const dispose = installRail(ctx, store, { document: shell.document, hint: (n) => 'More · ' + n + ' panels hidden' })

  assert.equal(shell.document.documentElement.getAttribute(RAIL_FLAGS.grid), '')
  assert.equal(shell.document.documentElement.getAttribute(RAIL_FLAGS.badge), '')
  assert.equal(shell.entries[0].getAttribute(RAIL_MARKS.entry), '')
  assert.equal(original.getAttribute('title'), '插件')
  assert.equal(rowButton(shell.entries[1]).getAttribute('title'), '设计台')
  assert.equal(shell.more.getAttribute(RAIL_MARKS.more), '')
  assert.equal(shell.more.getAttribute(RAIL_MARKS.hidden), null)

  store.set({ panelGrid: false })
  assert.equal(shell.document.documentElement.getAttribute(RAIL_FLAGS.grid), null)
  assert.equal(shell.entries[0].getAttribute(RAIL_MARKS.entry), null)
  assert.equal(original.getAttribute('title'), '宿主标题')

  dispose()
  assert.equal(shell.document.documentElement.getAttribute(RAIL_FLAGS.badge), null)
  assert.equal(shell.more.getAttribute(RAIL_MARKS.more), null)
  assert.equal(original.getAttribute('title'), '宿主标题')
})

test('installRail marks folded panels on the More launcher', () => {
  const shell = createShell(['插件'])
  const entries = railEntries([
    { id: 'plugins', order: 0, label: '插件' },
    { id: 'dsh-client-ui-schedule', order: 10, label: '自动化任务' },
    { id: 'forge', order: 20, label: '代码评审' },
  ])
  const store = createSettingsStore(DEFAULT_SETTINGS)
  const dispose = installRail({ slots: fakeContext(entries) }, store, {
    document: shell.document,
    hint: (n) => 'More · ' + n + ' panels hidden',
  })
  assert.equal(shell.more.getAttribute(RAIL_MARKS.hidden), '2')
  assert.equal(shell.more.getAttribute('title'), 'More · 2 panels hidden')

  store.set({ panelBadge: false })
  assert.equal(shell.more.getAttribute(RAIL_MARKS.more), null)
  assert.equal(shell.more.getAttribute(RAIL_MARKS.hidden), null)
  assert.equal(shell.more.getAttribute('title'), null)
  dispose()
})

test('installRail writes nothing while Claude mode is off', () => {
  const shell = createShell(['插件'])
  const entries = railEntries([{ id: 'plugins', order: 0, label: '插件' }])
  const store = createSettingsStore({ ...DEFAULT_SETTINGS, enabled: false })
  const dispose = installRail({ slots: fakeContext(entries) }, store, { document: shell.document })
  assert.equal(shell.document.documentElement.getAttribute(RAIL_FLAGS.grid), null)
  assert.equal(shell.document.documentElement.getAttribute(RAIL_FLAGS.badge), null)
  assert.equal(rowButton(shell.entries[0]).getAttribute('title'), null)
  assert.equal(shell.more.getAttribute(RAIL_MARKS.more), null)
  dispose()
})

test('installRail survives a host without slots or navs', () => {
  const bare = createNode('html', {}, [])
  const doc = { documentElement: bare, body: undefined, querySelectorAll: () => [] }
  const store = createSettingsStore(DEFAULT_SETTINGS)
  const dispose = installRail({}, store, { document: doc })
  assert.equal(typeof dispose, 'function')
  assert.equal(bare.getAttribute(RAIL_FLAGS.grid), '')
  dispose()
  assert.equal(bare.getAttribute(RAIL_FLAGS.grid), null)
  assert.equal(typeof installRail({}, store, {}), 'function')
})

test('the rail settings default to on and clamp like the rest', () => {
  for (const key of ['panelGrid', 'panelBadge']) {
    assert.equal(DEFAULT_SETTINGS[key], true)
    assert.equal(normalizeSettings({})[key], true)
    assert.equal(normalizeSettings({ [key]: false })[key], false)
    assert.equal(normalizeSettings({ [key]: 'off' })[key], true)
  }
})
