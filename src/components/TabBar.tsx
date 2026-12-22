import React, { useState } from 'react';
import {
  Columns2,
  Command,
  Plus,
  Rows2,
  Search,
  Settings,
  X,
} from 'lucide-react';
import { hexToRgba } from '../data/themes';
import { getAllPaneIds } from '../engine/paneTree';
import { displayPath } from '../engine/vfs';
import type {
  PaneState,
  SplitDirection,
  TabState,
  TerminalSettings,
  TerminalTheme,
} from '../types/terminal';

interface TabBarProps {
  tabs: TabState[];
  activeTabId: string;
  panes: Record<string, PaneState>;
  theme: TerminalTheme;
  settings: TerminalSettings;
  settingsOpen: boolean;
  searchOpen: boolean;
  onSelectTab: (tabId: string) => void;
  onNewTab: () => void;
  onCloseTab: (tabId: string) => void;
  onRenameTab: (tabId: string, title: string) => void;
  onSplitActive: (direction: SplitDirection) => void;
  onToggleSearch: () => void;
  onOpenCommandPalette: () => void;
  onToggleSettings: () => void;
}

export const TabBar: React.FC<TabBarProps> = ({
  tabs,
  activeTabId,
  panes,
  theme,
  settings,
  settingsOpen,
  searchOpen,
  onSelectTab,
  onNewTab,
  onCloseTab,
  onRenameTab,
  onSplitActive,
  onToggleSearch,
  onOpenCommandPalette,
  onToggleSettings,
}) => {
  const [editingTabId, setEditingTabId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');

  const getTabDisplayName = (tab: TabState): string => {
    if (tab.customTitle) return tab.customTitle;
    const activePane = panes[tab.activePaneId];
    if (!activePane) return 'bash';
    const short = displayPath(activePane.cwd, activePane.env.HOME ?? '/home/user');
    return short === '~' ? '~' : short.split('/').filter(Boolean).pop() ?? '/';
  };

  const commitRename = (tabId: string) => {
    onRenameTab(tabId, draftTitle.trim());
    setEditingTabId(null);
  };

  const isDark = theme.variant === 'dark';

  return (
    <header
      className="flex h-9 w-full shrink-0 items-center justify-between gap-3 px-3 select-none font-ui"
      style={{
        backgroundColor: hexToRgba(theme.surface, isDark ? 0.82 : 0.94),
        backdropFilter: settings.opacity < 0.99 ? `blur(${settings.blurPx}px)` : undefined,
        borderBottom: `1px solid ${hexToRgba(theme.border, 0.9)}`,
        color: theme.foreground,
      }}
    >
        {/* Left: Compact Brand Wordmark + Floating Tabs */}
        <div className="flex min-w-0 flex-1 items-center gap-2.5 overflow-hidden">
          <span
            className="shrink-0 whitespace-nowrap pl-1 text-[12.5px] font-semibold tracking-tight"
            style={{ color: theme.foreground }}
          >
            NexShell
          </span>

          <div
            className="h-3.5 w-px shrink-0"
            style={{ backgroundColor: theme.border }}
            aria-hidden="true"
          />

          <div className="nexshell-scroll flex min-w-0 items-center gap-1 overflow-x-auto">
            {tabs.map((tab, idx) => {
              const isActive = tab.id === activeTabId;
              const paneCount = getAllPaneIds(tab.root).length;
              const label = getTabDisplayName(tab);

              return (
                <div
                  key={tab.id}
                  onClick={() => onSelectTab(tab.id)}
                  onDoubleClick={() => {
                    setEditingTabId(tab.id);
                    setDraftTitle(label);
                  }}
                  onMouseDown={(e) => {
                    if (e.button === 1 && tabs.length > 1) {
                      e.preventDefault();
                      onCloseTab(tab.id);
                    }
                  }}
                  className="group flex h-6 max-w-[180px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-[11.5px] transition-colors"
                  style={{
                    backgroundColor: isActive
                      ? hexToRgba(theme.background, isDark ? 0.75 : 0.92)
                      : 'transparent',
                    color: isActive ? theme.foreground : theme.muted,
                    boxShadow: isActive ? `inset 0 0 0 1px ${theme.border}` : undefined,
                  }}
                >
                  <span
                    className="font-mono text-[10.5px] tabular-nums"
                    style={{ color: isActive ? theme.accent : theme.muted }}
                  >
                    {idx + 1}
                  </span>

                  {editingTabId === tab.id ? (
                    <input
                      autoFocus
                      type="text"
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      onBlur={() => commitRename(tab.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitRename(tab.id);
                        if (e.key === 'Escape') setEditingTabId(null);
                      }}
                      onClick={(e) => e.stopPropagation()}
                      className="w-20 bg-transparent text-[11.5px] outline-none"
                      style={{ color: theme.foreground }}
                    />
                  ) : (
                    <span className="truncate whitespace-nowrap font-medium">
                      {label}
                      {paneCount > 1 ? ` · ${paneCount}` : ''}
                    </span>
                  )}

                  {tabs.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onCloseTab(tab.id);
                      }}
                      title="Close tab"
                      aria-label={`Close tab ${label}`}
                      className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded transition-opacity hover:bg-white/10 ${
                        isActive ? 'opacity-65 hover:opacity-100' : 'opacity-0 group-hover:opacity-65'
                      }`}
                    >
                      <X className="h-2.5 w-2.5" />
                    </button>
                  )}
                </div>
              );
            })}

            <button
              type="button"
              onClick={onNewTab}
              title="New Tab (Ctrl+Shift+T)"
              aria-label="New Tab"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-white/10"
              style={{ color: theme.muted }}
            >
              <Plus className="h-3 w-3" />
            </button>
          </div>
        </div>

        {/* Right: Compact Single-Line Actions */}
        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={() => onSplitActive('vertical')}
            title="Split Right (Ctrl+Shift+D)"
            aria-label="Split pane right"
            className="flex h-6 w-6 items-center justify-center rounded-md transition-colors hover:bg-white/10"
            style={{ color: theme.muted }}
          >
            <Columns2 className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onSplitActive('horizontal')}
            title="Split Down (Ctrl+Shift+E)"
            aria-label="Split pane down"
            className="flex h-6 w-6 items-center justify-center rounded-md transition-colors hover:bg-white/10"
            style={{ color: theme.muted }}
          >
            <Rows2 className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onToggleSearch}
            title="Find in Scrollback (Ctrl+Shift+F)"
            aria-label="Find in scrollback"
            className="flex h-6 w-6 items-center justify-center rounded-md transition-colors hover:bg-white/10"
            style={{
              color: searchOpen ? theme.accent : theme.muted,
              backgroundColor: searchOpen ? theme.surfaceAlt : undefined,
            }}
          >
            <Search className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onOpenCommandPalette}
            title="Command Palette (Ctrl+Shift+P)"
            aria-label="Command palette"
            className="flex h-6 w-6 items-center justify-center rounded-md transition-colors hover:bg-white/10"
            style={{ color: theme.muted }}
          >
            <Command className="h-3.5 w-3.5" />
          </button>

          <div
            className="mx-1 h-3.5 w-px shrink-0"
            style={{ backgroundColor: theme.border }}
            aria-hidden="true"
          />

          <button
            type="button"
            onClick={onToggleSettings}
            title="Settings (Ctrl+Shift+,)"
            aria-label="Settings"
            className="flex h-6 items-center gap-1 whitespace-nowrap shrink-0 rounded-md px-2 text-[11.5px] font-medium transition-colors hover:bg-white/10"
            style={{
              color: settingsOpen ? theme.foreground : theme.muted,
              backgroundColor: settingsOpen ? theme.surfaceAlt : undefined,
            }}
          >
            <Settings className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Settings</span>
          </button>
        </div>
      </header>
  );
};
