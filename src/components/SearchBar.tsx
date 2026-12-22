import React, { useEffect, useRef } from 'react';
import { CaseSensitive, Regex, X } from 'lucide-react';
import type { TerminalTheme } from '../types/terminal';

interface SearchBarProps {
  query: string;
  caseSensitive: boolean;
  regex: boolean;
  matchCount: number;
  theme: TerminalTheme;
  onQueryChange: (q: string) => void;
  onToggleCaseSensitive: () => void;
  onToggleRegex: () => void;
  onClose: () => void;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  query,
  caseSensitive,
  regex,
  matchCount,
  theme,
  onQueryChange,
  onToggleCaseSensitive,
  onToggleRegex,
  onClose,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  return (
    <div
      className="absolute top-3 right-4 z-30 flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 shadow-lg font-ui"
      style={{
        backgroundColor: theme.surface,
        border: `1px solid ${theme.border}`,
        color: theme.foreground,
      }}
    >
      <input
        ref={inputRef}
        type="text"
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            onClose();
          }
        }}
        placeholder="Find in scrollback..."
        aria-label="Find in scrollback"
        className="w-48 bg-transparent text-xs outline-none placeholder:opacity-60"
        style={{ color: theme.foreground }}
      />

      {query.trim().length > 0 && (
        <span
          className="px-1 font-mono text-[11px] tabular-nums"
          style={{ color: matchCount > 0 ? theme.muted : theme.ansi.red }}
        >
          {matchCount === 0 ? 'No matches' : `${matchCount} found`}
        </span>
      )}

      <button
        type="button"
        onClick={onToggleCaseSensitive}
        title="Match Case"
        aria-label="Toggle match case"
        className="flex h-6 w-6 items-center justify-center rounded transition-colors hover:bg-white/10"
        style={{
          color: caseSensitive ? theme.accent : theme.muted,
          backgroundColor: caseSensitive ? theme.surfaceAlt : undefined,
        }}
      >
        <CaseSensitive className="h-3.5 w-3.5" />
      </button>

      <button
        type="button"
        onClick={onToggleRegex}
        title="Use Regular Expression"
        aria-label="Toggle regular expression"
        className="flex h-6 w-6 items-center justify-center rounded transition-colors hover:bg-white/10"
        style={{
          color: regex ? theme.accent : theme.muted,
          backgroundColor: regex ? theme.surfaceAlt : undefined,
        }}
      >
        <Regex className="h-3.5 w-3.5" />
      </button>

      <button
        type="button"
        onClick={onClose}
        title="Close Find (Esc)"
        aria-label="Close find bar"
        className="flex h-6 w-6 items-center justify-center rounded transition-colors hover:bg-white/10"
        style={{ color: theme.muted }}
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};
