import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CommandPalette } from './components/CommandPalette';
import { SearchBar } from './components/SearchBar';
import { SettingsDrawer, type SettingsTab } from './components/SettingsDrawer';
import { SplitPaneContainer } from './components/SplitPaneContainer';
import { TabBar } from './components/TabBar';
import { generateNexShellToml } from './data/nexshellConfig';
import { DEFAULT_KEYBINDS, findMatchingAction } from './data/keybinds';
import { DEFAULT_SETTINGS, hexToRgba, resolveTheme } from './data/themes';
import {
  getAdjacentPaneId,
  getAllPaneIds,
  removePaneNode,
  splitPaneNode,
  updateSplitRatio,
} from './engine/paneTree';
import { executeCommandLine } from './engine/shell';
import { cloneVfs, createInitialVfs, displayPath, writeFileInVfs } from './engine/vfs';
import type {
  AnsiColorKey,
  CommandBlock,
  KeybindAction,
  KeybindMap,
  PaneState,
  SplitDirection,
  TabState,
  TerminalSettings,
  VirtualDir,
} from './types/terminal';

const STORAGE_SETTINGS_KEY = 'nexshell.settings.v1';
const STORAGE_KEYBINDS_KEY = 'nexshell.keybinds.v1';
const BACKDROP_URL = '/src/assets/images/wayland_backdrop_1797928563090.jpg';

function formatClock(date = new Date()): string {
  return date.toTimeString().slice(0, 5);
}

function loadStoredSettings(): TerminalSettings {
  try {
    const raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadStoredKeybinds(): KeybindMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEYBINDS_KEY);
    if (!raw) return DEFAULT_KEYBINDS;
    return { ...DEFAULT_KEYBINDS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_KEYBINDS;
  }
}

function createBaseEnv(cwd: string): Record<string, string> {
  return {
    USER: 'user',
    HOME: '/home/user',
    PWD: cwd,
    SHELL: '/bin/bash',
    TERM: 'xterm-256color',
    COLORTERM: 'truecolor',
    WAYLAND_DISPLAY: 'wayland-1',
    XDG_SESSION_TYPE: 'wayland',
    EDITOR: 'nvim',
  };
}

function createBaseAliases(): Record<string, string> {
  return {
    ll: 'ls -la',
    la: 'ls -a',
    gs: 'git status',
    cb: 'cargo build --release',
  };
}

function createEmptyPane(
  id: string,
  cwd = '/home/user/projects/nexshell',
  blocks: CommandBlock[] = []
): PaneState {
  return {
    id,
    cwd,
    blocks,
    history: ['fastfetch', 'wayland-info', 'git status', 'cargo check'],
    env: createBaseEnv(cwd),
    aliases: createBaseAliases(),
    lastExitCode: 0,
    processName: 'bash',
    bellCount: 0,
  };
}

let blockCounter = 10;

export default function App() {
  const [settings, setSettings] = useState<TerminalSettings>(loadStoredSettings);
  const [keybinds, setKeybinds] = useState<KeybindMap>(loadStoredKeybinds);
  const theme = useMemo(() => resolveTheme(settings), [settings]);

  const [vfs, setVfs] = useState<VirtualDir>(() => {
    const initSettings = loadStoredSettings();
    return createInitialVfs(
      generateNexShellToml(resolveTheme(initSettings), initSettings, loadStoredKeybinds())
    );
  });

  const paneCounterRef = useRef(4);
  const splitCounterRef = useRef(2);
  const tabCounterRef = useRef(3);

  const [panes, setPanes] = useState<Record<string, PaneState>>(() => {
    const initSettings = loadStoredSettings();
    const initTheme = resolveTheme(initSettings);
    const initVfs = createInitialVfs(
      generateNexShellToml(initTheme, initSettings, loadStoredKeybinds())
    );

    const p1Base = createEmptyPane('pane-1', '/home/user/projects/nexshell');
    const fetchRes = executeCommandLine('fastfetch', p1Base, initVfs, initTheme, initSettings);
    const lsRes = executeCommandLine('ls -la', p1Base, initVfs, initTheme, initSettings);

    const p1: PaneState = {
      ...p1Base,
      blocks: [
        {
          id: 'blk-init-1',
          command: 'fastfetch',
          cwd: '~/projects/nexshell',
          timestamp: '00:54',
          lines: fetchRes.lines,
          exitCode: 0,
          durationMs: 14,
        },
        {
          id: 'blk-init-2',
          command: 'ls -la',
          cwd: '~/projects/nexshell',
          timestamp: '00:55',
          lines: lsRes.lines,
          exitCode: 0,
          durationMs: 4,
        },
      ],
    };

    const p2Base = createEmptyPane('pane-2', '/home/user/projects/nexshell');
    const gitRes = executeCommandLine('git status', p2Base, initVfs, initTheme, initSettings);
    const cargoRes = executeCommandLine('cargo check', p2Base, initVfs, initTheme, initSettings);

    const p2: PaneState = {
      ...p2Base,
      blocks: [
        {
          id: 'blk-init-3',
          command: 'git status',
          cwd: '~/projects/nexshell',
          timestamp: '00:54',
          lines: gitRes.lines,
          exitCode: 0,
          durationMs: 9,
        },
        {
          id: 'blk-init-4',
          command: 'cargo check',
          cwd: '~/projects/nexshell',
          timestamp: '00:55',
          lines: cargoRes.lines,
          exitCode: 0,
          durationMs: 280,
        },
      ],
    };

    const p3Base = createEmptyPane('pane-3', '/var/log');
    const wlRes = executeCommandLine('wayland-info', p3Base, initVfs, initTheme, initSettings);
    const p3: PaneState = {
      ...p3Base,
      blocks: [
        {
          id: 'blk-init-5',
          command: 'wayland-info',
          cwd: '/var/log',
          timestamp: '00:53',
          lines: wlRes.lines,
          exitCode: 0,
          durationMs: 6,
        },
      ],
    };

    return { 'pane-1': p1, 'pane-2': p2, 'pane-3': p3 };
  });

  const [tabs, setTabs] = useState<TabState[]>([
    {
      id: 'tab-1',
      customTitle: 'nexshell',
      root: {
        type: 'split',
        id: 'split-1',
        direction: 'vertical',
        ratio: 0.56,
        first: { type: 'leaf', paneId: 'pane-1' },
        second: { type: 'leaf', paneId: 'pane-2' },
      },
      activePaneId: 'pane-1',
      zoomedPaneId: null,
    },
    {
      id: 'tab-2',
      customTitle: 'wayland',
      root: { type: 'leaf', paneId: 'pane-3' },
      activePaneId: 'pane-3',
      zoomedPaneId: null,
    },
  ]);

  const [activeTabId, setActiveTabId] = useState<string>('tab-1');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('themes');
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchCaseSensitive, setSearchCaseSensitive] = useState(false);
  const [searchRegex, setSearchRegex] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 1700);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme.variant === 'dark');
  }, [theme.variant]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage quota errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYBINDS_KEY, JSON.stringify(keybinds));
    } catch {
      // ignore
    }
  }, [keybinds]);

  useEffect(() => {
    const nextToml = generateNexShellToml(theme, settings, keybinds);
    setVfs((prev) => {
      const cloned = cloneVfs(prev);
      writeFileInVfs(cloned, '/home/user/.config/nexshell/nexshell.toml', nextToml, false);
      return cloned;
    });
  }, [theme, settings, keybinds]);

  const activeTab = useMemo(
    () => tabs.find((t) => t.id === activeTabId) ?? tabs[0],
    [tabs, activeTabId]
  );

  const activePaneIds = useMemo(() => getAllPaneIds(activeTab.root), [activeTab.root]);

  const searchMatchCount = useMemo(() => {
    if (!searchOpen || !searchQuery.trim()) return 0;
    let matcher: RegExp;
    try {
      const pat = searchRegex
        ? searchQuery
        : searchQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      matcher = new RegExp(pat, searchCaseSensitive ? 'g' : 'gi');
    } catch {
      return 0;
    }

    let count = 0;
    for (const pid of activePaneIds) {
      const pane = panes[pid];
      if (!pane) continue;
      for (const blk of pane.blocks) {
        const cmdMatches = blk.command.match(matcher);
        if (cmdMatches) count += cmdMatches.length;
        for (const line of blk.lines) {
          const text = line.segments.map((s) => s.text).join('');
          const m = text.match(matcher);
          if (m) count += m.length;
        }
      }
    }
    return count;
  }, [searchOpen, searchQuery, searchCaseSensitive, searchRegex, activePaneIds, panes]);

  const handleNewTab = useCallback(() => {
    const newPaneId = `pane-${paneCounterRef.current++}`;
    const newTabId = `tab-${tabCounterRef.current++}`;
    const currentCwd = panes[activeTab.activePaneId]?.cwd ?? '/home/user';

    setPanes((prev) => ({
      ...prev,
      [newPaneId]: createEmptyPane(newPaneId, currentCwd),
    }));
    setTabs((prev) => [
      ...prev,
      {
        id: newTabId,
        customTitle: null,
        root: { type: 'leaf', paneId: newPaneId },
        activePaneId: newPaneId,
        zoomedPaneId: null,
      },
    ]);
    setActiveTabId(newTabId);
  }, [activeTab.activePaneId, panes]);

  const handleCloseTab = useCallback(
    (tabId: string) => {
      if (tabs.length <= 1) return;
      const targetTab = tabs.find((t) => t.id === tabId);
      if (!targetTab) return;
      const toDelete = getAllPaneIds(targetTab.root);
      const nextTabs = tabs.filter((t) => t.id !== tabId);
      setTabs(nextTabs);
      setPanes((prev) => {
        const next = { ...prev };
        toDelete.forEach((id) => delete next[id]);
        return next;
      });
      if (activeTabId === tabId) {
        setActiveTabId(nextTabs[Math.max(0, nextTabs.length - 1)].id);
      }
    },
    [tabs, activeTabId]
  );

  const handleCycleTab = useCallback(
    (delta: 1 | -1) => {
      if (tabs.length <= 1) return;
      const idx = tabs.findIndex((t) => t.id === activeTabId);
      const nextIdx = (idx + delta + tabs.length) % tabs.length;
      setActiveTabId(tabs[nextIdx].id);
    },
    [tabs, activeTabId]
  );

  const handleRenameTab = useCallback((tabId: string, title: string) => {
    setTabs((prev) =>
      prev.map((t) => (t.id === tabId ? { ...t, customTitle: title || null } : t))
    );
  }, []);

  const handleSplitPane = useCallback(
    (targetPaneId: string, direction: SplitDirection) => {
      const newPaneId = `pane-${paneCounterRef.current++}`;
      const splitId = `split-${splitCounterRef.current++}`;
      const sourceCwd = panes[targetPaneId]?.cwd ?? '/home/user/projects/nexshell';

      setPanes((prev) => ({
        ...prev,
        [newPaneId]: createEmptyPane(newPaneId, sourceCwd),
      }));

      setTabs((prev) =>
        prev.map((tab) => {
          if (tab.id !== activeTab.id) return tab;
          return {
            ...tab,
            root: splitPaneNode(tab.root, targetPaneId, newPaneId, direction, splitId),
            activePaneId: newPaneId,
            zoomedPaneId: null,
          };
        })
      );
    },
    [activeTab.id, panes]
  );

  const handleClosePane = useCallback(
    (targetPaneId: string) => {
      const remainingNode = removePaneNode(activeTab.root, targetPaneId);
      if (!remainingNode) {
        if (tabs.length > 1) {
          handleCloseTab(activeTab.id);
        } else {
          setPanes((prev) => ({
            ...prev,
            [targetPaneId]: createEmptyPane(targetPaneId, '/home/user'),
          }));
        }
        return;
      }

      const remainingIds = getAllPaneIds(remainingNode);
      setTabs((prev) =>
        prev.map((tab) =>
          tab.id === activeTab.id
            ? {
                ...tab,
                root: remainingNode,
                activePaneId: remainingIds.includes(tab.activePaneId)
                  ? tab.activePaneId
                  : remainingIds[0],
                zoomedPaneId: tab.zoomedPaneId === targetPaneId ? null : tab.zoomedPaneId,
              }
            : tab
        )
      );
      setPanes((prev) => {
        const next = { ...prev };
        delete next[targetPaneId];
        return next;
      });
    },
    [activeTab, tabs.length, handleCloseTab]
  );

  const handleFocusPane = useCallback(
    (paneId: string) => {
      setTabs((prev) =>
        prev.map((tab) => (tab.id === activeTab.id ? { ...tab, activePaneId: paneId } : tab))
      );
    },
    [activeTab.id]
  );

  const handleFocusAdjacentPane = useCallback(
    (delta: 1 | -1) => {
      const nextId = getAdjacentPaneId(activeTab.root, activeTab.activePaneId, delta);
      handleFocusPane(nextId);
    },
    [activeTab.root, activeTab.activePaneId, handleFocusPane]
  );

  const handleToggleZoomPane = useCallback(
    (paneId: string) => {
      setTabs((prev) =>
        prev.map((tab) =>
          tab.id === activeTab.id
            ? { ...tab, zoomedPaneId: tab.zoomedPaneId === paneId ? null : paneId }
            : tab
        )
      );
    },
    [activeTab.id]
  );

  const handleResizeSplit = useCallback(
    (splitId: string, ratio: number) => {
      setTabs((prev) =>
        prev.map((tab) =>
          tab.id === activeTab.id ? { ...tab, root: updateSplitRatio(tab.root, splitId, ratio) } : tab
        )
      );
    },
    [activeTab.id]
  );

  const handleClearPane = useCallback((paneId: string) => {
    setPanes((prev) => {
      const pane = prev[paneId];
      if (!pane) return prev;
      return { ...prev, [paneId]: { ...pane, blocks: [] } };
    });
  }, []);

  const handleToggleCollapseBlock = useCallback((paneId: string, blockId: string) => {
    setPanes((prev) => {
      const pane = prev[paneId];
      if (!pane) return prev;
      return {
        ...prev,
        [paneId]: {
          ...pane,
          blocks: pane.blocks.map((b) =>
            b.id === blockId ? { ...b, collapsed: !b.collapsed } : b
          ),
        },
      };
    });
  }, []);

  const handleExecuteInPane = useCallback(
    (paneId: string, rawCommand: string) => {
      const pane = panes[paneId];
      if (!pane) return;

      const shortCwd = displayPath(pane.cwd, pane.env.HOME ?? '/home/user');
      const timestamp = formatClock();

      if (rawCommand.endsWith('^C__INTERRUPT__')) {
        const displayCmd = rawCommand.replace('^C__INTERRUPT__', '');
        const interruptedBlock: CommandBlock = {
          id: `blk-${Date.now()}-${blockCounter++}`,
          command: displayCmd,
          cwd: shortCwd,
          timestamp,
          lines: [],
          exitCode: 130,
          durationMs: 1,
          interrupted: true,
        };
        setPanes((prev) => ({
          ...prev,
          [paneId]: {
            ...prev[paneId],
            blocks: [...prev[paneId].blocks, interruptedBlock],
            lastExitCode: 130,
          },
        }));
        return;
      }

      const start = performance.now();
      const result = executeCommandLine(rawCommand, pane, vfs, theme, settings);
      const durationMs = Math.max(1, Math.round(performance.now() - start + 3));
      setVfs(result.vfs);

      let cleared = false;
      let shouldExit = false;
      let triggeredBell = false;

      for (const effect of result.effects) {
        if (effect.type === 'clear') cleared = true;
        if (effect.type === 'exitPane') shouldExit = true;
        if (effect.type === 'bell') triggeredBell = true;
        if (effect.type === 'setTheme' && effect.themeId) {
          setSettings((prev) => ({ ...prev, themeId: effect.themeId!, customColors: {} }));
          showToast('Theme switched');
        }
        if (effect.type === 'splitPane' && effect.direction) {
          handleSplitPane(paneId, effect.direction);
        }
        if (effect.type === 'newTab') {
          handleNewTab();
        }
        if (effect.type === 'renameTab' && effect.title) {
          handleRenameTab(activeTab.id, effect.title);
        }
        if (effect.type === 'openDrawer' && effect.drawer) {
          setSettingsTab(effect.drawer);
          setSettingsOpen(true);
        }
      }

      if (shouldExit) {
        handleClosePane(paneId);
        return;
      }

      const nextBlock: CommandBlock = {
        id: `blk-${Date.now()}-${blockCounter++}`,
        command: rawCommand,
        cwd: shortCwd,
        timestamp,
        lines: result.lines,
        exitCode: result.exitCode,
        durationMs,
      };

      setPanes((prev) => {
        const curr = prev[paneId];
        if (!curr) return prev;
        const nextHistory =
          rawCommand.trim().length > 0 && curr.history[curr.history.length - 1] !== rawCommand.trim()
            ? [...curr.history, rawCommand.trim()]
            : curr.history;

        const nextBlocks = cleared ? [] : [...curr.blocks, nextBlock];

        return {
          ...prev,
          [paneId]: {
            ...curr,
            cwd: result.cwd,
            env: result.env,
            aliases: result.aliases,
            lastExitCode: result.exitCode,
            history: nextHistory,
            blocks: nextBlocks,
            bellCount: triggeredBell ? curr.bellCount + 1 : curr.bellCount,
          },
        };
      });
    },
    [
      panes,
      vfs,
      theme,
      settings,
      activeTab.id,
      handleSplitPane,
      handleNewTab,
      handleRenameTab,
      handleClosePane,
      showToast,
    ]
  );

  const handleUpdateSettings = useCallback((patch: Partial<TerminalSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleUpdateCustomColor = useCallback(
    (key: 'background' | 'surface' | 'foreground' | 'accent' | 'cursor', value: string) => {
      setSettings((prev) => ({
        ...prev,
        customColors: { ...prev.customColors, [key]: value },
      }));
    },
    []
  );

  const handleUpdateAnsiColor = useCallback((key: AnsiColorKey, value: string) => {
    setSettings((prev) => ({
      ...prev,
      customColors: {
        ...prev.customColors,
        ansi: { ...(prev.customColors.ansi ?? {}), [key]: value },
      },
    }));
  }, []);

  const handleOpenSettingsTab = useCallback((tab: SettingsTab) => {
    setSettingsTab(tab);
    setSettingsOpen((prev) => (prev && settingsTab === tab ? false : true));
  }, [settingsTab]);

  const handleToggleSettings = useCallback(() => {
    setSettingsOpen((prev) => !prev);
  }, []);

  const dispatchAction = useCallback(
    (action: KeybindAction) => {
      switch (action) {
        case 'newTab':
          handleNewTab();
          break;
        case 'closeTab':
          handleCloseTab(activeTab.id);
          break;
        case 'nextTab':
          handleCycleTab(1);
          break;
        case 'prevTab':
          handleCycleTab(-1);
          break;
        case 'splitVertical':
          handleSplitPane(activeTab.activePaneId, 'vertical');
          break;
        case 'splitHorizontal':
          handleSplitPane(activeTab.activePaneId, 'horizontal');
          break;
        case 'closePane':
          handleClosePane(activeTab.activePaneId);
          break;
        case 'focusNextPane':
          handleFocusAdjacentPane(1);
          break;
        case 'focusPrevPane':
          handleFocusAdjacentPane(-1);
          break;
        case 'toggleZoomPane':
          handleToggleZoomPane(activeTab.activePaneId);
          break;
        case 'searchScrollback':
          setSearchOpen((prev) => !prev);
          break;
        case 'commandPalette':
          setPaletteOpen((prev) => !prev);
          break;
        case 'openThemes':
          handleOpenSettingsTab('themes');
          break;
        case 'openKeybinds':
          handleOpenSettingsTab('keybinds');
          break;
        case 'fontIncrease':
          setSettings((prev) => ({ ...prev, fontSize: Math.min(20, prev.fontSize + 1) }));
          break;
        case 'fontDecrease':
          setSettings((prev) => ({ ...prev, fontSize: Math.max(11, prev.fontSize - 1) }));
          break;
        case 'fontReset':
          setSettings((prev) => ({ ...prev, fontSize: DEFAULT_SETTINGS.fontSize }));
          break;
        case 'clearTerminal':
          handleClearPane(activeTab.activePaneId);
          break;
        case 'copySelection': {
          const sel = window.getSelection()?.toString();
          if (sel) {
            navigator.clipboard?.writeText(sel).catch(() => {});
            showToast('Copied selection');
          }
          break;
        }
        case 'pasteClipboard':
          showToast('Use Ctrl+V or right-click Paste in active prompt');
          break;
      }
    },
    [
      activeTab.id,
      activeTab.activePaneId,
      handleNewTab,
      handleCloseTab,
      handleCycleTab,
      handleSplitPane,
      handleClosePane,
      handleFocusAdjacentPane,
      handleToggleZoomPane,
      handleOpenSettingsTab,
      handleClearPane,
      showToast,
    ]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const action = findMatchingAction(e, keybinds);
      if (action) {
        e.preventDefault();
        dispatchAction(action);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [keybinds, dispatchAction]);

  return (
    <div
      className="relative flex h-screen w-screen flex-col overflow-hidden"
      style={{
        backgroundColor: theme.background,
        color: theme.foreground,
      }}
    >
      {/* Minimalist Wayland Desktop Backdrop behind frosted terminal surfaces */}
      <div
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
        style={{
          background:
            'radial-gradient(circle at 20% 20%, #1c2432 0%, #0d1117 65%, #07090d 100%)',
        }}
        aria-hidden="true"
      >
        <img
          src={BACKDROP_URL}
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover opacity-95"
        />
      </div>

      {/* Standard Full-Width Terminal Layout with Floating Bar & Modern Blocks */}
      <div
        className="relative z-10 flex h-full w-full flex-col overflow-hidden"
        style={{
          backgroundColor: hexToRgba(theme.background, settings.opacity),
          backdropFilter: settings.opacity < 0.99 ? `blur(${settings.blurPx}px)` : undefined,
        }}
      >
        <TabBar
          tabs={tabs}
          activeTabId={activeTab.id}
          panes={panes}
          theme={theme}
          settings={settings}
          settingsOpen={settingsOpen}
          searchOpen={searchOpen}
          onSelectTab={setActiveTabId}
          onNewTab={handleNewTab}
          onCloseTab={handleCloseTab}
          onRenameTab={handleRenameTab}
          onSplitActive={(dir) => handleSplitPane(activeTab.activePaneId, dir)}
          onToggleSearch={() => setSearchOpen((prev) => !prev)}
          onOpenCommandPalette={() => setPaletteOpen(true)}
          onToggleSettings={handleToggleSettings}
        />

        <div className="relative flex min-h-0 flex-1 overflow-hidden">
          <main className="relative min-h-0 min-w-0 flex-1 overflow-hidden">
            {searchOpen && (
              <SearchBar
                query={searchQuery}
                caseSensitive={searchCaseSensitive}
                regex={searchRegex}
                matchCount={searchMatchCount}
                theme={theme}
                onQueryChange={setSearchQuery}
                onToggleCaseSensitive={() => setSearchCaseSensitive((v) => !v)}
                onToggleRegex={() => setSearchRegex((v) => !v)}
                onClose={() => {
                  setSearchOpen(false);
                  setSearchQuery('');
                }}
              />
            )}

            <SplitPaneContainer
              node={activeTab.root}
              panes={panes}
              activePaneId={activeTab.activePaneId}
              zoomedPaneId={activeTab.zoomedPaneId}
              totalPaneCount={activePaneIds.length}
              theme={theme}
              settings={settings}
              vfs={vfs}
              searchQuery={searchOpen ? searchQuery : ''}
              searchCaseSensitive={searchCaseSensitive}
              searchRegex={searchRegex}
              onFocusPane={handleFocusPane}
              onExecuteInPane={handleExecuteInPane}
              onToggleCollapseBlock={handleToggleCollapseBlock}
              onSplitPane={handleSplitPane}
              onClosePane={handleClosePane}
              onToggleZoomPane={handleToggleZoomPane}
              onClearPane={handleClearPane}
              onResizeSplit={handleResizeSplit}
              onOpenSearch={() => setSearchOpen(true)}
              onCopyFeedback={showToast}
            />
          </main>

          {settingsOpen && (
            <SettingsDrawer
              activeTab={settingsTab}
              theme={theme}
              settings={settings}
              keybinds={keybinds}
              onSelectTab={setSettingsTab}
              onUpdateSettings={handleUpdateSettings}
              onUpdateCustomColor={handleUpdateCustomColor}
              onUpdateAnsiColor={handleUpdateAnsiColor}
              onResetCustomColors={() => handleUpdateSettings({ customColors: {} })}
              onUpdateKeybind={(action, combo) =>
                setKeybinds((prev) => ({ ...prev, [action]: combo }))
              }
              onResetKeybinds={() => {
                setKeybinds(DEFAULT_KEYBINDS);
                showToast('Keybinds reset to defaults');
              }}
              onClose={() => setSettingsOpen(false)}
            />
          )}
        </div>
      </div>

      {paletteOpen && (
        <CommandPalette
          theme={theme}
          keybinds={keybinds}
          onRunAction={dispatchAction}
          onSelectTheme={(themeId) => {
            setSettings((prev) => ({ ...prev, themeId, customColors: {} }));
            showToast('Theme applied');
          }}
          onClose={() => setPaletteOpen(false)}
        />
      )}

      {toast && (
        <div
          role="status"
          className="pointer-events-none fixed bottom-4 right-4 z-50 rounded-xl px-3.5 py-2 text-xs font-medium shadow-lg font-ui"
          style={{
            backgroundColor: theme.surface,
            border: `1px solid ${theme.border}`,
            color: theme.foreground,
          }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}
