import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { formatComboLabel, KEYBIND_DEFINITIONS } from '../data/keybinds';
import { BUILTIN_THEMES } from '../data/themes';
import type { KeybindAction, KeybindMap, TerminalTheme } from '../types/terminal';

interface CommandPaletteProps {
  theme: TerminalTheme;
  keybinds: KeybindMap;
  onRunAction: (action: KeybindAction) => void;
  onSelectTheme: (themeId: string) => void;
  onClose: () => void;
}

interface PaletteItem {
  id: string;
  label: string;
  category: string;
  shortcut?: string;
  execute: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  theme,
  keybinds,
  onRunAction,
  onSelectTheme,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const allItems = useMemo<PaletteItem[]>(() => {
    const actionItems: PaletteItem[] = KEYBIND_DEFINITIONS.map((def) => ({
      id: `action-${def.action}`,
      label: def.label,
      category: def.category,
      shortcut: formatComboLabel(keybinds[def.action]),
      execute: () => onRunAction(def.action),
    }));

    const themeItems: PaletteItem[] = BUILTIN_THEMES.map((t) => ({
      id: `theme-${t.id}`,
      label: `Theme: ${t.name}`,
      category: 'Appearance',
      execute: () => onSelectTheme(t.id),
    }));

    return [...actionItems, ...themeItems];
  }, [keybinds, onRunAction, onSelectTheme]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems;
    return allItems.filter(
      (item) =>
        item.label.toLowerCase().includes(q) || item.category.toLowerCase().includes(q)
    );
  }, [allItems, query]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIdx((i) => (filtered.length ? (i + 1) % filtered.length : 0));
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIdx((i) => (filtered.length ? (i - 1 + filtered.length) % filtered.length : 0));
      return;
    }
    if (e.key === 'Enter' && filtered[selectedIdx]) {
      e.preventDefault();
      filtered[selectedIdx].execute();
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 pt-[12vh] px-4 backdrop-blur-[2px] font-ui"
      onMouseDown={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-xl shadow-2xl"
        style={{
          backgroundColor: theme.surface,
          border: `1px solid ${theme.border}`,
          color: theme.foreground,
        }}
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div
          className="flex items-center gap-2.5 px-4 py-3"
          style={{ borderBottom: `1px solid ${theme.border}` }}
        >
          <Search className="h-4 w-4 shrink-0" style={{ color: theme.muted }} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Run a terminal action or switch theme..."
            aria-label="Command palette search"
            className="w-full bg-transparent text-sm outline-none placeholder:opacity-60"
            style={{ color: theme.foreground }}
          />
        </div>

        <div className="nexshell-scroll max-h-80 overflow-y-auto py-1.5">
          {filtered.length === 0 ? (
            <div className="px-4 py-6 text-center text-xs" style={{ color: theme.muted }}>
              No matching commands found.
            </div>
          ) : (
            filtered.map((item, idx) => {
              const active = idx === selectedIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setSelectedIdx(idx)}
                  onClick={() => {
                    item.execute();
                    onClose();
                  }}
                  className="flex w-full items-center justify-between gap-4 px-4 py-2 text-left text-xs transition-colors"
                  style={{
                    backgroundColor: active ? theme.surfaceAlt : 'transparent',
                    color: active ? theme.foreground : theme.muted,
                  }}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="truncate font-medium" style={{ color: theme.foreground }}>
                      {item.label}
                    </span>
                    <span aria-hidden="true" style={{ color: theme.muted }}>
                      ·
                    </span>
                    <span className="shrink-0 text-[11px]" style={{ color: theme.muted }}>
                      {item.category}
                    </span>
                  </div>
                  {item.shortcut && (
                    <span
                      className="shrink-0 font-mono text-[11px]"
                      style={{ color: active ? theme.accent : theme.muted }}
                    >
                      {item.shortcut}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
