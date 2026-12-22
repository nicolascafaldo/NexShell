import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Columns2,
  Copy,
  CornerDownLeft,
  History,
  Maximize2,
  Minimize2,
  RotateCw,
  Rows2,
  Trash2,
  X,
} from 'lucide-react';
import { hexToRgba, resolveAnsiColor } from '../data/themes';
import { getTabCompletions } from '../engine/shell';
import { displayPath } from '../engine/vfs';
import type {
  AnsiSegment,
  CommandBlock,
  PaneState,
  SplitDirection,
  TerminalSettings,
  TerminalTheme,
  VirtualDir,
} from '../types/terminal';

interface TerminalPaneProps {
  pane: PaneState;
  isFocused: boolean;
  showHeader: boolean;
  isZoomed: boolean;
  theme: TerminalTheme;
  settings: TerminalSettings;
  vfs: VirtualDir;
  searchQuery: string;
  searchCaseSensitive: boolean;
  searchRegex: boolean;
  onFocus: () => void;
  onExecute: (command: string) => void;
  onToggleCollapseBlock: (blockId: string) => void;
  onSplit: (direction: SplitDirection) => void;
  onClose: () => void;
  onToggleZoom: () => void;
  onClear: () => void;
  onOpenSearch: () => void;
  onCopyFeedback: (msg: string) => void;
}

const FONT_CLASS_MAP = {
  jetbrains: 'font-term-jetbrains',
  ibm: 'font-term-ibm',
  fira: 'font-term-fira',
  system: 'font-term-system',
} as const;

const STARTER_COMMANDS = ['fastfetch', 'ls -la', 'wayland-info', 'git status', 'cargo check', 'help'];

export const TerminalPane: React.FC<TerminalPaneProps> = ({
  pane,
  isFocused,
  showHeader,
  isZoomed,
  theme,
  settings,
  vfs,
  searchQuery,
  searchCaseSensitive,
  searchRegex,
  onFocus,
  onExecute,
  onToggleCollapseBlock,
  onSplit,
  onClose,
  onToggleZoom,
  onClear,
  onOpenSearch,
  onCopyFeedback,
}) => {
  const [input, setInput] = useState('');
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  const [draftInput, setDraftInput] = useState('');
  const [reverseSearchMode, setReverseSearchMode] = useState(false);
  const [reverseQuery, setReverseQuery] = useState('');
  const [completions, setCompletions] = useState<string[]>([]);
  const [historyMenuOpen, setHistoryMenuOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
  const [bellFlashing, setBellFlashing] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const prevBellRef = useRef(pane.bellCount);

  useEffect(() => {
    if (pane.bellCount !== prevBellRef.current) {
      prevBellRef.current = pane.bellCount;
      if (settings.bellMode === 'visual') {
        setBellFlashing(true);
        const timer = window.setTimeout(() => setBellFlashing(false), 260);
        return () => window.clearTimeout(timer);
      }
    }
  }, [pane.bellCount, settings.bellMode]);

  useEffect(() => {
    if (isFocused) {
      inputRef.current?.focus({ preventScroll: true });
    }
  }, [isFocused]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [pane.blocks.length]);

  useEffect(() => {
    if (!contextMenu && !historyMenuOpen) return;
    const dismiss = () => {
      setContextMenu(null);
      setHistoryMenuOpen(false);
    };
    window.addEventListener('click', dismiss);
    return () => window.removeEventListener('click', dismiss);
  }, [contextMenu, historyMenuOpen]);

  const reverseMatch = useMemo(() => {
    if (!reverseSearchMode || !reverseQuery) return '';
    for (let i = pane.history.length - 1; i >= 0; i--) {
      if (pane.history[i].toLowerCase().includes(reverseQuery.toLowerCase())) {
        return pane.history[i];
      }
    }
    return '';
  }, [reverseSearchMode, reverseQuery, pane.history]);

  const searchMatcher = useMemo(() => {
    if (!searchQuery.trim()) return null;
    try {
      const pattern = searchRegex
        ? searchQuery
        : searchQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(pattern, searchCaseSensitive ? 'g' : 'gi');
    } catch {
      return null;
    }
  }, [searchQuery, searchCaseSensitive, searchRegex]);

  const handleMouseUp = () => {
    if (!settings.copyOnSelect) return;
    const sel = window.getSelection()?.toString();
    if (sel && sel.trim().length > 0) {
      navigator.clipboard?.writeText(sel).catch(() => {});
      onCopyFeedback('Copied selection');
    }
  };

  const submitCommand = (cmdToRun?: string) => {
    const value = (cmdToRun ?? input).trim();
    if (!value) return;
    setInput('');
    setHistoryIndex(-1);
    setDraftInput('');
    setCompletions([]);
    onExecute(value);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.shiftKey) return;
    if (e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return;
    if (
      (e.ctrlKey || e.metaKey) &&
      (e.key === '=' || e.key === '+' || e.key === '-' || e.key === '0' || e.key === 'Tab')
    ) {
      return;
    }

    if (reverseSearchMode) {
      if (e.key === 'Escape' || (e.ctrlKey && e.key.toLowerCase() === 'g')) {
        e.preventDefault();
        setReverseSearchMode(false);
        setReverseQuery('');
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        const chosen = reverseMatch || reverseQuery;
        setReverseSearchMode(false);
        setReverseQuery('');
        if (chosen) submitCommand(chosen);
        return;
      }
      if (e.key === 'Tab' || e.key === 'ArrowRight') {
        e.preventDefault();
        if (reverseMatch) setInput(reverseMatch);
        setReverseSearchMode(false);
        setReverseQuery('');
        return;
      }
      if (e.key === 'Backspace') {
        e.preventDefault();
        setReverseQuery((q) => q.slice(0, -1));
        return;
      }
      if (e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
        e.preventDefault();
        setReverseQuery((q) => q + e.key);
        return;
      }
      return;
    }

    if (e.ctrlKey && !e.shiftKey && !e.altKey) {
      const k = e.key.toLowerCase();
      if (k === 'c') {
        e.preventDefault();
        setCompletions([]);
        if (input.length > 0) {
          onExecute(`${input}^C__INTERRUPT__`);
          setInput('');
          setHistoryIndex(-1);
        }
        return;
      }
      if (k === 'l') {
        e.preventDefault();
        onClear();
        return;
      }
      if (k === 'r') {
        e.preventDefault();
        setReverseSearchMode(true);
        setReverseQuery('');
        return;
      }
      if (k === 'u') {
        e.preventDefault();
        setInput('');
        return;
      }
      if (k === 'w') {
        e.preventDefault();
        setInput((prev) => prev.replace(/\S+\s*$/, ''));
        return;
      }
      if (k === 'd' && input.length === 0) {
        e.preventDefault();
        onClose();
        return;
      }
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      submitCommand();
      return;
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      const { completed, suggestions } = getTabCompletions(
        input,
        pane.cwd,
        vfs,
        pane.env.HOME ?? '/home/user'
      );
      setInput(completed);
      setCompletions(suggestions);
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (pane.history.length === 0) return;
      if (historyIndex === -1) {
        setDraftInput(input);
        const nextIdx = pane.history.length - 1;
        setHistoryIndex(nextIdx);
        setInput(pane.history[nextIdx]);
      } else if (historyIndex > 0) {
        const nextIdx = historyIndex - 1;
        setHistoryIndex(nextIdx);
        setInput(pane.history[nextIdx]);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex === -1) return;
      if (historyIndex < pane.history.length - 1) {
        const nextIdx = historyIndex + 1;
        setHistoryIndex(nextIdx);
        setInput(pane.history[nextIdx]);
      } else {
        setHistoryIndex(-1);
        setInput(draftInput);
      }
      return;
    }

    setCompletions([]);
  };

  const renderHighlightedString = (text: string, keyPrefix: string) => {
    if (!searchMatcher) return text;
    const nodes: React.ReactNode[] = [];
    let last = 0;
    searchMatcher.lastIndex = 0;
    let m: RegExpExecArray | null;
    let idx = 0;
    while ((m = searchMatcher.exec(text)) !== null) {
      if (m.index > last) nodes.push(text.slice(last, m.index));
      nodes.push(
        <mark
          key={`${keyPrefix}-m-${idx++}`}
          style={{
            backgroundColor: theme.accent,
            color: theme.variant === 'dark' ? '#0b0e14' : '#ffffff',
            borderRadius: '3px',
            padding: '0 2px',
          }}
        >
          {m[0]}
        </mark>
      );
      last = m.index + m[0].length;
      if (m[0].length === 0) break;
    }
    if (last < text.length) nodes.push(text.slice(last));
    return nodes.length > 0 ? nodes : text;
  };

  const renderSegmentText = (seg: AnsiSegment, keyPrefix: string) => {
    const fgColor = seg.inverse
      ? theme.background
      : resolveAnsiColor(seg.fg, theme) ?? undefined;
    const bgColor = seg.inverse
      ? resolveAnsiColor(seg.fg, theme) ?? theme.foreground
      : resolveAnsiColor(seg.bg, theme);

    return (
      <span
        key={keyPrefix}
        style={{
          color: fgColor,
          backgroundColor: bgColor,
          fontWeight: seg.bold ? 600 : undefined,
          opacity: seg.dim ? 0.65 : undefined,
          fontStyle: seg.italic ? 'italic' : undefined,
          textDecoration: seg.underline ? 'underline' : undefined,
        }}
      >
        {renderHighlightedString(seg.text, keyPrefix)}
      </span>
    );
  };

  const copyText = (text: string, id: string, label: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    onCopyFeedback(label);
    window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1400);
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) setInput((prev) => prev + text);
    } catch {
      onCopyFeedback('Clipboard paste blocked by browser');
    }
    setContextMenu(null);
  };

  const shortCwd = displayPath(pane.cwd, pane.env.HOME ?? '/home/user');
  const fontClass = FONT_CLASS_MAP[settings.fontFamily];
  const isDark = theme.variant === 'dark';

  return (
    <div
      onMouseDown={(e) => {
        onFocus();
        const selection = window.getSelection()?.toString();
        if (!selection && (e.target as HTMLElement).tagName !== 'BUTTON') {
          inputRef.current?.focus({ preventScroll: true });
        }
      }}
      onMouseUp={handleMouseUp}
      onContextMenu={(e) => {
        e.preventDefault();
        onFocus();
        setContextMenu({ x: e.clientX, y: e.clientY });
      }}
      className={`relative flex h-full w-full flex-col overflow-hidden transition-shadow duration-150 ${
        bellFlashing ? 'animate-nexshell-bell' : ''
      }`}
      style={{
        backgroundColor: 'transparent',
        color: theme.foreground,
        ['--nexshell-accent' as string]: theme.accent,
        boxShadow:
          showHeader && isFocused
            ? `inset 0 0 0 1px ${hexToRgba(theme.accent, 0.4)}`
            : undefined,
      }}
    >
      {/* Ultra-slim Floating Pane Header (only shown when tab is split or zoomed) */}
      {(showHeader || isZoomed) && (
        <div
          className="shrink-0 select-none font-ui"
          style={{ padding: `6px ${settings.padding}px 0 ${settings.padding}px` }}
        >
          <div
            className="flex h-7 items-center justify-between gap-2 rounded-lg px-2.5 text-[11px]"
            style={{
              backgroundColor: hexToRgba(theme.surface, isDark ? 0.52 : 0.72),
              boxShadow: `inset 0 0 0 1px ${
                isFocused ? hexToRgba(theme.accent, 0.35) : hexToRgba(theme.border, 0.75)
              }`,
              color: isFocused ? theme.foreground : theme.muted,
            }}
          >
          <div className="flex min-w-0 items-center gap-2 font-mono text-[11.5px]">
            <span className="truncate font-medium">{shortCwd}</span>
            <span style={{ color: theme.muted }} aria-hidden="true">
              ·
            </span>
            <span className="shrink-0" style={{ color: theme.muted }}>
              {pane.processName}
            </span>
            {isZoomed && (
              <>
                <span style={{ color: theme.muted }} aria-hidden="true">
                  ·
                </span>
                <span className="shrink-0 font-ui font-medium" style={{ color: theme.accent }}>
                  Zoomed
                </span>
              </>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-0.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSplit('vertical');
              }}
              title="Split pane right"
              aria-label="Split pane right"
              className="flex h-6 w-6 items-center justify-center rounded-md transition-colors hover:bg-white/10"
              style={{ color: theme.muted }}
            >
              <Columns2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSplit('horizontal');
              }}
              title="Split pane down"
              aria-label="Split pane down"
              className="flex h-6 w-6 items-center justify-center rounded-md transition-colors hover:bg-white/10"
              style={{ color: theme.muted }}
            >
              <Rows2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleZoom();
              }}
              title={isZoomed ? 'Restore split layout' : 'Zoom pane'}
              aria-label={isZoomed ? 'Restore split layout' : 'Zoom pane'}
              className="flex h-6 w-6 items-center justify-center rounded-md transition-colors hover:bg-white/10"
              style={{ color: isZoomed ? theme.accent : theme.muted }}
            >
              {isZoomed ? (
                <Minimize2 className="h-3.5 w-3.5" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
              title="Close pane"
              aria-label="Close pane"
              className="flex h-6 w-6 items-center justify-center rounded-md transition-colors hover:bg-white/10"
              style={{ color: theme.muted }}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
        </div>
      )}

      {/* Full-Width Terminal Scrollback Stream (Modern Command Blocks) */}
      <div
        ref={scrollRef}
        className="nexshell-scroll flex-1 overflow-y-auto"
        style={{
          padding: `${settings.padding}px`,
        }}
      >
        <div className="flex w-full flex-col gap-2.5">
          {pane.blocks.map((block) => (
            <TerminalBlockCard
              key={block.id}
              block={block}
              theme={theme}
              settings={settings}
              fontClass={fontClass}
              copiedId={copiedId}
              renderHighlightedString={renderHighlightedString}
              renderSegmentText={renderSegmentText}
              onCopy={copyText}
              onRerun={() => submitCommand(block.command)}
              onToggleCollapse={() => onToggleCollapseBlock(block.id)}
            />
          ))}
        </div>
      </div>

      {/* Sleek Pinned Bottom Terminal Input Dock */}
      <div
        className="shrink-0"
        style={{
          padding: `0 ${settings.padding}px ${settings.padding}px ${settings.padding}px`,
        }}
      >
        {/* Reverse-i-search inline strip */}
        {reverseSearchMode && (
          <div
            className="mb-2 flex items-center justify-between gap-3 rounded-lg px-3 py-1.5 text-xs font-ui"
            style={{
              backgroundColor: theme.surface,
              border: `1px solid ${theme.accent}`,
            }}
          >
            <div className="flex min-w-0 items-center gap-2 font-mono">
              <span style={{ color: theme.accent }}>(reverse-i-search)</span>
              <span className="font-semibold">`{reverseQuery}`:</span>
              <span className="truncate" style={{ color: theme.foreground }}>
                {reverseMatch || 'no match'}
              </span>
            </div>
            <span className="shrink-0 text-[11px]" style={{ color: theme.muted }}>
              Enter run · Tab edit · Esc cancel
            </span>
          </div>
        )}

        {/* Compact Suggestions / Tab Completions directly above prompt */}
        {completions.length > 0 ? (
          <div className="mb-1.5 flex flex-wrap items-center gap-1 px-0.5 font-mono text-[11px]">
            {completions.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => {
                  const parts = input.split(/\s+/);
                  const endsSpace = /\s$/.test(input);
                  const next = endsSpace
                    ? `${input}${item}`
                    : [...parts.slice(0, -1), item].join(' ');
                  setInput(next);
                  setCompletions([]);
                  inputRef.current?.focus();
                }}
                className="rounded px-1.5 py-0.5 transition-colors hover:bg-white/10"
                style={{
                  backgroundColor: hexToRgba(theme.surface, 0.78),
                  color: theme.ansi.cyan,
                  boxShadow: `inset 0 0 0 1px ${theme.border}`,
                }}
              >
                {item}
              </button>
            ))}
          </div>
        ) : (
          !reverseSearchMode &&
          input.length === 0 && (
            <div className="mb-1.5 flex flex-wrap items-center gap-1 px-0.5 font-mono text-[10.5px]">
              {STARTER_COMMANDS.map((cmd) => (
                <button
                  key={cmd}
                  type="button"
                  onClick={() => submitCommand(cmd)}
                  className="rounded px-1.5 py-0.5 transition-colors hover:bg-white/10"
                  style={{
                    backgroundColor: hexToRgba(theme.surface, 0.55),
                    color: theme.muted,
                    boxShadow: `inset 0 0 0 1px ${hexToRgba(theme.border, 0.75)}`,
                  }}
                >
                  {cmd}
                </button>
              ))}
            </div>
          )
        )}

        {/* Modern Floating Terminal Prompt Bar */}
        <div
          className="relative rounded-xl transition-shadow duration-150"
          style={{
            backgroundColor: hexToRgba(theme.surface, isDark ? 0.88 : 0.96),
            boxShadow: isFocused
              ? `inset 0 0 0 1px ${hexToRgba(theme.accent, 0.5)}`
              : `inset 0 0 0 1px ${theme.border}`,
          }}
        >
          {/* Context Top Strip (user@host · cwd · quick actions) */}
          <div
            className="flex items-center justify-between gap-2 px-3.5 pt-2 pb-1 text-[11.5px]"
            style={{ color: theme.muted }}
          >
            <div className="flex min-w-0 items-center gap-1.5 font-mono">
              <span style={{ color: theme.ansi.green, fontWeight: 600 }}>user@fedora45</span>
              <span className="truncate font-semibold" style={{ color: theme.ansi.blue }}>
                {shortCwd}
              </span>
              <span aria-hidden="true">·</span>
              <span className="shrink-0">{pane.processName}</span>
            </div>

            <div className="relative flex shrink-0 items-center gap-1 font-ui">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setHistoryMenuOpen((v) => !v);
                }}
                title="Command History (Up / Ctrl+R)"
                className="flex h-6 items-center gap-1 rounded-md px-1.5 text-[11px] transition-colors hover:bg-white/10"
                style={{ color: historyMenuOpen ? theme.foreground : theme.muted }}
              >
                <History className="h-3 w-3" />
                <span>History</span>
              </button>

              {pane.blocks.length > 0 && (
                <button
                  type="button"
                  onClick={onClear}
                  title="Clear Scrollback (Ctrl+L)"
                  className="flex h-6 items-center gap-1 rounded-md px-1.5 text-[11px] transition-colors hover:bg-white/10"
                  style={{ color: theme.muted }}
                >
                  <Trash2 className="h-3 w-3" />
                  <span>Clear</span>
                </button>
              )}

              {historyMenuOpen && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="nexshell-scroll absolute right-0 bottom-7 z-40 max-h-56 w-72 overflow-y-auto rounded-xl p-1.5 shadow-xl"
                  style={{
                    backgroundColor: theme.surface,
                    border: `1px solid ${theme.border}`,
                    color: theme.foreground,
                  }}
                >
                  <div
                    className="px-2.5 py-1 text-[11px] font-semibold"
                    style={{ color: theme.muted }}
                  >
                    Recent Commands
                  </div>
                  {pane.history.length === 0 ? (
                    <div className="px-2.5 py-3 text-xs" style={{ color: theme.muted }}>
                      No history yet.
                    </div>
                  ) : (
                    [...pane.history]
                      .reverse()
                      .slice(0, 14)
                      .map((cmdItem, idx) => (
                        <button
                          key={`${cmdItem}-${idx}`}
                          type="button"
                          onClick={() => {
                            setInput(cmdItem);
                            setHistoryMenuOpen(false);
                            inputRef.current?.focus();
                          }}
                          className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left font-mono text-xs transition-colors hover:bg-white/10"
                        >
                          <span className="truncate">{cmdItem}</span>
                        </button>
                      ))
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Command Input Row */}
          <div className="flex items-center gap-2.5 px-3.5 pt-0.5 pb-2.5">
            <span
              className="shrink-0 font-mono text-sm font-semibold select-none"
              style={{ color: pane.lastExitCode === 0 ? theme.accent : theme.ansi.red }}
            >
              ❯
            </span>

            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                setHistoryIndex(-1);
              }}
              onKeyDown={handleKeyDown}
              placeholder="Enter command, pipe, or 'help'..."
              aria-label={`Terminal prompt in ${shortCwd}`}
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              className={`min-w-0 flex-1 bg-transparent outline-none placeholder:opacity-45 ${fontClass}`}
              style={{
                color: theme.foreground,
                fontSize: `${settings.fontSize}px`,
                caretColor: theme.cursor,
                fontVariantLigatures: settings.ligatures ? 'normal' : 'none',
              }}
            />

            <button
              type="button"
              onClick={() => submitCommand()}
              disabled={!input.trim()}
              title="Execute command (Enter)"
              aria-label="Execute command"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-all disabled:opacity-25"
              style={{
                backgroundColor: input.trim() ? theme.accent : theme.surfaceAlt,
                color: input.trim() ? (isDark ? '#0b0e14' : '#ffffff') : theme.muted,
              }}
            >
              <CornerDownLeft className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Right-click Context Menu */}
      {contextMenu && (
        <div
          className="fixed z-50 min-w-[196px] rounded-xl py-1.5 text-xs shadow-xl font-ui"
          style={{
            left: Math.min(contextMenu.x, window.innerWidth - 210),
            top: Math.min(contextMenu.y, window.innerHeight - 250),
            backgroundColor: theme.surface,
            border: `1px solid ${theme.border}`,
            color: theme.foreground,
          }}
        >
          {[
            {
              label: 'Copy Selection',
              action: () => {
                const sel = window.getSelection()?.toString();
                if (sel) copyText(sel, 'sel', 'Copied selection');
              },
            },
            { label: 'Paste Clipboard', action: () => void handlePaste() },
            { divider: true },
            { label: 'Split Right', action: () => onSplit('vertical') },
            { label: 'Split Down', action: () => onSplit('horizontal') },
            { label: isZoomed ? 'Restore Split' : 'Zoom Pane', action: onToggleZoom },
            { divider: true },
            { label: 'Find in Scrollback', action: onOpenSearch },
            { label: 'Clear Scrollback', action: onClear },
            { label: 'Close Pane', action: onClose, danger: true },
          ].map((item, idx) =>
            'divider' in item ? (
              <div key={`div-${idx}`} className="my-1 h-px" style={{ backgroundColor: theme.border }} />
            ) : (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  item.action?.();
                  setContextMenu(null);
                }}
                className="flex w-full items-center justify-between px-3 py-1.5 text-left transition-colors hover:bg-white/10"
                style={{ color: item.danger ? theme.ansi.red : theme.foreground }}
              >
                <span>{item.label}</span>
              </button>
            )
          )}
        </div>
      )}
    </div>
  );
};

interface TerminalBlockCardProps {
  block: CommandBlock;
  theme: TerminalTheme;
  settings: TerminalSettings;
  fontClass: string;
  copiedId: string | null;
  renderHighlightedString: (text: string, keyPrefix: string) => React.ReactNode;
  renderSegmentText: (seg: AnsiSegment, keyPrefix: string) => React.ReactNode;
  onCopy: (text: string, id: string, label: string) => void;
  onRerun: () => void;
  onToggleCollapse: () => void;
}

const TerminalBlockCard: React.FC<TerminalBlockCardProps> = ({
  block,
  theme,
  settings,
  fontClass,
  copiedId,
  renderHighlightedString,
  renderSegmentText,
  onCopy,
  onRerun,
  onToggleCollapse,
}) => {
  const outputPlainText = useMemo(
    () => block.lines.map((l) => l.segments.map((s) => s.text).join('')).join('\n'),
    [block.lines]
  );

  const hasOutput = block.lines.length > 0;
  const isError = block.exitCode !== 0 && !block.interrupted;
  const isDark = theme.variant === 'dark';

  return (
    <section
      className="group overflow-hidden rounded-xl transition-colors"
      style={{
        backgroundColor: hexToRgba(theme.surface, isDark ? 0.56 : 0.78),
        boxShadow: `inset 0 0 0 1px ${
          isError ? hexToRgba(theme.ansi.red, 0.35) : hexToRgba(theme.border, 0.85)
        }`,
      }}
    >
      {/* Command Header Row (Left-aligned terminal prompt + quiet right metadata & hover actions) */}
      <div
        className="flex items-center justify-between gap-3 px-3.5 py-2"
        style={{
          borderBottom:
            hasOutput && !block.collapsed
              ? `1px solid ${hexToRgba(theme.border, 0.55)}`
              : undefined,
        }}
      >
        <div className={`flex min-w-0 flex-1 items-baseline gap-2 ${fontClass}`}>
          {hasOutput && (
            <button
              type="button"
              onClick={onToggleCollapse}
              title={block.collapsed ? 'Expand output' : 'Collapse output'}
              aria-label={block.collapsed ? 'Expand output' : 'Collapse output'}
              className="-ml-1 flex h-5 w-5 shrink-0 items-center justify-center rounded transition-colors hover:bg-white/10"
              style={{ color: theme.muted }}
            >
              {block.collapsed ? (
                <ChevronRight className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          )}

          <span
            className="shrink-0 text-[12px] font-medium"
            style={{ color: theme.ansi.blue }}
          >
            {block.cwd}
          </span>

          <span
            className="shrink-0 font-semibold"
            style={{ color: isError ? theme.ansi.red : theme.accent }}
          >
            ❯
          </span>

          <span
            className="min-w-0 break-all font-medium"
            style={{
              color: theme.foreground,
              fontSize: `${settings.fontSize}px`,
              fontVariantLigatures: settings.ligatures ? 'normal' : 'none',
            }}
          >
            {renderHighlightedString(block.command, `cmd-${block.id}`)}
          </span>

          {block.interrupted && (
            <span className="shrink-0 font-ui text-[11px]" style={{ color: theme.ansi.yellow }}>
              ^C
            </span>
          )}
        </div>

        {/* Quiet Metadata + Hover Actions */}
        <div className="flex shrink-0 items-center gap-2 font-ui text-[11px]" style={{ color: theme.muted }}>
          <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
            <button
              type="button"
              onClick={onRerun}
              title="Rerun command"
              aria-label="Rerun command"
              className="flex h-6 w-6 items-center justify-center rounded-md transition-colors hover:bg-white/10"
            >
              <RotateCw className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() =>
                onCopy(
                  hasOutput ? `${block.command}\n${outputPlainText}` : block.command,
                  `blk-${block.id}`,
                  'Copied block'
                )
              }
              title="Copy command and output"
              aria-label="Copy command and output"
              className="flex h-6 w-6 items-center justify-center rounded-md transition-colors hover:bg-white/10"
            >
              {copiedId === `blk-${block.id}` ? (
                <Check className="h-3 w-3" style={{ color: theme.ansi.green }} />
              ) : (
                <Copy className="h-3 w-3" />
              )}
            </button>
          </div>

          {isError && (
            <span className="font-mono font-medium" style={{ color: theme.ansi.red }}>
              exit {block.exitCode}
            </span>
          )}

          {block.collapsed && hasOutput && (
            <span className="tabular-nums">{block.lines.length} lines</span>
          )}
        </div>
      </div>

      {/* Full-Width Monospace ANSI Output */}
      {hasOutput && !block.collapsed && (
        <div
          className={`nexshell-scroll overflow-x-auto px-4 py-2.5 whitespace-pre-wrap break-words ${fontClass}`}
          style={{
            fontSize: `${settings.fontSize}px`,
            lineHeight: settings.lineHeight,
            fontVariantLigatures: settings.ligatures ? 'normal' : 'none',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {block.lines.map((line) => (
            <div key={line.id} className="min-h-[1.2em]">
              {line.segments.length === 0
                ? '\u00A0'
                : line.segments.map((seg, i) => renderSegmentText(seg, `${line.id}-${i}`))}
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
