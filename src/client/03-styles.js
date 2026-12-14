/**
 * dsh-claude-mode — scoped stylesheet.
 *
 * Every plugin widget selector is namespaced with `.ccm-`. The one deliberate
 * exception is the host sidebar scroll override, scoped by the host's
 * `sidebarCol` class fragment so expanding plugin panels cannot hide the
 * workspace; it is restored when the plugin context is destroyed.
 * Colors, radii, and elevations resolve through the active theme tokens, which
 * means the widgets follow the host theme (including when Claude mode is off
 * and the user is on a built-in theme).
 */

/** Stylesheet text inserted once through the Client `styles` builtin. */
export const STYLES = `
/* Unicode status star (✻ U+273B) rendered as a text glyph; the frame is
   swapped by the component, never by a CSS transform, so the pulse keeps its
   six-frame rotation. */
.ccm-glyph {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 14px;
  height: 14px;
  flex: 0 0 auto;
  color: var(--dsw-alias-brand-primary);
  font-family: "Segoe UI Symbol", "Apple Symbols", "Noto Sans Symbols 2", ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace;
  font-size: 13px;
  line-height: 1;
  font-variant-emoji: text;
  text-align: center;
  white-space: nowrap;
}
.ccm-mono {
  font-family: "SF Mono", "JetBrains Mono", "Fira Code", Consolas, "Liberation Mono", Menlo, monospace;
  font-variant-ligatures: none;
}

/* ------------------------------------------------------------------ */
/* Run / status bar above the composer                                 */
/* ------------------------------------------------------------------ */
.ccm-runbar {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 28px;
  padding: 2px 6px 4px;
  max-width: var(--ccm-content-width, 820px);
  margin: 0 auto;
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  line-height: 18px;
  user-select: none;
  animation: ccm-fade-in 180ms ease-out both;
}
.ccm-runbar-main {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1 1 auto;
  overflow: hidden;
  white-space: nowrap;
}
.ccm-runbar-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--dsw-alias-label-secondary);
}
.ccm-runbar.is-running .ccm-runbar-status { color: var(--dsw-alias-label-primary); }
.ccm-runbar.is-idle .ccm-glyph { opacity: 0.75; }
.ccm-runbar-elapsed {
  color: var(--dsw-alias-label-tertiary);
  font-variant-numeric: tabular-nums;
}
/* Parenthetical meta: (esc to interrupt · 1m 2s · running tool
   for 3s). The interrupt token stays a real button for pointer and keyboard. */
.ccm-runbar-meta {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  overflow: hidden;
  color: var(--dsw-alias-label-caption);
  font-variant-numeric: tabular-nums;
}
.ccm-runbar-meta-sep { opacity: 0.55; }
.ccm-meta-interrupt {
  display: inline;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: inherit;
  font: inherit;
  line-height: inherit;
  cursor: pointer;
}
.ccm-meta-interrupt:hover {
  color: var(--dsw-alias-label-secondary);
  text-decoration: underline;
  text-underline-offset: 2px;
}
.ccm-meta-interrupt:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 1px;
}
.ccm-runbar-actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex: 0 0 auto;
}
.ccm-runbar-hints {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  overflow: hidden;
  color: var(--dsw-alias-label-caption);
  white-space: nowrap;
}
.ccm-runbar-hint {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

/* Docked hint row uses the same visual rhythm without border chrome. */
.ccm-kbd {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 17px;
  height: 17px;
  padding: 0 4px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-bottom-color: var(--dsw-alias-border-l3);
  border-radius: 5px;
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-secondary);
  font-size: 10.5px;
  line-height: 1;
  font-family: "SF Mono", "JetBrains Mono", Consolas, monospace;
}

/* ------------------------------------------------------------------ */
/* Composer chip + interrupt button                                    */
/* ------------------------------------------------------------------ */
.ccm-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 22px;
  padding: 0 8px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 999px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-size: 11.5px;
  cursor: pointer;
  transition: background 120ms ease, color 120ms ease, border-color 120ms ease;
}
.ccm-chip:hover {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
  border-color: var(--dsw-alias-border-l2);
}
.ccm-chip:focus-visible,
.ccm-iconbtn:focus-visible,
.ccm-palette-item:focus-visible,
.ccm-switch:focus-visible,
.ccm-segment button:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 1px;
}
.ccm-chip .ccm-glyph { width: 12px; height: 12px; font-size: 11px; }
.ccm-chip.is-running { color: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); }
.ccm-chip-sub { color: var(--dsw-alias-label-caption); }

.ccm-queue {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 22px;
  padding: 0 8px;
  border-radius: 999px;
  background: var(--dsw-alias-state-warn-tertiary);
  color: var(--dsw-alias-state-warn-label);
  font-size: 11.5px;
  cursor: default;
}

/* ------------------------------------------------------------------ */
/* Conversation header button                                          */
/* ------------------------------------------------------------------ */
.ccm-iconbtn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
  transition: background 120ms ease, color 120ms ease;
}
.ccm-iconbtn:hover {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}
.ccm-iconbtn.is-running { color: var(--dsw-alias-brand-primary); }
.ccm-iconbtn .ccm-glyph { width: 16px; height: 16px; font-size: 15px; }

/* Read-aloud entry inside the host's assistant IconActions strip. It keeps
   that strip's 28px rhythm and only adds a speaking state. */
.ccm-readaloud {
  width: 26px;
  height: 26px;
  color: var(--dsw-alias-label-secondary);
}
.ccm-readaloud:hover { color: var(--dsw-alias-label-primary); }
.ccm-readaloud.is-speaking { color: var(--dsw-alias-brand-primary); }
.ccm-readaloud .ccm-action-icon { display: block; }
.ccm-readaloud[data-speaking="true"] { opacity: 1; }

/* ------------------------------------------------------------------ */
/* Command palette                                                     */
/* ------------------------------------------------------------------ */
.ccm-palette-backdrop {
  position: fixed;
  inset: 0;
  z-index: 2400;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 14vh 16px 16px;
  background: var(--dsw-alias-bg-mask-1);
  backdrop-filter: blur(6px) saturate(120%);
  -webkit-backdrop-filter: blur(6px) saturate(120%);
  animation: ccm-fade-in 120ms ease-out both;
}
.ccm-palette {
  display: flex;
  flex-direction: column;
  width: min(660px, 100%);
  max-height: min(62vh, 620px);
  overflow: hidden;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-xl);
  background: var(--dsw-alias-bg-layer-1);
  box-shadow: var(--dsw-shadow-lv3);
  animation: ccm-pop-in 150ms cubic-bezier(0.16, 1, 0.3, 1) both;
}
.ccm-palette-head {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px 10px;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
}
.ccm-palette-head .ccm-glyph { width: 16px; height: 16px; font-size: 15px; }
.ccm-palette-input {
  flex: 1 1 auto;
  min-width: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font-size: 15px;
  line-height: 22px;
  font-family: inherit;
}
.ccm-palette-input::placeholder { color: var(--dsw-alias-label-caption); }
.ccm-palette-hint {
  flex: 0 0 auto;
  color: var(--dsw-alias-label-caption);
  font-size: 11px;
}
.ccm-palette-list {
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 6px;
  scrollbar-width: thin;
}
.ccm-palette-section {
  padding: 10px 10px 4px;
  color: var(--dsw-alias-label-caption);
  font-size: 11px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
.ccm-palette-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 8px 10px;
  border: 0;
  border-radius: var(--dsw-radius-md);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  text-align: left;
  cursor: pointer;
}
.ccm-palette-item .ccm-glyph { color: var(--dsw-alias-label-tertiary); width: 15px; height: 15px; font-size: 13px; }
.ccm-palette-item-main { display: flex; flex-direction: column; min-width: 0; flex: 1 1 auto; }
.ccm-palette-item-title {
  font-size: 13.5px;
  line-height: 20px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ccm-palette-item-detail {
  font-size: 11.5px;
  line-height: 16px;
  color: var(--dsw-alias-label-tertiary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ccm-palette-item.is-active {
  background: var(--dsw-alias-interactive-bg-hover-accent);
}
.ccm-palette-item.is-active .ccm-glyph { color: var(--dsw-alias-brand-primary); }
.ccm-palette-item-state {
  flex: 0 0 auto;
  color: var(--dsw-alias-label-caption);
  font-size: 11px;
}
.ccm-palette-empty {
  padding: 22px 14px;
  color: var(--dsw-alias-label-tertiary);
  font-size: 13px;
  text-align: center;
}
.ccm-palette-foot {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 8px 14px;
  border-top: 1px solid var(--dsw-alias-border-l1);
  color: var(--dsw-alias-label-caption);
  font-size: 11px;
}
.ccm-palette-foot-item { display: inline-flex; align-items: center; gap: 5px; }
.ccm-palette-foot-status { margin-left: auto; color: var(--dsw-alias-brand-primary); }

/* Inline prompt completion ghost appended to document.body. Fixed positioning
   and viewport coordinates come from the component; only paint lives here. */
.ccm-ghost {
  position: fixed;
  z-index: 2200;
  display: none;
  overflow: hidden;
  white-space: pre;
  text-overflow: ellipsis;
  pointer-events: none;
  user-select: none;
  color: var(--dsw-alias-label-secondary, #6b6b6b);
  opacity: 0.96;
  font-family: var(--dsh-font-family, inherit);
}

/* Screen-reader announcement for a context-aware suggestion. */
.ccm-ghost-live {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0 0 0 0);
  clip-path: inset(50%);
  white-space: nowrap;
  border: 0;
}

/* Empty-composer suggestions replace the Host placeholder with the ghost
   sentence. Current hosts render that placeholder as a sibling node; the
   pseudo-element and attribute rules cover older renderers. */
[data-composer-input="true"].ccm-ghost-placeholder ~ [data-composer-placeholder="true"] {
  visibility: hidden !important;
}

[data-composer-input="true"].ccm-ghost-placeholder::before,
[data-composer-input="true"].ccm-ghost-placeholder::after {
  content: none !important;
}

@media (prefers-contrast: more) {
  .ccm-ghost {
    color: var(--dsw-alias-label-secondary, #555);
    opacity: 1;
  }
}

/* Complete, multi-line prompt suggestion. Long prompts must stay readable:
   the body wraps, scrolls inside a capped card, and keeps the composer focused
   because pointerdown is cancelled by the component. */
.ccm-ai-preview {
  position: fixed;
  z-index: 2400;
  display: none;
  flex-direction: column;
  gap: 6px;
  box-sizing: border-box;
  max-height: min(360px, 44vh);
  padding: 12px 14px 10px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-lg, 10px);
  background: var(--dsw-alias-bg-layer-1);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.14), 0 2px 8px rgba(0, 0, 0, 0.08);
  color: var(--dsw-alias-label-primary);
  pointer-events: auto;
  user-select: text;
  font-family: var(--dsh-font-family, inherit);
}

.ccm-ai-preview-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  min-width: 0;
}

.ccm-ai-preview-title {
  font-size: 12px;
  line-height: 18px;
  font-weight: 600;
  color: var(--dsw-alias-brand-primary);
  letter-spacing: 0.01em;
}

.ccm-ai-preview-hint {
  flex: 0 1 auto;
  min-width: 0;
  overflow: hidden;
  color: var(--dsw-alias-label-caption);
  font-size: 11px;
  line-height: 16px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ccm-ai-preview-body {
  min-height: 0;
  overflow-y: auto;
  padding-right: 3px;
  color: var(--dsw-alias-label-primary);
  font-size: 15px;
  line-height: 23px;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.ccm-ai-preview-foot {
  flex: 0 0 auto;
  padding-top: 6px;
  border-top: 1px solid var(--dsw-alias-border-l1);
  color: var(--dsw-alias-label-caption);
  font-size: 11px;
  line-height: 16px;
}

@media (prefers-contrast: more) {
  .ccm-ai-preview {
    border-color: var(--dsw-alias-label-secondary);
  }
  .ccm-ai-preview-body {
    color: var(--dsw-alias-label-primary);
  }
}

@media (max-width: 560px) {
  .ccm-ai-preview {
    max-height: min(320px, 46vh);
    padding: 10px 12px 9px;
  }
  .ccm-ai-preview-body {
    font-size: 15px;
    line-height: 22px;
  }
}


/* ------------------------------------------------------------------ */
/* Turn footer                                                         */
/* ------------------------------------------------------------------ */
.ccm-turn-footer {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 2px 0 6px;
  padding-left: 2px;
  color: var(--dsw-alias-label-caption);
  font-size: 11.5px;
  line-height: 16px;
  user-select: none;
  animation: ccm-fade-in 200ms ease-out both;
}
.ccm-turn-footer .ccm-glyph { width: 12px; height: 12px; font-size: 11px; color: var(--dsw-alias-brand-primary); opacity: 0.9; }
.ccm-turn-footer-sep { opacity: 0.6; padding: 0 2px; }

/* ------------------------------------------------------------------ */
/* Settings section                                                    */
/* ------------------------------------------------------------------ */
.ccm-settings {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 4px 4px 32px;
  max-width: 720px;
  color: var(--dsw-alias-label-primary);
}
.ccm-settings-head { display: flex; flex-direction: column; gap: 4px; }
.ccm-settings-title { font-size: 20px; line-height: 28px; font-weight: 600; }
.ccm-settings-subtitle { color: var(--dsw-alias-label-tertiary); font-size: 13px; line-height: 20px; }
.ccm-settings-group {
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-lg);
  background: var(--dsw-alias-bg-layer-1);
  overflow: hidden;
}
.ccm-settings-row {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  padding: 14px 16px;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
}
.ccm-settings-row:last-child { border-bottom: 0; }
.ccm-settings-row-main { display: flex; flex-direction: column; gap: 2px; flex: 1 1 auto; min-width: 0; }
.ccm-settings-row-title { font-size: 13.5px; line-height: 20px; font-weight: 500; }
.ccm-settings-row-hint { font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-tertiary); }
.ccm-settings-row-control { flex: 0 0 auto; padding-top: 1px; }
.ccm-settings-inline { display: flex; align-items: center; gap: 8px; }
.ccm-btn-quiet { height: 25px; padding: 0 9px; font-size: 11.5px; }
.ccm-settings-note {
  font-size: 11.5px;
  color: var(--dsw-alias-label-caption);
  line-height: 17px;
  padding: 0 16px 12px;
}
.ccm-switch {
  position: relative;
  width: 36px;
  height: 21px;
  padding: 0;
  border: 1px solid var(--dsw-alias-border-l3);
  border-radius: 999px;
  background: var(--dsw-alias-bg-layer-3);
  cursor: pointer;
  transition: background 140ms ease, border-color 140ms ease;
}
.ccm-switch::after {
  content: "";
  position: absolute;
  top: 2px;
  left: 2px;
  width: 15px;
  height: 15px;
  border-radius: 999px;
  background: var(--dsw-alias-label-tertiary);
  transition: transform 160ms cubic-bezier(0.16, 1, 0.3, 1), background 140ms ease;
}
.ccm-switch[aria-checked="true"] {
  background: var(--dsw-alias-brand-primary);
  border-color: var(--dsw-alias-brand-primary);
}
.ccm-switch[aria-checked="true"]::after {
  transform: translateX(15px);
  background: var(--dsw-alias-label-primary-foreground);
}
.ccm-segment {
  display: inline-flex;
  padding: 2px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-layer-2);
}
.ccm-segment button {
  height: 24px;
  padding: 0 10px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  cursor: pointer;
  transition: background 120ms ease, color 120ms ease;
}
.ccm-segment button[aria-pressed="true"] {
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  box-shadow: var(--dsw-shadow-lv1);
}
/* Data & storage audit: read-only cards plus a downloadable migration plan. */
.ccm-data { padding: 12px 14px 14px; gap: 10px; }
.ccm-data-head { display: flex; align-items: flex-start; gap: 12px; }
.ccm-data-head-main { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.ccm-data-state { min-height: 18px; color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 18px; }
.ccm-data-home { display: flex; flex-direction: column; gap: 5px; padding: 10px 0 4px; border-bottom: 1px solid var(--dsw-alias-border-l1); }
.ccm-data-home-head, .ccm-data-row { display: flex; align-items: center; gap: 10px; min-width: 0; }
.ccm-data-home-head { justify-content: space-between; }
.ccm-data-home-head .ccm-data-row-title { flex: 1 1 auto; }
.ccm-data-cleanup { display: flex; flex-direction: column; gap: 6px; margin-top: 4px; padding-top: 10px; border-top: 1px solid var(--dsw-alias-border-l1); }
.ccm-data-days { box-sizing: border-box; width: 68px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 6px; padding: 5px 7px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; line-height: 18px; }
.ccm-data-days:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.ccm-data-row { padding: 7px 0; border-bottom: 1px solid var(--dsw-alias-border-l1); }
.ccm-data-row:last-child { border-bottom: 0; }
.ccm-data-row-main { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.ccm-data-row-title { min-width: 0; overflow: hidden; color: var(--dsw-alias-label-primary); font-size: 13px; font-weight: 500; line-height: 19px; text-overflow: ellipsis; white-space: nowrap; }
.ccm-data-row-right { display: flex; align-items: center; gap: 8px; flex: 0 0 auto; }
.ccm-data-paths { display: flex; align-items: center; gap: 6px; min-width: 0; flex-wrap: wrap; }
.ccm-data-path { min-width: 0; max-width: 100%; overflow: hidden; color: var(--dsw-alias-label-tertiary); font-family: var(--dsh-font-mono, ui-monospace, monospace); font-size: 11px; line-height: 17px; text-overflow: ellipsis; white-space: nowrap; }
.ccm-data-arrow { color: var(--dsw-alias-label-caption); font-size: 11px; }
.ccm-data-badge { flex: 0 0 auto; border-radius: 999px; padding: 2px 7px; font-size: 11px; line-height: 16px; white-space: nowrap; }
.ccm-data-badge.is-managed { color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-layer-2); }
.ccm-data-badge.is-direct { color: #a34a1f; background: rgba(215, 119, 87, 0.14); }
.ccm-data-badge.is-other { color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-layer-2); }
.ccm-data-badge.is-missing { color: var(--dsw-alias-label-caption); background: transparent; }
.ccm-data-size { flex: 0 0 auto; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; font-variant-numeric: tabular-nums; }
.ccm-data-drives { display: flex; flex-wrap: wrap; gap: 6px; }
.ccm-data-drive { border: 1px solid var(--dsw-alias-border-l1); border-radius: 6px; padding: 2px 7px; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 17px; }
.ccm-data-subhead { margin-top: 4px; color: var(--dsw-alias-label-tertiary); font-size: 11px; font-weight: 600; letter-spacing: 0.04em; line-height: 16px; text-transform: uppercase; }
.ccm-data-chips { display: flex; flex-wrap: wrap; gap: 5px; }
.ccm-data-chip { display: inline-flex; align-items: center; gap: 5px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 6px; padding: 2px 6px; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 17px; }
.ccm-data-chip-value { color: var(--dsw-alias-label-caption); font-variant-numeric: tabular-nums; }
.ccm-data-target { display: flex; flex-direction: column; gap: 4px; margin-top: 4px; }
.ccm-data-target-label { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
.ccm-data-input { box-sizing: border-box; width: 100%; max-width: 520px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 6px; padding: 6px 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; line-height: 18px; }
.ccm-data-input:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.ccm-data-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.ccm-data-plan-summary { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
.ccm-data-plan-action { display: flex; flex-direction: column; gap: 2px; padding: 6px 0; border-bottom: 1px solid var(--dsw-alias-border-l1); }
.ccm-data-note { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
.ccm-data-note strong { font-weight: 600; color: var(--dsw-alias-label-primary); }
.ccm-data-steps { margin: 0; padding-left: 18px; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
.ccm-data-steps li { margin: 2px 0; }
.ccm-data .ccm-btn { flex: 0 0 auto; }

.ccm-settings-footer { display: flex; align-items: center; gap: 12px; }
.ccm-btn {
  height: 30px;
  padding: 0 12px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font-size: 12.5px;
  cursor: pointer;
  transition: background 120ms ease, border-color 120ms ease;
}
.ccm-btn:hover { background: var(--dsw-alias-interactive-bg-hover); border-color: var(--dsw-alias-border-l3); }
.ccm-settings-about {
  padding: 14px 16px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-lg);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
}
.ccm-settings-about strong { color: var(--dsw-alias-label-primary); font-weight: 500; }
.ccm-settings-version { color: var(--dsw-alias-label-caption); font-size: 11px; margin-top: 6px; }
.ccm-kv { display: inline-flex; align-items: center; gap: 8px; }
.ccm-kv-label { color: var(--dsw-alias-label-secondary); font-size: 12px; }

.ccm-sidebtn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 22px;
  padding: 0;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-caption);
  font-size: 13px;
  line-height: 1;
  cursor: pointer;
  transition: background 120ms ease, color 120ms ease;
}
.ccm-sidebtn:hover {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-secondary);
}
.ccm-sidebtn:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 1px;
}

/* ------------------------------------------------------------------ */
/* Keyboard shortcut sheet                                             */
/* ------------------------------------------------------------------ */
.ccm-shortcuts { width: min(560px, 100%); }
.ccm-shortcuts-head-main { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.ccm-shortcuts-title { font-size: 14px; line-height: 20px; font-weight: 500; color: var(--dsw-alias-label-primary); }
.ccm-shortcuts-subtitle { font-size: 11.5px; line-height: 16px; color: var(--dsw-alias-label-tertiary); }
.ccm-shortcuts-body {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px 20px;
  padding: 10px 14px 12px;
  overflow-y: auto;
  scrollbar-width: thin;
}
.ccm-shortcuts-group { display: flex; flex-direction: column; gap: 2px; min-width: 0; padding: 4px 0; }
.ccm-shortcuts-group-title {
  padding: 4px 0 6px;
  color: var(--dsw-alias-label-caption);
  font-size: 11px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
.ccm-shortcut-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 24px;
}
.ccm-shortcut-keys { display: inline-flex; align-items: center; gap: 4px; flex: 0 0 auto; }
.ccm-shortcut-label { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; text-align: right; }

/* ------------------------------------------------------------------ */
/* Sidebar plugin-icon manager (inside the Host's panel More menu)     */
/* ------------------------------------------------------------------ */
.ccm-panelmenu {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 220px;
  max-width: 100%;
  padding: 6px 4px 8px;
  color: var(--dsw-alias-label-primary);
}
.ccm-panelmenu-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  padding: 2px 6px;
}
.ccm-panelmenu-title { font-size: 12px; font-weight: 500; color: var(--dsw-alias-label-primary); }
.ccm-panelmenu-count { font-size: 11px; color: var(--dsw-alias-label-caption); font-variant-numeric: tabular-nums; }
.ccm-panelmenu-bulk { display: flex; gap: 6px; padding: 0 4px; }
.ccm-panelmenu-bulkbtn {
  flex: 1 1 0;
  height: 26px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 7px;
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-secondary);
  font-size: 11.5px;
  cursor: pointer;
  transition: background 120ms ease, color 120ms ease;
}
.ccm-panelmenu-bulkbtn:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}
.ccm-panelmenu-bulkbtn:disabled { opacity: 0.45; cursor: default; }
.ccm-panelmenu-list {
  display: flex;
  flex-direction: column;
  gap: 1px;
  max-height: 240px;
  overflow-y: auto;
  padding: 2px;
  scrollbar-width: thin;
}
.ccm-panelmenu-row { display: flex; align-items: center; gap: 4px; border-radius: 7px; padding: 1px; }
.ccm-panelmenu-row:hover { background: var(--dsw-alias-interactive-bg-hover); }
.ccm-panelmenu-open {
  display: flex;
  align-items: center;
  gap: 7px;
  flex: 1 1 auto;
  min-width: 0;
  height: 27px;
  padding: 0 6px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  text-align: left;
  cursor: pointer;
}
.ccm-panelmenu-dot { flex: 0 0 auto; font-size: 9px; color: var(--dsw-alias-brand-primary); }
.ccm-panelmenu-row.is-hidden .ccm-panelmenu-dot { color: var(--dsw-alias-label-caption); }
.ccm-panelmenu-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ccm-panelmenu-row.is-active .ccm-panelmenu-name { color: var(--dsw-alias-brand-primary); }
.ccm-panelmenu-toggle {
  flex: 0 0 auto;
  height: 22px;
  padding: 0 7px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 999px;
  background: transparent;
  color: var(--dsw-alias-label-caption);
  font-size: 10.5px;
  cursor: pointer;
  transition: color 120ms ease, border-color 120ms ease;
}
.ccm-panelmenu-toggle:hover { color: var(--dsw-alias-label-secondary); border-color: var(--dsw-alias-border-l3); }
.ccm-panelmenu-row.is-hidden .ccm-panelmenu-toggle {
  color: var(--dsw-alias-brand-primary);
  border-color: var(--dsw-alias-brand-primary);
}
.ccm-panelmenu-open:focus-visible,
.ccm-panelmenu-toggle:focus-visible,
.ccm-panelmenu-bulkbtn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.ccm-panelmenu-empty { padding: 8px 6px; font-size: 11.5px; color: var(--dsw-alias-label-caption); }
.ccm-panelmenu-hint { padding: 0 6px; font-size: 10.5px; line-height: 15px; color: var(--dsw-alias-label-caption); }

/* ------------------------------------------------------------------ */
/* Host sidebar: one scrolling column                                  */
/* ------------------------------------------------------------------ */
/* The host sidebar is a fixed-height flex column: its panel list can grow
   past the viewport when many plugin icons are expanded, shrinking the
   workspace/session region instead of scrolling. Keep the normal fill layout,
   give the region a readable floor, and let the whole left column scroll once
   the panel list makes the content taller than the viewport. */
[class*="sidebarCol"] {
  overflow-y: auto !important;
  overflow-x: hidden !important;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.35)) transparent;
}
[class*="sidebarCol"] > div > div:first-child {
  height: 100% !important;
  min-height: 100% !important;
}
[class*="sidebarCol"] [class*="panelList"] { flex: 0 0 auto !important; }
[class*="sidebarCol"] [class*="regionArea"] {
  flex: 1 1 auto !important;
  min-height: 280px !important;
}
[class*="sidebarCol"] [class*="footArea"] { flex: 0 0 auto !important; }
[class*="sidebarCol"]::-webkit-scrollbar { width: 8px; height: 8px; }
[class*="sidebarCol"]::-webkit-scrollbar-track { background: transparent; }
[class*="sidebarCol"]::-webkit-scrollbar-thumb {
  border: 2px solid transparent;
  border-radius: 999px;
  background: var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.35));
  background-clip: padding-box;
}
[class*="sidebarCol"]::-webkit-scrollbar-thumb:hover { background: var(--dsw-alias-label-caption, rgba(127, 127, 127, 0.55)); background-clip: padding-box; }

/* ------------------------------------------------------------------ */
/* Shell de-duplication                                                */
/* ------------------------------------------------------------------ */
/* Each rule is inert until 045-dedupe.js raises its html flag, so
   turning the setting off (or unloading the plugin) restores the Host
   surface exactly as it was, with no stale paint left behind. */
/* The brand row stops being a second New Session door; the version copy
   affordance nested inside it keeps its own pointer target. */
html[data-ccm-dedupe-brand] [data-ccm-brand-quiet] {
  cursor: default !important;
  pointer-events: none !important;
}
html[data-ccm-dedupe-brand] [data-ccm-brand-quiet] [data-copy-version] {
  pointer-events: auto !important;
  cursor: pointer !important;
}
/* The right column reads as the opposite edge: the Host mirrors the shared
   glyph with scaleX(-1), rotating it instead keeps it distinct from the left
   rail toggle at a glance. */
html[data-ccm-dedupe-glyphs] [data-sidebar-right-expand] svg,
html[data-ccm-dedupe-glyphs] [data-sidebar-right-toggle] svg {
  transform: rotate(180deg) !important;
}
/* One pin switch per row: the row's unpin button appears on hover or focus. */
html[data-ccm-dedupe-unpin] [data-ccm-quiet-unpin] {
  opacity: 0;
  transition: opacity 120ms ease;
}
html[data-ccm-dedupe-unpin] [data-ccm-panel-entry]:hover [data-ccm-quiet-unpin],
html[data-ccm-dedupe-unpin] [data-ccm-quiet-unpin]:focus-visible,
html[data-ccm-dedupe-unpin] [data-ccm-quiet-unpin]:focus {
  opacity: 1;
}
@media (prefers-reduced-motion: reduce) {
  html[data-ccm-dedupe-unpin] [data-ccm-quiet-unpin] { transition: none; }
}

/* ------------------------------------------------------------------ */
/* Left rail: every panel on one screen                                */
/* ------------------------------------------------------------------ */
/* The Host stacks one labelled row per panel (32px + 2px). This install
   registers 22 panels, so the rail measured 746px inside a 264px column:
   工作区 and the session list fell below the fold and the whole sidebar had
   to be scrolled to reach a panel. The grid below keeps every panel on one
   screen; the collapsed rail is the Host own design and gets its geometry
   back. Both rules are inert until 046-rail.js raises their html flag. */
html[data-ccm-rail-grid] [class*="panelList"] {
  display: grid !important;
  grid-template-columns: repeat(auto-fill, 36px) !important;
  justify-content: start !important;
  align-content: start !important;
  gap: 4px !important;
}
html[data-ccm-rail-grid] [class*="panelEntry"] {
  width: 36px;
  height: 36px;
  border-inline: 0 !important;
}
html[data-ccm-rail-grid] [class*="panelRow"] {
  width: 36px !important;
  height: 36px !important;
  min-height: 36px !important;
  padding: 0 !important;
  border-inline: 0 !important;
  justify-content: center !important;
}
/* In a 36px cell the wide row prints nothing else: the label, the trailing
   count and the hover unpin button do not fit, and the row title names the
   panel instead. Unpinning keeps one door — the pin switch in the More menu —
   so a stray click cannot fold a panel out of sight. */
html[data-ccm-rail-grid] [class*="panelTitle"],
html[data-ccm-rail-grid] [class*="panelTrailing"],
html[data-ccm-rail-grid] [class*="panelUnpin"],
html[data-ccm-rail-grid] [data-ccm-quiet-unpin] { display: none !important; }
html[data-ccm-rail-grid] [class*="moreAnchor"] {
  display: block !important;
  width: 36px;
  height: 36px;
}
html[data-ccm-rail-grid] [class*="collapsed"] [class*="panelList"] {
  display: flex !important;
  flex-direction: column !important;
  gap: 12px !important;
}

/* The Windows titlebar rail collapses to its menu chip; the Host hides the
   panel list there. Keep that hidden state instead of forcing it back open. */
html[data-windows-titlebar][data-ccm-rail-grid] [class*="collapsed"] [class*="panelList"] {
  display: none !important;
}
/* A folded panel leaves no trace in the rail; the count on the More launcher
   is the only sign that the registry is bigger than the rail. */
html[data-ccm-rail-badge] [data-ccm-rail-more] { position: relative; }
html[data-ccm-rail-badge] [data-ccm-rail-hidden]::after {
  content: attr(data-ccm-rail-hidden);
  position: absolute;
  top: 1px;
  right: 1px;
  min-width: 14px;
  height: 14px;
  padding: 0 3px;
  box-sizing: border-box;
  border-radius: 999px;
  background: var(--dsw-alias-brand-primary);
  color: var(--dsw-alias-label-on-brand, #fff);
  font-size: 10px;
  line-height: 14px;
  font-variant-numeric: tabular-nums;
  text-align: center;
  pointer-events: none;
}

/* ------------------------------------------------------------------ */
/* Session list on a time axis                                         */
/* ------------------------------------------------------------------ */
/* In the Host's flat, newest-first list each row carries its relative time
   but no section: the same 160 Sessions sit in one column, pinned first, and
   read as a single undifferentiated pile. ChatGPT splits that pile by day, so
   this install captions the first row of each section. 047-timeline.js stamps
   the rows; the caption is a pseudo-element, so the list keeps its own DOM and
   React keeps ownership of every node. */
/* Keep the caption outside both the HoverCard and the 32px clickable row.
   A shared list parent uses the same geometry directly on its row. */
[data-sidebar-list-area] [data-ccm-tl-head] {
  position: relative;
  margin-top: 24px;
}
[data-sidebar-list-area] [data-ccm-tl-head]:first-child {
  margin-top: 22px;
}
[data-ccm-tl-head]:not([data-ccm-tl-self][class*="dropBefore"])::before {
  content: attr(data-ccm-tl-label);
  position: absolute;
  top: -20px;
  inset-inline: var(--dsh-sidebar-row-padding, 12px);
  height: 18px;
  line-height: 18px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.02em;
  color: var(--dsw-alias-label-tertiary);
  pointer-events: none;
}
[data-ccm-tl-head][data-ccm-tl-self]:not([class*="dropBefore"])::before {
  inset-inline-start: calc(var(--dsh-sidebar-row-padding, 12px) - var(--dsh-sidebar-paint-inset, 0px));
}

/* ------------------------------------------------------------------ */
/* Motion                                                              */
/* ------------------------------------------------------------------ */
@keyframes ccm-fade-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes ccm-pop-in {
  from { opacity: 0; transform: translateY(-6px) scale(0.985); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}
.ccm-pulse-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: var(--dsw-alias-brand-primary);
  animation: ccm-pulse 1.6s ease-in-out infinite;
}
@keyframes ccm-pulse {
  0%, 100% { opacity: 0.35; transform: scale(0.85); }
  50% { opacity: 1; transform: scale(1); }
}
.ccm-no-motion .ccm-glyph,
.ccm-no-motion .ccm-pulse-dot,
.ccm-no-motion .ccm-runbar,
.ccm-no-motion .ccm-palette,
.ccm-no-motion .ccm-palette-backdrop,
.ccm-no-motion .ccm-turn-footer { animation: none !important; }
.ccm-no-motion .ccm-switch::after,
.ccm-no-motion .ccm-palette-item,
.ccm-no-motion .ccm-chip,
.ccm-no-motion .ccm-meta-interrupt { transition: none !important; }

@media (prefers-reduced-motion: reduce) {
  .ccm-glyph,
  .ccm-pulse-dot,
  .ccm-runbar,
  .ccm-palette,
  .ccm-palette-backdrop,
  .ccm-turn-footer { animation: none !important; }
  .ccm-switch::after,
  .ccm-palette-item,
  .ccm-chip,
  .ccm-meta-interrupt { transition: none !important; }
}

@media (max-width: 640px) {
  .ccm-palette-backdrop { padding: 8vh 10px 10px; }
  .ccm-runbar-hints { display: none; }
  .ccm-settings-row { flex-direction: column; gap: 8px; }
  .ccm-settings-row-control { align-self: flex-start; }
}

@media (max-width: 560px) {
  .ccm-shortcuts-body { grid-template-columns: 1fr; }
}
`
