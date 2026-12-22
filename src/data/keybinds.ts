import type { KeybindAction, KeybindDefinition, KeybindMap } from '../types/terminal';

export const KEYBIND_DEFINITIONS: KeybindDefinition[] = [
  { action: 'newTab', label: 'New Tab', category: 'Tabs', defaultCombo: 'Ctrl+Shift+T' },
  { action: 'closeTab', label: 'Close Active Tab', category: 'Tabs', defaultCombo: 'Ctrl+Shift+W' },
  { action: 'nextTab', label: 'Next Tab', category: 'Tabs', defaultCombo: 'Ctrl+Tab' },
  { action: 'prevTab', label: 'Previous Tab', category: 'Tabs', defaultCombo: 'Ctrl+Shift+Tab' },

  { action: 'splitVertical', label: 'Split Pane Right', category: 'Split Panes', defaultCombo: 'Ctrl+Shift+D' },
  { action: 'splitHorizontal', label: 'Split Pane Down', category: 'Split Panes', defaultCombo: 'Ctrl+Shift+E' },
  { action: 'closePane', label: 'Close Active Pane', category: 'Split Panes', defaultCombo: 'Ctrl+Shift+X' },
  { action: 'focusNextPane', label: 'Focus Next Pane', category: 'Split Panes', defaultCombo: 'Alt+ArrowRight' },
  { action: 'focusPrevPane', label: 'Focus Previous Pane', category: 'Split Panes', defaultCombo: 'Alt+ArrowLeft' },
  { action: 'toggleZoomPane', label: 'Zoom / Unzoom Pane', category: 'Split Panes', defaultCombo: 'Ctrl+Shift+Z' },

  { action: 'searchScrollback', label: 'Find in Scrollback', category: 'Terminal', defaultCombo: 'Ctrl+Shift+F' },
  { action: 'clearTerminal', label: 'Clear Scrollback', category: 'Terminal', defaultCombo: 'Ctrl+Shift+L' },
  { action: 'copySelection', label: 'Copy Selection', category: 'Terminal', defaultCombo: 'Ctrl+Shift+C' },
  { action: 'pasteClipboard', label: 'Paste Clipboard', category: 'Terminal', defaultCombo: 'Ctrl+Shift+V' },
  { action: 'fontIncrease', label: 'Increase Font Size', category: 'Terminal', defaultCombo: 'Ctrl+=' },
  { action: 'fontDecrease', label: 'Decrease Font Size', category: 'Terminal', defaultCombo: 'Ctrl+-' },
  { action: 'fontReset', label: 'Reset Font Size', category: 'Terminal', defaultCombo: 'Ctrl+0' },

  { action: 'commandPalette', label: 'Command Palette', category: 'Workspace', defaultCombo: 'Ctrl+Shift+P' },
  { action: 'openThemes', label: 'Appearance & Themes', category: 'Workspace', defaultCombo: 'Ctrl+Shift+,' },
  { action: 'openKeybinds', label: 'Keybind Manager', category: 'Workspace', defaultCombo: 'Ctrl+Shift+K' },
];

export const DEFAULT_KEYBINDS: KeybindMap = KEYBIND_DEFINITIONS.reduce((acc, def) => {
  acc[def.action] = def.defaultCombo;
  return acc;
}, {} as KeybindMap);

function normalizeKeyName(key: string): string {
  if (key === ' ') return 'Space';
  if (key === '+') return '=';
  if (key === '_') return '-';
  if (key === '<') return ',';
  if (key === '>') return '.';
  if (key.length === 1) return key.toUpperCase();
  return key;
}

export function eventToCombo(e: KeyboardEvent): string | null {
  const ignored = ['Control', 'Shift', 'Alt', 'Meta'];
  if (ignored.includes(e.key)) return null;

  const parts: string[] = [];
  if (e.ctrlKey || e.metaKey) parts.push('Ctrl');
  if (e.altKey) parts.push('Alt');
  if (e.shiftKey) parts.push('Shift');

  parts.push(normalizeKeyName(e.key));
  return parts.join('+');
}

export function matchesCombo(e: KeyboardEvent, combo: string): boolean {
  if (!combo) return false;
  const parts = combo.split('+');
  const expectedKey = parts[parts.length - 1];
  const needCtrl = parts.includes('Ctrl');
  const needAlt = parts.includes('Alt');
  const needShift = parts.includes('Shift');

  const hasCtrl = e.ctrlKey || e.metaKey;
  if (hasCtrl !== needCtrl) return false;
  if (e.altKey !== needAlt) return false;
  if (e.shiftKey !== needShift) return false;

  const actualKey = normalizeKeyName(e.key);
  return actualKey.toLowerCase() === expectedKey.toLowerCase();
}

export function formatComboLabel(combo: string): string {
  return combo
    .replace('ArrowRight', 'Right')
    .replace('ArrowLeft', 'Left')
    .replace('ArrowUp', 'Up')
    .replace('ArrowDown', 'Down');
}

export function findMatchingAction(e: KeyboardEvent, keybinds: KeybindMap): KeybindAction | null {
  for (const def of KEYBIND_DEFINITIONS) {
    const combo = keybinds[def.action];
    if (matchesCombo(e, combo)) {
      return def.action;
    }
  }
  return null;
}
