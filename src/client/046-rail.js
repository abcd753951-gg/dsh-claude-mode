/**
 * dsh-claude-mode — Left rail: every plugin panel on one screen.
 *
 * The Host renders the panel rail as one labelled row per panel. This install
 * registers 22 of them, which measured 746px inside a 264px column: 工作区
 * (workspaces and sessions) fell below the fold, and the only way to read the
 * registry was to scroll the whole sidebar. The other end is just as bad — a
 * panel unpinned through its row button or the More menu leaves the rail with
 * no trace, so an installed, running plugin reads as one that never loaded.
 *
 * This layer adds what the Host leaves out and changes nothing else:
 *
 *   - <html data-ccm-rail-grid> lays the wide rail out as a 36px icon grid
 *     (three rows instead of twenty-two), so every panel is on screen at once
 *     while the workspace seat keeps its height.
 *   - <html data-ccm-rail-badge> marks the More launcher with the number of
 *     panels the Host folded into its menu, and titles it accordingly.
 *   - each panel row gets a title carrying its label, because the wide row is
 *     the only place the Host prints the name and the grid shows the icon only.
 *
 * It writes only data-ccm-* attributes and title strings — never a node, a
 * child list or React state — and restores every write on dispose.
 */
import { pageNavs, panelRail, planPanelOrder, rowLabel } from './045-dedupe.js'

/** <html> flag per rule; the stylesheet section keys off these. */
export const RAIL_FLAGS = Object.freeze({
  grid: 'data-ccm-rail-grid',
  badge: 'data-ccm-rail-badge',
})

/** Marks this layer writes onto Host nodes. */
export const RAIL_MARKS = Object.freeze({
  entry: 'data-ccm-rail-entry',
  more: 'data-ccm-rail-more',
  hidden: 'data-ccm-rail-hidden',
})

/** More-launcher title while panels are folded away; {n} is the count. */
export const RAIL_HIDDEN_HINT = '更多 · 已收起 {n} 个面板'

/**
 * railHiddenTitle — fill the hint template with a count.
 *
 * @param count - folded panels.
 * @param hint - localized template with an {n} placeholder, or a function(count) returning the full hint; the built-in one otherwise.
 */
export function railHiddenTitle(count, hint) {
  let template = typeof hint === 'function' ? hint(count) : hint
  if (typeof template !== 'string' || template === '') template = RAIL_HIDDEN_HINT
  return template.replace('{n}', String(count))
}

/**
 * planRailCounts — how many registered panels the rail actually shows.
 *
 * The Host only publishes a row's accessible name, so a registered entry is
 * matched back by label; entries without an id or a label stay out of the
 * total, exactly as planPanelOrder leaves them out of the order plan.
 *
 * @param entries - ctx.slots.entriesOfSlot('sidebar.panellist') rows.
 * @param labels - accessible names of the rail's panel rows (More excluded).
 * @returns { total, shown, hidden }.
 */
export function planRailCounts(entries, labels) {
  const plan = planPanelOrder(entries)
  const seen = labels instanceof Set ? labels : new Set(Array.isArray(labels) ? labels : [])
  let shown = 0
  for (const row of plan.rows) {
    if (seen.has(row.label)) shown += 1
  }
  const total = plan.rows.length
  return { total, shown, hidden: total > shown ? total - shown : 0 }
}

/** The More button inside a rail child, whether it is the child or nested. */
function moreButtonOf(node) {
  try {
    if (typeof node.matches === 'function' && node.matches('button[aria-haspopup="menu"]')) return node
    return typeof node.querySelector === 'function' ? node.querySelector('button[aria-haspopup="menu"]') : null
  } catch {
    return null
  }
}

/**
 * readRailRows — split one rail nav into panel rows and its More launcher.
 *
 * @returns { rows: [{ node, button, label }], more, moreButton }.
 */
export function readRailRows(nav) {
  const rows = []
  let more
  let moreButton
  for (const kid of Array.from(nav.children || [])) {
    const button = moreButtonOf(kid)
    if (button) {
      more = kid
      moreButton = button
      continue
    }
    const label = rowLabel(kid)
    if (label === '') continue
    const inner = typeof kid.querySelector === 'function' ? kid.querySelector('button[aria-label]') : null
    const target = inner || (kid && kid.tagName === 'BUTTON' ? kid : null)
    rows.push({ node: kid, button: target, label })
  }
  return { rows, more, moreButton }
}

/**
 * installRail — bind the rail layer to the settings store and the shell.
 *
 * @param ctx - restricted Cordis client context (ctx.slots reads the registry).
 * @param store - the plugin settings store.
 * @param deps - optional { document, window, hint } for tests and localization.
 * @returns disposer that removes the flags, marks and titles.
 */
export function installRail(ctx, store, deps) {
  const doc = (deps && deps.document) || (typeof document !== 'undefined' ? document : undefined)
  const win = (deps && deps.window) || (typeof window !== 'undefined' ? window : undefined)
  if (!doc || !doc.documentElement) return function () {}
  const hint = deps ? deps.hint : undefined
  const saved = new WeakMap()

  const observerApi = deps && deps.MutationObserver ? deps.MutationObserver
    : win && typeof win.MutationObserver === 'function' ? win.MutationObserver
      : typeof MutationObserver === 'function' ? MutationObserver : undefined
  const raf = win && typeof win.requestAnimationFrame === 'function'
    ? function (fn) { return win.requestAnimationFrame(fn) }
    : function (fn) { return setTimeout(fn, 16) }
  const cancelRaf = win && typeof win.cancelAnimationFrame === 'function'
    ? function (id) { win.cancelAnimationFrame(id) }
    : function (id) { clearTimeout(id) }

  let scheduled
  let disposed = false

  function rememberTitle(node) {
    if (!node || typeof node.getAttribute !== 'function' || saved.has(node)) return
    saved.set(node, node.getAttribute('title'))
  }

  function restoreTitle(node) {
    if (!node || typeof node.getAttribute !== 'function' || !saved.has(node)) return
    const previous = saved.get(node)
    if (previous === null || previous === undefined) node.removeAttribute('title')
    else node.setAttribute('title', previous)
    saved.delete(node)
  }

  function sync() {
    if (disposed) return
    let settings
    try {
      settings = store.get()
    } catch {
      settings = undefined
    }
    const active = !settings || settings.enabled !== false
    const grid = active && (!settings || settings.panelGrid !== false)
    const badge = active && (!settings || settings.panelBadge !== false)
    const root = doc.documentElement
    try {
      if (grid) root.setAttribute(RAIL_FLAGS.grid, '')
      else root.removeAttribute(RAIL_FLAGS.grid)
      if (badge) root.setAttribute(RAIL_FLAGS.badge, '')
      else root.removeAttribute(RAIL_FLAGS.badge)
    } catch {
      /* a locked-down document keeps the previous flags */
    }

    let entries
    try {
      const slots = ctx && ctx.slots
      entries = slots && typeof slots.entriesOfSlot === 'function'
        ? slots.entriesOfSlot('sidebar.panellist')
        : undefined
    } catch {
      entries = undefined
    }

    for (const nav of pageNavs(doc)) {
      if (panelRail(nav) === undefined) continue
      const rail = readRailRows(nav)
      let hidden = 0
      if (entries !== undefined) {
        hidden = planRailCounts(entries, rail.rows.map(function (row) { return row.label })).hidden
      }
      for (const row of rail.rows) {
        if (grid) {
          if (row.node && typeof row.node.setAttribute === 'function') row.node.setAttribute(RAIL_MARKS.entry, '')
          if (row.button) {
            rememberTitle(row.button)
            row.button.setAttribute('title', row.label)
          }
        } else {
          if (row.node && typeof row.node.removeAttribute === 'function') row.node.removeAttribute(RAIL_MARKS.entry)
          restoreTitle(row.button)
        }
      }
      const more = rail.moreButton
      if (more) {
        if (badge) {
          more.setAttribute(RAIL_MARKS.more, '')
          if (hidden > 0) {
            rememberTitle(more)
            more.setAttribute(RAIL_MARKS.hidden, String(hidden))
            more.setAttribute('title', railHiddenTitle(hidden, hint))
          } else {
            more.removeAttribute(RAIL_MARKS.hidden)
            restoreTitle(more)
          }
        } else {
          more.removeAttribute(RAIL_MARKS.more)
          more.removeAttribute(RAIL_MARKS.hidden)
          restoreTitle(more)
        }
      }
    }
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
      observer.observe(body, { childList: true, subtree: true })
    }
  } catch {
    observer = undefined
  }

  let unsubscribe
  try {
    /* Settings land straight away: a toggle must not wait for a frame. */
    unsubscribe = typeof store.subscribe === 'function' ? store.subscribe(sync) : undefined
  } catch {
    unsubscribe = undefined
  }

  sync()

  return function dispose() {
    if (disposed) return
    disposed = true
    if (scheduled !== undefined) {
      cancelRaf(scheduled)
      scheduled = undefined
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
    try {
      for (const flag of Object.values(RAIL_FLAGS)) doc.documentElement.removeAttribute(flag)
    } catch {
      /* ignore */
    }
    for (const nav of pageNavs(doc)) {
      const rail = readRailRows(nav)
      for (const row of rail.rows) {
        if (row.node && typeof row.node.removeAttribute === 'function') row.node.removeAttribute(RAIL_MARKS.entry)
        restoreTitle(row.button)
      }
      if (rail.moreButton) {
        rail.moreButton.removeAttribute(RAIL_MARKS.more)
        rail.moreButton.removeAttribute(RAIL_MARKS.hidden)
        restoreTitle(rail.moreButton)
      }
    }
  }
}
