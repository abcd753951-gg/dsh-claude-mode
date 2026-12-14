/**
 * dsh-claude-mode — the session list on a time axis.
 *
 * DSH opens with one way to read the left list: 按工作区, a row per workspace
 * with that workspace's Sessions folded underneath it. That answers "where is
 * this chat" but never "when did I last touch it" — the question a long
 * collaboration actually asks. ChatGPT and Claude both answer it with calendar
 * sections (今天 / 昨天 / 过去 7 天 / 过去 30 天, then one section per month), and
 * the Host can already render the rows in that order: its own View options
 * offer 单列表 (flat, every Session in one list) and 最近更新 (newest first).
 * What it does not print is the calendar sections themselves.
 *
 * This layer adds them and changes nothing else:
 *
 *   - the Host list is read as rendered, so the sections always follow the
 *     Host's own order instead of a second sort of our own;
 *   - every Session row gets data-ccm-tl-bucket, and the first row of each
 *     section gets data-ccm-tl-head + data-ccm-tl-label on its wrapper, which
 *     the stylesheet paints above the row as a small muted caption;
 *   - pinned Sessions keep the Host's leading block and are labelled 置顶.
 *
 * It writes only data-ccm-* attributes — never a node, a child list or React
 * state — and restores every write on dispose. Sections are computed from
 * ctx.get('sessions').list, so a new reply or a rename re-buckets on the next
 * render instead of being guessed from row text.
 */

/** Host view-state key; the workspace client persists groupBy/orderBy here. */
export const HOST_VIEW_KEY = 'dsh.workspace.view.v5'

/** Event fired after a view switch, so the settings row can catch up. */
export const VIEW_MODE_EVENT = 'dsh-claude-mode:view-mode'

/**
 * Icons the Host ships inside its own View options menu. Labels are
 * localized, icon ids are not, so the switch finds its targets by icon and
 * keeps working after a language change.
 */
export const VIEW_ICONS = Object.freeze({
  menu: 'dsw-icon-sliders-two-outline-regular',
  workspace: 'dsw-icon-folder-close-regular',
  flat: 'dsw-icon-flat-list-outline-regular',
  updated: 'dsw-icon-clock-outline-regular',
})

/** Marks this layer writes onto Host nodes. */
export const TIMELINE_MARKS = Object.freeze({
  bucket: 'data-ccm-tl-bucket',
  head: 'data-ccm-tl-head',
  label: 'data-ccm-tl-label',
  self: 'data-ccm-tl-self',
})

/** Calendar sections in render order; `month` carries a year and a month. */
export const TIMELINE_BUCKETS = Object.freeze([
  'pinned',
  'today',
  'yesterday',
  'past7',
  'past30',
  'month',
  'older',
])

/**
 * startOfDay — local midnight, shifted back by whole days.
 *
 * Day offsets go through Date arithmetic instead of 24-hour multiples so a
 * daylight-saving change cannot move a section boundary.
 *
 * @param now - epoch milliseconds of the reference instant.
 * @param minusDays - whole days to step back (default 0).
 */
export function startOfDay(now, minusDays) {
  const date = new Date(Number(now))
  if (!Number.isFinite(date.getTime())) return Number.NaN
  date.setHours(0, 0, 0, 0)
  const back = Number(minusDays) || 0
  if (back !== 0) date.setDate(date.getDate() - back)
  return date.getTime()
}

/**
 * pickBucket — the calendar section one Session belongs to.
 *
 * @param updatedAt - Session last-activity epoch milliseconds.
 * @param now - reference epoch milliseconds (defaults to the clock).
 * @returns { key, year?, month? } with `key` in TIMELINE_BUCKETS minus 'pinned'.
 */
export function pickBucket(updatedAt, now) {
  const stamp = now === undefined ? Date.now() : Number(now)
  const at = Number(updatedAt)
  const reference = Number.isFinite(stamp) ? stamp : Date.now()
  if (!Number.isFinite(at) || at <= 0) return { key: 'older' }
  if (at >= startOfDay(reference)) return { key: 'today' }
  if (at >= startOfDay(reference, 1)) return { key: 'yesterday' }
  if (at >= startOfDay(reference, 7)) return { key: 'past7' }
  if (at >= startOfDay(reference, 30)) return { key: 'past30' }
  const date = new Date(at)
  if (!Number.isFinite(date.getTime())) return { key: 'older' }
  return { key: 'month', year: date.getFullYear(), month: date.getMonth() + 1 }
}

/**
 * monthLabel — the caption for one calendar month.
 *
 * Chinese writes the units itself; every other locale uses Intl, which
 * already knows whether that language puts the month first.
 *
 * @param locale - active locale id, e.g. 'zh-CN'.
 * @param year - four-digit year.
 * @param month - 1-based month.
 */
export function monthLabel(locale, year, month) {
  const lang = String(locale || '').toLowerCase()
  if (lang.indexOf('zh') === 0) return year + ' 年 ' + month + ' 月'
  try {
    return new Intl.DateTimeFormat(locale || 'en', { month: 'long', year: 'numeric' })
      .format(new Date(Number(year), Number(month) - 1, 1))
  } catch {
    return month + '/' + year
  }
}

/**
 * bucketLabel — the localized caption for one planned section.
 *
 * @param bucket - a plan row (or { key, year, month }).
 * @param translate - bound translator; falls back to the shipped Chinese copy.
 * @param locale - active locale id for the month caption.
 */
export function bucketLabel(bucket, translate, locale) {
  const key = bucket && bucket.key
  const tr = typeof translate === 'function'
    ? translate
    : function (id) { return id }
  if (key === 'pinned') return tr('timeline.pinned')
  if (key === 'today') return tr('timeline.today')
  if (key === 'yesterday') return tr('timeline.yesterday')
  if (key === 'past7') return tr('timeline.past7')
  if (key === 'past30') return tr('timeline.past30')
  if (bucket && bucket.year && bucket.month) return monthLabel(locale, bucket.year, bucket.month)
  return tr('timeline.older')
}

/**
 * planTimeline — which shipped rows open a new section.
 *
 * The Host list order is the authority: pinned rows lead, everything else is
 * newest-first once 最近更新 is selected. A row heads a section when its
 * bucket differs from the row above, so the pinned block the Host keeps on
 * top never splits the calendar sections behind it.
 *
 * @param rows - [{ sessionId }] in rendered order.
 * @param options - { pinned, updatedAt, now }; updatedAt is a Map or a plain object.
 * @returns [{ index, sessionId, key, head, year?, month? }]
 */
export function planTimeline(rows, options) {
  const opts = options || {}
  const pinned = opts.pinned instanceof Set
    ? opts.pinned
    : new Set(Array.isArray(opts.pinned) ? opts.pinned.map(String) : [])
  const updatedAt = opts.updatedAt instanceof Map
    ? opts.updatedAt
    : new Map(Object.entries(opts.updatedAt || {}))
  const now = opts.now === undefined ? Date.now() : opts.now
  const plan = []
  let previous
  const list = Array.isArray(rows) ? rows : []
  for (let index = 0; index < list.length; index += 1) {
    const sessionId = String((list[index] && list[index].sessionId) || '')
    if (sessionId === '') continue
    const bucket = pinned.has(sessionId)
      ? { key: 'pinned' }
      : pickBucket(updatedAt.get(sessionId), now)
    const section = bucket.key === 'month' ? bucket.year + '-' + bucket.month : bucket.key
    const head = section !== previous
    previous = section
    plan.push({
      index: index,
      sessionId: sessionId,
      key: bucket.key,
      head: head,
      year: bucket.year,
      month: bucket.month,
    })
  }
  return plan
}

/**
 * readTimelineRows — the Host list as shipped DOM.
 *
 * @param doc - document to read.
 * @returns { area, rows: [{ node, sessionId, wrapper }], workspaces }
 */
export function readTimelineRows(doc) {
  const empty = { area: undefined, rows: [], workspaces: [] }
  if (!doc || typeof doc.querySelector !== 'function') return empty
  const area = doc.querySelector('[data-sidebar-list-area]')
  if (!area || typeof area.querySelectorAll !== 'function') return empty
  const rows = []
  const workspaces = []
  for (const node of area.querySelectorAll('[data-row-key]')) {
    const key = String(node.getAttribute('data-row-key') || '')
    if (key.indexOf('session:') === 0) {
      rows.push({ node: node, sessionId: key.slice('session:'.length), wrapper: node.parentElement })
    } else if (key.indexOf('workspace:') === 0) {
      workspaces.push(node)
    }
  }
  return { area: area, rows: rows, workspaces: workspaces }
}

/**
 * detectViewMode — which organization the Host list is currently in.
 *
 * @param doc - document to read.
 * @returns 'workspace' | 'time' | 'unknown'
 */
export function detectViewMode(doc, win) {
  return timelineView(readTimelineRows(doc), win || (doc && doc.defaultView))
}

function timelineView(found, win) {
  if (!found.area) return 'unknown'
  if (found.workspaces.length > 0) return 'workspace'
  if (found.rows.length === 0) return 'unknown'
  const view = readHostView(win)
  if (view.groupBy === 'workspace' || view.groupBy === 'workspace-tree') return 'workspace'
  return view.orderBy === 'manual' ? 'unknown' : 'time'
}

/** parseHostView — the Host's persisted view state as an object. */
export function parseHostView(raw) {
  if (typeof raw !== 'string' || raw === '') return {}
  try {
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

/** readHostView — the Host's persisted view state from a window's storage. */
export function readHostView(win) {
  try {
    const storage = win && win.localStorage
    if (!storage || typeof storage.getItem !== 'function') return {}
    return parseHostView(storage.getItem(HOST_VIEW_KEY))
  } catch {
    return {}
  }
}

/**
 * planViewSwitch — the menu choices that reach one organization.
 *
 * 时间 only means anything on a newest-first flat list; 工作区 needs neither
 * change. Both are the Host's own View options, so the switch drives the Host
 * menu instead of writing Host state behind its back.
 *
 * @param target - 'time' | 'workspace'
 * @param current - parsed Host view state.
 * @returns icon ids to click, in order.
 */
export function planViewSwitch(target, current) {
  const view = current || {}
  if (target === 'time') {
    const steps = []
    if (view.orderBy !== 'updated') steps.push(VIEW_ICONS.updated)
    if (view.groupBy !== 'flat') steps.push(VIEW_ICONS.flat)
    return steps
  }
  if (target === 'workspace' && view.groupBy !== 'workspace') return [VIEW_ICONS.workspace]
  return []
}

/** The Host's own View options trigger, found by the icon it ships. */
export function findViewMenuButton(doc) {
  if (!doc || typeof doc.querySelector !== 'function') return undefined
  const icon = doc.querySelector('[data-icon="' + VIEW_ICONS.menu + '"]')
  if (!icon) return undefined
  const button = typeof icon.closest === 'function' ? icon.closest('button') : undefined
  return button || undefined
}

/** menuItems — the rows of the View options popover. */
function menuItems(doc) {
  if (!doc || typeof doc.querySelectorAll !== 'function') return []
  return doc.querySelectorAll('[role="menuitem"]')
}

/** sleep — a timer from the window under test, so nothing outlives dispose. */
function sleep(win, ms) {
  return new Promise(function (resolve) {
    const timer = win && typeof win.setTimeout === 'function'
      ? win.setTimeout
      : typeof setTimeout === 'function' ? setTimeout : undefined
    if (!timer) {
      resolve()
      return;
    }
    timer(resolve, ms)
  })
}

/** waitFor — poll a predicate until it holds or the budget runs out. */
async function waitFor(check, win, timeout) {
  const deadline = Date.now() + (Number(timeout) || 1200)
  for (;;) {
    if (check()) return true
    if (Date.now() >= deadline) return false
    await sleep(win, 40)
  }
}

/**
 * openViewMenu — press the Host trigger and wait for its popover.
 *
 * The popover is the Host's own: it owns focus, dismissal and placement, so
 * this only presses the trigger a user would press.
 */
async function openViewMenu(doc, win) {
  if (menuItems(doc).length > 0) return true
  const trigger = findViewMenuButton(doc)
  if (!trigger || typeof trigger.click !== 'function') return false
  trigger.click()
  return waitFor(function () { return menuItems(doc).length > 0 }, win, 900)
}

/** clickViewMenuItem — choose the row whose icon matches. */
export function clickViewMenuItem(doc, icon) {
  for (const item of menuItems(doc)) {
    const hit = typeof item.querySelector === 'function'
      ? item.querySelector('[data-icon="' + icon + '"]')
      : undefined
    if (!hit) continue
    const button = typeof item.closest === 'function' ? item.closest('button') || item : item
    if (typeof button.click === 'function') {
      button.click()
      return true
    }
  }
  return false
}

/**
 * switchSessionView — put the Host list into one organization.
 *
 * Clicks the Host's own View options and verifies that the list changed. If
 * the menu could not be driven (Host markup changed, popover missing) the
 * target is persisted for the next launch instead, and the result says so.
 * Idempotent: a list already in the requested organization clicks nothing.
 *
 * @param doc - document to drive.
 * @param win - window providing timers and storage.
 * @param target - 'time' | 'workspace'
 * @returns { ok, changed, mode, persisted } with `mode` what the list shows now.
 */
async function switchSessionView(doc, win, target) {
  const before = detectViewMode(doc, win)
  if (before === target) return { ok: true, changed: false, mode: target, persisted: false }
  for (const icon of planViewSwitch(target, readHostView(win))) {
    const opened = await openViewMenu(doc, win)
    if (!opened) break
    if (!clickViewMenuItem(doc, icon)) break
    await waitFor(function () { return menuItems(doc).length === 0 }, win, 1200)
  }
  const after = detectViewMode(doc, win)
  if (after === target) return { ok: true, changed: true, mode: after, persisted: false }
  return { ok: false, changed: false, mode: after, persisted: writeHostView(win, target) }
}

/**
 * requestViewMode — switch the list and announce the result.
 *
 * The Host owns the view state, so the switch runs through its own menu. When
 * the menu cannot be driven, the target is persisted and this asks for a
 * reload — but never mid-turn: a mode change must not interrupt work.
 *
 * @param target - 'time' | 'workspace'
 * @param options - { document, window, busy } where busy() reports a live turn.
 */
export function requestViewMode(target, options) {
  const opts = options || {}
  const doc = opts.document || (typeof document !== 'undefined' ? document : undefined)
  const win = opts.window || (typeof window !== 'undefined' ? window : undefined)
  const busy = typeof opts.busy === 'function' ? opts.busy() === true : false
  const promise = switchSessionView(doc, win, target)
  promise.then(function (result) {
    if (!result.ok && result.persisted && !busy) {
      try {
        if (win && win.location && typeof win.location.reload === 'function') win.location.reload()
      } catch {
        /* the window may refuse a reload */
      }
    }
    try {
      win.dispatchEvent(new win.CustomEvent(VIEW_MODE_EVENT, { detail: result }))
    } catch {
      /* no CustomEvent outside a browser */
    }
  }).catch(function () {})
  return promise
}

/**
 * writeHostView — last resort: persist the target for the next launch.
 *
 * Used only when the Host menu could not be driven. The list keeps its
 * current shape until the window reloads, so the caller decides whether a
 * reload is acceptable.
 */
export function writeHostView(win, target) {
  try {
    const storage = win && win.localStorage
    if (!storage || typeof storage.setItem !== 'function') return false
    const next = parseHostView(storage.getItem(HOST_VIEW_KEY))
    if (target === 'time') {
      next.groupBy = 'flat'
      next.orderBy = 'updated'
    } else if (target === 'workspace') {
      next.groupBy = 'workspace'
    } else {
      return false;
    }
    storage.setItem(HOST_VIEW_KEY, JSON.stringify(next))
    return true
  } catch {
    return false
  }
}

/**
 * installTimeline — bind the calendar sections to the settings store and the shell.
 *
 * Syncs on every list mutation, on every settings change and once a minute (a
 * section boundary moves at midnight). Writes only data-ccm-* attributes, so
 * React owns the rows and this layer owns nothing but the captions.
 *
 * @param ctx - restricted Cordis client context (reads sessions and workspaces).
 * @param store - the plugin settings store.
 * @param deps - optional { document, window, MutationObserver, translate, locale }.
 * @returns disposer that clears every mark and timer.
 */
export function installTimeline(ctx, store, deps) {
  const options = deps || {}
  const doc = options.document || (typeof document !== 'undefined' ? document : undefined)
  const win = options.window || (typeof window !== 'undefined' ? window : undefined)
  if (!doc || typeof doc.querySelector !== 'function') return function () {}
  const translate = typeof options.translate === 'function' ? options.translate : undefined
  const localeOf = typeof options.locale === 'function' ? options.locale : function () { return '' }
  const observerApi = options.MutationObserver || (win && typeof win.MutationObserver === 'function'
    ? win.MutationObserver
    : typeof MutationObserver === 'function' ? MutationObserver : undefined)
  const raf = win && typeof win.requestAnimationFrame === 'function'
    ? function (fn) { return win.requestAnimationFrame(fn) }
    : function (fn) { return setTimeout(fn, 16) }
  const cancelRaf = win && typeof win.cancelAnimationFrame === 'function'
    ? function (id) { win.cancelAnimationFrame(id) }
    : function (id) { clearTimeout(id) }
  let scheduled
  let disposed = false
  let ticker

  // React can move a row without remounting it. Keep the previous owners so
  // a displaced caption or a recycled row never carries the old section.
  let markedRows = new Set()
  let markedHeads = new Set()

  function clearMarks(nextRows = new Set(), nextHeads = new Set()) {
    for (const node of markedRows) {
      if (!nextRows.has(node)) node.removeAttribute(TIMELINE_MARKS.bucket)
    }
    for (const node of markedHeads) {
      if (nextHeads.has(node)) continue
      node.removeAttribute(TIMELINE_MARKS.head)
      node.removeAttribute(TIMELINE_MARKS.label)
      node.removeAttribute(TIMELINE_MARKS.self)
    }
    markedRows = nextRows
    markedHeads = nextHeads
  }

  function mark(node, key, value) {
    if (node.getAttribute(key) !== value) node.setAttribute(key, value)
  }

  /** Only the dedicated HoverCard wrapper belongs to a single row. */
  function captionOwner(row, area) {
    const parent = row.wrapper
    if (!parent || parent === area || parent.getAttribute('role') === 'tree') return row.node
    return parent.children.length === 1 && parent.children[0] === row.node ? parent : row.node
  }

  /** Session timestamps and pins, read from the services the Host publishes. */
  function readSnapshots() {
    const out = { updatedAt: new Map(), pinned: new Set() }
    try {
      const sessions = typeof ctx.get === 'function' ? ctx.get('sessions') : undefined
      const list = sessions && sessions.list
      const state = list && typeof list.getSnapshot === 'function' ? list.getSnapshot() : undefined
      const byId = state && state.byId
      if (byId) {
        for (const id of Object.keys(byId)) {
          const stamp = Number(byId[id] && byId[id].updatedAt)
          if (Number.isFinite(stamp)) out.updatedAt.set(String(id), stamp)
        }
      }
    } catch {
      /* the list service may not be reachable yet */
    }
    try {
      const workspaces = typeof ctx.get === 'function' ? ctx.get('workspaces') : undefined
      const list = workspaces && workspaces.list
      const state = list && typeof list.getSnapshot === 'function' ? list.getSnapshot() : undefined
      const pinned = state && state.pinnedSessionIds
      if (Array.isArray(pinned)) {
        for (const id of pinned) out.pinned.add(String(id))
      }
    } catch {
      /* a Host without pins simply never marks a pinned block */
    }
    return out
  }

  function sync() {
    if (disposed) return
    let settings
    try {
      settings = store.get()
    } catch {
      settings = undefined
    }
    const wanted = (!settings || settings.enabled !== false) && (!settings || settings.timeline !== false)
    const found = wanted ? readTimelineRows(doc) : { area: undefined, rows: [], workspaces: [] }
    if (timelineView(found, win) !== 'time') {
      clearMarks()
      return
    }
    const snapshot = readSnapshots()
    const plan = planTimeline(found.rows, {
      pinned: snapshot.pinned,
      updatedAt: snapshot.updatedAt,
      now: Date.now(),
    })
    const locale = localeOf()
    const nextRows = new Set()
    const nextHeads = new Set()
    for (const entry of plan) {
      const row = found.rows[entry.index]
      nextRows.add(row.node)
      mark(row.node, TIMELINE_MARKS.bucket, entry.key)
      if (!entry.head) continue
      const owner = captionOwner(row, found.area)
      nextHeads.add(owner)
      mark(owner, TIMELINE_MARKS.head, '')
      mark(owner, TIMELINE_MARKS.label, bucketLabel(entry, translate, locale))
      if (owner === row.node) mark(owner, TIMELINE_MARKS.self, '')
      else if (owner.getAttribute(TIMELINE_MARKS.self) !== null) owner.removeAttribute(TIMELINE_MARKS.self)
    }
    clearMarks(nextRows, nextHeads)
  }

  function schedule() {
    if (disposed || scheduled !== undefined) return
    scheduled = raf(function () {
      scheduled = undefined
      sync()
    })
  }

  let observer
  try {
    const body = doc.body
    if (observerApi && body) {
      observer = new observerApi(schedule)
      observer.observe(body, { childList: true, subtree: true, attributeFilter: ['data-row-key'] })
    }
  } catch {
    observer = undefined
  }

  let unsubscribe
  try {
    unsubscribe = typeof store.subscribe === 'function' ? store.subscribe(schedule) : undefined
  } catch {
    unsubscribe = undefined
  }

  try {
    ticker = win && typeof win.setInterval === 'function' ? win.setInterval(schedule, 60000) : undefined
  } catch {
    ticker = undefined
  }

  sync()

  return function dispose() {
    if (disposed) return
    disposed = true
    if (scheduled !== undefined) {
      cancelRaf(scheduled)
      scheduled = undefined
    }
    if (ticker !== undefined) {
      try {
        win.clearInterval(ticker)
      } catch {
        /* the window may already be gone */
      }
      ticker = undefined
    }
    if (observer) {
      try {
        observer.disconnect()
      } catch {
        /* already disconnected */
      }
    }
    if (typeof unsubscribe === 'function') {
      try {
        unsubscribe()
      } catch {
        /* the store may already be gone */
      }
    }
    clearMarks()
  }
}

export { openViewMenu, switchSessionView }
