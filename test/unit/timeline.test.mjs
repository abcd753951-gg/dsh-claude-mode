import test from 'node:test'
import assert from 'node:assert/strict'

import {
  HOST_VIEW_KEY,
  TIMELINE_MARKS,
  VIEW_ICONS,
  bucketLabel,
  detectViewMode,
  installTimeline,
  monthLabel,
  parseHostView,
  pickBucket,
  planTimeline,
  planViewSwitch,
  readHostView,
  readTimelineRows,
  requestViewMode,
  switchSessionView,
  writeHostView,
} from '../../src/client/047-timeline.js'
import { DEFAULT_SETTINGS, createSettingsStore, normalizeSettings } from '../../src/client/02-state.js'
import { createNode } from '../helpers/mini-dom.mjs'

const LABELS = {
  'timeline.pinned': '置顶',
  'timeline.today': '今天',
  'timeline.yesterday': '昨天',
  'timeline.past7': '过去 7 天',
  'timeline.past30': '过去 30 天',
  'timeline.older': '更早',
}

function translate(key) {
  return LABELS[key] === undefined ? key : LABELS[key]
}

/** A Host-shaped list: one wrapper per row, as the flat view renders it. */
function listDocument(rows) {
  const area = createNode('div', { 'data-sidebar-list-area': '' }, [])
  const body = createNode('body', {}, [area])
  const list = { area: area, body: body, documentElement: createNode('html', {}, []) }
  list.document = {
    documentElement: list.documentElement,
    body: body,
    querySelector(selector) { return body.querySelector(selector) },
    querySelectorAll(selector) { return body.querySelectorAll(selector) },
  }
  for (const row of rows) appendRow(list, row)
  return list
}

function appendRow(list, row) {
  const wrapper = createNode('span', { class: 'hoverCard' }, [])
  const node = createNode('div', { 'data-row-key': row.key }, [])
  node.parentElement = wrapper
  wrapper.children.push(node)
  wrapper.parentElement = list.area
  list.area.children.push(wrapper)
  return { wrapper: wrapper, node: node }
}

/** ctx stub answering the two services the layer reads. */
function ctxFor(sessions, pinned) {
  const byId = {}
  for (const session of sessions) byId[session.id] = { updatedAt: session.updatedAt }
  return {
    get(key) {
      if (key === 'sessions') {
        return { list: { getSnapshot: () => ({ ids: sessions.map((s) => s.id), byId: byId }) } }
      }
      if (key === 'workspaces') {
        return { list: { getSnapshot: () => ({ items: [], pinnedSessionIds: pinned || [] }) } }
      }
      return undefined
    },
  }
}

const NOW = new Date(2026, 11, 14, 15, 0, 0).getTime()
const DAY = 24 * 60 * 60 * 1000

test('pickBucket walks the calendar sections from today backwards', () => {
  assert.equal(pickBucket(NOW, NOW).key, 'today')
  assert.equal(pickBucket(NOW - DAY, NOW).key, 'yesterday')
  assert.equal(pickBucket(NOW - 2 * DAY, NOW).key, 'past7')
  assert.equal(pickBucket(NOW - 7 * DAY, NOW).key, 'past7')
  assert.equal(pickBucket(NOW - 8 * DAY, NOW).key, 'past30')
  assert.equal(pickBucket(NOW - 30 * DAY, NOW).key, 'past30')
  const older = pickBucket(NOW - 31 * DAY, NOW)
  assert.equal(older.key, 'month')
  assert.equal(older.year, 2026)
  assert.equal(older.month, 11)
})

test('pickBucket keeps midnight on the same day and refuses broken stamps', () => {
  const midnight = new Date(2026, 11, 14, 0, 0, 0).getTime()
  assert.equal(pickBucket(midnight, NOW).key, 'today')
  assert.equal(pickBucket(0, NOW).key, 'older')
  assert.equal(pickBucket(undefined, NOW).key, 'older')
  assert.equal(pickBucket(Number.NaN, NOW).key, 'older')
})

test('monthLabel writes the month the way each language does', () => {
  assert.equal(monthLabel('zh-CN', 2026, 9), '2026 年 9 月')
  assert.equal(monthLabel('zh', 2025, 12), '2025 年 12 月')
  assert.match(monthLabel('en-US', 2026, 9), /^September 2026$/)
  assert.equal(monthLabel('de-DE', 2026, 9).length > 0, true)
})

test('bucketLabel maps every planned section to its caption', () => {
  assert.equal(bucketLabel({ key: 'pinned' }, translate, 'zh-CN'), '置顶')
  assert.equal(bucketLabel({ key: 'today' }, translate, 'zh-CN'), '今天')
  assert.equal(bucketLabel({ key: 'yesterday' }, translate, 'zh-CN'), '昨天')
  assert.equal(bucketLabel({ key: 'past7' }, translate, 'zh-CN'), '过去 7 天')
  assert.equal(bucketLabel({ key: 'past30' }, translate, 'zh-CN'), '过去 30 天')
  assert.equal(bucketLabel({ key: 'month', year: 2026, month: 9 }, translate, 'zh-CN'), '2026 年 9 月')
  assert.equal(bucketLabel({ key: 'older' }, translate, 'zh-CN'), '更早')
  assert.equal(bucketLabel({ key: 'today' }, undefined, 'zh-CN'), 'timeline.today')
})

test('planTimeline opens a section only when the bucket changes', () => {
  const rows = [
    { sessionId: 'pinned-old' },
    { sessionId: 'today-a' },
    { sessionId: 'today-b' },
    { sessionId: 'yesterday' },
    { sessionId: 'week' },
    { sessionId: 'month' },
  ]
  const updatedAt = new Map([
    ['pinned-old', NOW - 60 * DAY],
    ['today-a', NOW - 1000],
    ['today-b', NOW - 2000],
    ['yesterday', NOW - DAY],
    ['week', NOW - 3 * DAY],
    ['month', NOW - 40 * DAY],
  ])
  const plan = planTimeline(rows, { pinned: ['pinned-old'], updatedAt: updatedAt, now: NOW })
  assert.deepEqual(plan.map((row) => row.key), ['pinned', 'today', 'today', 'yesterday', 'past7', 'month'])
  assert.deepEqual(plan.map((row) => row.head), [true, true, false, true, true, true])
  assert.equal(plan[5].month, 11)
  assert.equal(plan[0].index, 0)
})

test('planTimeline tolerates a plain updatedAt object and blank rows', () => {
  const plan = planTimeline([{ sessionId: 'a' }, null, { sessionId: '' }, { sessionId: 'b' }], {
    updatedAt: { a: NOW - 1000, b: 0 },
    now: NOW,
  })
  assert.deepEqual(plan.map((row) => row.sessionId), ['a', 'b'])
  assert.deepEqual(plan.map((row) => row.key), ['today', 'older'])
  assert.deepEqual(planTimeline(undefined, {}), [])
})

test('planTimeline distinguishes adjacent months and the same month in another year', () => {
  const months = [[2026, 10], [2026, 10], [2026, 9], [2025, 9]]
  const rows = months.map((_, i) => ({ sessionId: String(i) }))
  const updatedAt = months.map(([year, month]) => new Date(year, month, 1).getTime())
  const plan = planTimeline(rows, { updatedAt, now: NOW })
  assert.deepEqual(plan.map((entry) => entry.head), [true, false, true, true])
})

test('readTimelineRows and detectViewMode read the shipped list shape', () => {
  const flat = listDocument([{ key: 'session:a' }, { key: 'session:b' }])
  const rows = readTimelineRows(flat.document)
  assert.deepEqual(rows.rows.map((row) => row.sessionId), ['a', 'b'])
  assert.equal(rows.workspaces.length, 0)
  assert.equal(detectViewMode(flat.document), 'time')
  const grouped = listDocument([{ key: 'workspace:w1' }, { key: 'session:a' }])
  assert.equal(detectViewMode(grouped.document), 'workspace')
  assert.equal(detectViewMode(undefined), 'unknown')
})

function sleep(ms) {
  return new Promise(function (resolve) { setTimeout(resolve, ms) })
}

function fakeStorage(seed) {
  const data = Object.assign({}, seed || {})
  return {
    data: data,
    getItem(key) { return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null },
    setItem(key, value) { data[key] = String(value) },
  }
}

test('installTimeline captions the first row of every shipped section', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW })
  const list = listDocument([
    { key: 'session:p1' },
    { key: 'session:t1' },
    { key: 'session:t2' },
    { key: 'session:y1' },
    { key: 'session:m1' },
  ])
  const ctx = ctxFor([
    { id: 'p1', updatedAt: NOW - 60 * DAY },
    { id: 't1', updatedAt: NOW - 1000 },
    { id: 't2', updatedAt: NOW - 2000 },
    { id: 'y1', updatedAt: NOW - DAY },
    { id: 'm1', updatedAt: NOW - 40 * DAY },
  ], ['p1'])
  const store = createSettingsStore(DEFAULT_SETTINGS)
  const dispose = installTimeline(ctx, store, {
    document: list.document,
    window: undefined,
    MutationObserver: undefined,
    translate: translate,
    locale: function () { return 'zh-CN' },
  })
  const wrappers = list.area.children
  assert.equal(wrappers[0].getAttribute(TIMELINE_MARKS.head), '')
  assert.equal(wrappers[0].getAttribute(TIMELINE_MARKS.label), '置顶')
  assert.equal(wrappers[1].getAttribute(TIMELINE_MARKS.label), '今天')
  assert.equal(wrappers[1].children[0].getAttribute(TIMELINE_MARKS.head), null)
  assert.equal(wrappers[2].getAttribute(TIMELINE_MARKS.head), null)
  assert.equal(wrappers[3].getAttribute(TIMELINE_MARKS.label), '昨天')
  assert.equal(wrappers[4].getAttribute(TIMELINE_MARKS.label), '2026 年 11 月')
  assert.equal(wrappers[1].children[0].getAttribute(TIMELINE_MARKS.bucket), 'today')
  assert.equal(wrappers[3].children[0].getAttribute(TIMELINE_MARKS.bucket), 'yesterday')
  dispose()
  assert.equal(wrappers[1].getAttribute(TIMELINE_MARKS.head), null)
  assert.equal(wrappers[1].getAttribute(TIMELINE_MARKS.label), null)
  assert.equal(wrappers[1].children[0].getAttribute(TIMELINE_MARKS.bucket), null)
})

test('installTimeline captions the row itself when the wrapper holds two rows', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW })
  const list = listDocument([{ key: 'session:a' }])
  const wrapper = list.area.children[0]
  const second = createNode('div', { 'data-row-key': 'session:b' }, [])
  second.parentElement = wrapper
  wrapper.children.push(second)
  const ctx = ctxFor([
    { id: 'a', updatedAt: NOW - 1000 },
    { id: 'b', updatedAt: NOW - 2000 },
  ])
  const store = createSettingsStore(DEFAULT_SETTINGS)
  const dispose = installTimeline(ctx, store, { document: list.document, translate: translate, locale: function () { return 'zh-CN' } })
  const firstRow = wrapper.children[0]
  assert.equal(wrapper.getAttribute(TIMELINE_MARKS.head), null)
  assert.equal(firstRow.getAttribute(TIMELINE_MARKS.head), '')
  assert.equal(firstRow.getAttribute(TIMELINE_MARKS.self), '')
  assert.equal(firstRow.getAttribute(TIMELINE_MARKS.label), '今天')
  dispose()
})

test('reordering, moving and recycling rows clears the previous section marks', () => {
  const list = listDocument([{ key: 'session:a' }, { key: 'session:b' }])
  const [a, b] = list.area.children
  const sessions = ['a', 'b'].map(id => ({ id, updatedAt: Date.now() }))
  const store = createSettingsStore(DEFAULT_SETTINGS)
  let tick
  let frame
  const win = {
    setInterval(fn) { tick = fn },
    requestAnimationFrame(fn) { frame = fn; return 1 },
  }
  const dispose = installTimeline(ctxFor(sessions), store, { document: list.document, window: win })
  function sync() { tick(); frame() }
  list.area.children.reverse()
  sync()
  assert.deepEqual(list.area.querySelectorAll('[data-ccm-tl-head]'), [b])
  assert.equal(a.getAttribute(TIMELINE_MARKS.label), null)
  const row = b.children[0]
  a.children.unshift(row)
  row.parentElement = a
  list.area.children = [a]
  b.children = []
  sync()
  assert.equal(b.getAttribute(TIMELINE_MARKS.head), null)
  assert.equal(row.getAttribute(TIMELINE_MARKS.self), '')
  row.setAttribute('data-row-key', 'empty')
  sync()
  for (const mark of Object.values(TIMELINE_MARKS)) assert.equal(row.getAttribute(mark), null)
  dispose()
})

test('a flat list with manual order has no time captions until sorted by update', () => {
  const list = listDocument([{ key: 'session:a' }])
  const storage = fakeStorage({ [HOST_VIEW_KEY]: JSON.stringify({ groupBy: 'flat', orderBy: 'manual' }) })
  let tick
  let paint
  list.document.defaultView = {
    localStorage: storage,
    setInterval(fn) { tick = fn },
    requestAnimationFrame(fn) { paint = fn; return 1 },
  }
  const store = createSettingsStore(DEFAULT_SETTINGS)
  const dispose = installTimeline(ctxFor([]), store, { document: list.document, window: list.document.defaultView })
  assert.equal(detectViewMode(list.document), 'unknown')
  assert.equal(list.area.querySelector('[data-ccm-tl-head]'), null)
  storage.setItem(HOST_VIEW_KEY, JSON.stringify({ groupBy: 'flat', orderBy: 'updated' }))
  tick()
  paint()
  assert.equal(detectViewMode(list.document), 'time')
  assert.equal(list.area.querySelectorAll('[data-ccm-tl-head]').length, 1)
  storage.setItem(HOST_VIEW_KEY, JSON.stringify({ groupBy: 'workspace-tree', orderBy: 'updated' }))
  tick()
  paint()
  assert.equal(detectViewMode(list.document), 'workspace')
  assert.equal(list.area.querySelector('[data-ccm-tl-head]'), null)
  dispose()
})

test('midnight merges adjacent sections without keeping an orphaned caption', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW })
  const list = listDocument([{ key: 'session:a' }, { key: 'session:b' }])
  const sessions = [{ id: 'a', updatedAt: NOW - DAY }, { id: 'b', updatedAt: NOW - 2 * DAY }]
  let tick
  let paint
  const win = {
    setInterval(fn, interval) { assert.equal(interval, 60000); tick = fn },
    requestAnimationFrame(fn) { paint = fn; return 1 },
  }
  const dispose = installTimeline(ctxFor(sessions), createSettingsStore(DEFAULT_SETTINGS), {
    document: list.document, window: win, translate,
  })
  const labels = () => list.area.children.map(node => node.getAttribute(TIMELINE_MARKS.label))
  assert.deepEqual(labels(), ['昨天', '过去 7 天'])
  t.mock.timers.tick(DAY)
  tick()
  paint()
  assert.deepEqual(labels(), ['过去 7 天', null])
  dispose()
})

test('installTimeline leaves the grouped list alone and clears on disable', async () => {
  const grouped = listDocument([{ key: 'workspace:w1' }, { key: 'session:a' }])
  const store = createSettingsStore(DEFAULT_SETTINGS)
  const ctx = ctxFor([{ id: 'a', updatedAt: NOW - 1000 }])
  const dispose = installTimeline(ctx, store, { document: grouped.document, translate: translate, locale: function () { return 'zh-CN' } })
  assert.equal(grouped.area.children[1].getAttribute(TIMELINE_MARKS.head), null)
  assert.equal(grouped.area.children[1].children[0].getAttribute(TIMELINE_MARKS.bucket), null)
  dispose()

  const flat = listDocument([{ key: 'session:a' }])
  const flatStore = createSettingsStore(DEFAULT_SETTINGS)
  const stop = installTimeline(ctxFor([{ id: 'a', updatedAt: NOW - 1000 }]), flatStore, {
    document: flat.document,
    translate: translate,
    locale: function () { return 'zh-CN' },
  })
  const wrapper = flat.area.children[0]
  assert.equal(wrapper.getAttribute(TIMELINE_MARKS.head), '')
  flatStore.set({ timeline: false })
  await sleep(60)
  assert.equal(wrapper.getAttribute(TIMELINE_MARKS.head), null)
  stop()
})

test('planViewSwitch asks for the sort only when the list is not newest-first', () => {
  assert.deepEqual(planViewSwitch('time', {}), [VIEW_ICONS.updated, VIEW_ICONS.flat])
  assert.deepEqual(planViewSwitch('time', { orderBy: 'updated' }), [VIEW_ICONS.flat])
  assert.deepEqual(planViewSwitch('time', { orderBy: 'updated', groupBy: 'flat' }), [])
  assert.deepEqual(planViewSwitch('workspace', { groupBy: 'flat' }), [VIEW_ICONS.workspace])
  assert.deepEqual(planViewSwitch('workspace', { groupBy: 'workspace' }), [])
  assert.deepEqual(planViewSwitch('nonsense', {}), [])
})

test('readHostView parses defensively and writeHostView persists the target', () => {
  const storage = fakeStorage({
    [HOST_VIEW_KEY]: JSON.stringify({ groupBy: 'workspace', orderBy: 'manual', extra: 1 }),
  })
  const win = { localStorage: storage }
  assert.deepEqual(readHostView(win), { groupBy: 'workspace', orderBy: 'manual', extra: 1 })
  storage.setItem(HOST_VIEW_KEY, 'not json')
  assert.deepEqual(readHostView(win), {})
  assert.equal(writeHostView(win, 'time'), true)
  assert.deepEqual(parseHostView(storage.getItem(HOST_VIEW_KEY)), { groupBy: 'flat', orderBy: 'updated' })
  assert.equal(writeHostView(win, 'workspace'), true)
  assert.equal(parseHostView(storage.getItem(HOST_VIEW_KEY)).groupBy, 'workspace')
  assert.equal(writeHostView(win, 'nonsense'), false)
  assert.equal(writeHostView(undefined, 'time'), false)
  assert.deepEqual(readHostView(undefined), {})
})

/** A list plus the Host View options trigger and its three choices. */
function switchDocument() {
  const list = listDocument([{ key: 'workspace:w1' }, { key: 'session:a' }])
  const state = { mode: 'workspace', order: 'manual', clicks: [] }
  const menuIcon = createNode('span', { 'data-icon': VIEW_ICONS.menu }, [])
  const trigger = createNode('button', {}, [menuIcon])
  trigger.parentElement = list.body
  list.body.children.push(trigger)

  function removeMenu() {
    list.body.children = list.body.children.filter(function (child) {
      return child.getAttribute('role') !== 'menuitem'
    })
  }

  function render() {
    list.area.children = []
    if (state.mode === 'workspace') appendRow(list, { key: 'workspace:w1' })
    appendRow(list, { key: 'session:a' })
  }

  trigger.click = function () {
    if (list.document.querySelector('[role="menuitem"]')) return
    const choices = [
      { icon: VIEW_ICONS.workspace, act: function () { state.mode = 'workspace' } },
      { icon: VIEW_ICONS.flat, act: function () { state.mode = 'time' } },
      { icon: VIEW_ICONS.updated, act: function () { state.order = 'updated' } },
    ]
    for (const choice of choices) {
      const iconNode = createNode('span', { 'data-icon': choice.icon }, [])
      const item = createNode('div', { role: 'menuitem' }, [iconNode])
      item.parentElement = list.body
      item.click = function () {
        choice.act()
        removeMenu()
        render()
        state.clicks.push(choice.icon)
      }
      list.body.children.push(item)
    }
  }
  return { list: list, state: state, trigger: trigger }
}

test('switchSessionView drives the Host menu and verifies the result', async () => {
  const env = switchDocument()
  const win = { localStorage: fakeStorage(), setTimeout: (fn, ms) => setTimeout(fn, ms) }
  assert.equal(detectViewMode(env.list.document), 'workspace')
  const result = await switchSessionView(env.list.document, win, 'time')
  assert.deepEqual({ ok: result.ok, changed: result.changed, mode: result.mode }, { ok: true, changed: true, mode: 'time' })
  assert.deepEqual(env.state.clicks, [VIEW_ICONS.updated, VIEW_ICONS.flat])
  assert.equal(env.state.order, 'updated')
  const again = await switchSessionView(env.list.document, win, 'time')
  assert.deepEqual({ ok: again.ok, changed: again.changed }, { ok: true, changed: false })
  const back = await switchSessionView(env.list.document, win, 'workspace')
  assert.equal(back.ok, true)
  assert.equal(detectViewMode(env.list.document), 'workspace')
})

test('switchSessionView reports failure and persists when the menu is missing', async () => {
  const list = listDocument([{ key: 'workspace:w1' }, { key: 'session:a' }])
  const storage = fakeStorage()
  const win = { localStorage: storage, setTimeout: (fn, ms) => setTimeout(fn, ms) }
  const result = await switchSessionView(list.document, win, 'time')
  assert.equal(result.ok, false)
  assert.equal(result.changed, false)
  assert.equal(result.persisted, true)
  assert.equal(parseHostView(storage.getItem(HOST_VIEW_KEY)).groupBy, 'flat')
})

test('requestViewMode reloads only when the menu failed and no turn is running', async () => {
  const list = listDocument([{ key: 'workspace:w1' }, { key: 'session:a' }])
  const storage = fakeStorage()
  let reloads = 0
  const win = {
    localStorage: storage,
    setTimeout: (fn, ms) => setTimeout(fn, ms),
    location: { reload() { reloads += 1 } },
  }
  await requestViewMode('time', { document: list.document, window: win, busy: function () { return true } })
  assert.equal(reloads, 0)
  assert.equal(parseHostView(storage.getItem(HOST_VIEW_KEY)).groupBy, 'flat')
  await requestViewMode('time', { document: list.document, window: win, busy: function () { return false } })
  assert.equal(reloads, 1)
})

test('normalizeSettings keeps the timeline switch on by default', () => {
  assert.equal(normalizeSettings({}).timeline, true)
  assert.equal(normalizeSettings({ timeline: false }).timeline, false)
  assert.equal(normalizeSettings({ timeline: 'nope' }).timeline, true)
})
