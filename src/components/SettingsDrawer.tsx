import React, { useEffect, useMemo, useState } from 'react';
import { RotateCcw, Search, X } from 'lucide-react';
import {
  DEFAULT_KEYBINDS,
  eventToCombo,
  formatComboLabel,
  KEYBIND_DEFINITIONS,
} from '../data/keybinds';
import { ANSI_KEYS, BUILTIN_THEMES, DEFAULT_SETTINGS } from '../data/themes';
import type {
  AnsiColorKey,
  CursorShape,
  FontFamilyId,
  KeybindAction,
  KeybindMap,
  TerminalSettings,
  TerminalTheme,
  WaylandRenderer,
} from '../types/terminal';

export type SettingsTab = 'themes' | 'font' | 'wayland' | 'keybinds';

interface SettingsDrawerProps {
  activeTab: SettingsTab;
  theme: TerminalTheme;
  settings: TerminalSettings;
  keybinds: KeybindMap;
  onSelectTab: (tab: SettingsTab) => void;
  onUpdateSettings: (patch: Partial<TerminalSettings>) => void;
  onUpdateCustomColor: (
    key: 'background' | 'surface' | 'foreground' | 'accent' | 'cursor',
    value: string
  ) => void;
  onUpdateAnsiColor: (key: AnsiColorKey, value: string) => void;
  onResetCustomColors: () => void;
  onUpdateKeybind: (action: KeybindAction, combo: string) => void;
  onResetKeybinds: () => void;
  onClose: () => void;
}

const KEYBIND_CATEGORIES = ['Tabs', 'Split Panes', 'Terminal', 'Workspace'] as const;

export const SettingsDrawer: React.FC<SettingsDrawerProps> = ({
  activeTab,
  theme,
  settings,
  keybinds,
  onSelectTab,
  onUpdateSettings,
  onUpdateCustomColor,
  onUpdateAnsiColor,
  onResetCustomColors,
  onUpdateKeybind,
  onResetKeybinds,
  onClose,
}) => {
  const [keybindFilter, setKeybindFilter] = useState('');
  const [recordingAction, setRecordingAction] = useState<KeybindAction | null>(null);
  const [conflictMsg, setConflictMsg] = useState<string | null>(null);

  useEffect(() => {
    if (activeTab !== 'keybinds') {
      setRecordingAction(null);
      setConflictMsg(null);
    }
  }, [activeTab]);

  useEffect(() => {
    if (!recordingAction) return;

    const handleCapture = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();

      if (e.key === 'Escape') {
        setRecordingAction(null);
        setConflictMsg(null);
        return;
      }

      const combo = eventToCombo(e);
      if (!combo) return;

      if (!combo.includes('Ctrl+') && !combo.includes('Alt+')) {
        setConflictMsg('Include Ctrl or Alt so normal typing is not intercepted.');
        return;
      }

      const existingEntry = KEYBIND_DEFINITIONS.find(
        (d) =>
          d.action !== recordingAction &&
          keybinds[d.action].toLowerCase() === combo.toLowerCase()
      );
      if (existingEntry) {
        setConflictMsg(`"${combo}" is already assigned to ${existingEntry.label}.`);
        return;
      }

      onUpdateKeybind(recordingAction, combo);
      setRecordingAction(null);
      setConflictMsg(null);
    };

    window.addEventListener('keydown', handleCapture, true);
    return () => window.removeEventListener('keydown', handleCapture, true);
  }, [recordingAction, keybinds, onUpdateKeybind]);

  const filteredKeybinds = useMemo(() => {
    const q = keybindFilter.trim().toLowerCase();
    if (!q) return KEYBIND_DEFINITIONS;
    return KEYBIND_DEFINITIONS.filter(
      (d) =>
        d.label.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q) ||
        keybinds[d.action].toLowerCase().includes(q)
    );
  }, [keybindFilter, keybinds]);

  const hasCustomOverrides =
    Object.keys(settings.customColors).filter((k) => k !== 'ansi').length > 0 ||
    Object.keys(settings.customColors.ansi ?? {}).length > 0;

  return (
    <aside
      className="flex h-full w-full max-w-[390px] shrink-0 flex-col font-ui"
      style={{
        backgroundColor: theme.surface,
        borderLeft: `1px solid ${theme.border}`,
        color: theme.foreground,
      }}
    >
      {/* Header */}
      <div
        className="flex h-11 shrink-0 items-center justify-between px-4"
        style={{ borderBottom: `1px solid ${theme.border}` }}
      >
        <h2 className="text-sm font-semibold">Settings</h2>
        <div className="flex items-center gap-1">
          {activeTab === 'keybinds' && (
            <button
              type="button"
              onClick={onResetKeybinds}
              title="Reset all keybinds to defaults"
              className="flex h-7 items-center gap-1 rounded-md px-2 text-xs transition-colors hover:bg-white/10"
              style={{ color: theme.muted }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex h-7 w-7 items-center justify-center rounded-md transition-colors hover:bg-white/10"
            style={{ color: theme.muted }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Unified Segmented Tabs */}
      <div className="px-4 py-2.5" style={{ borderBottom: `1px solid ${theme.border}` }}>
        <div
          className="grid grid-cols-4 gap-1 rounded-lg p-1"
          style={{ backgroundColor: theme.background }}
        >
          {(
            [
              { id: 'themes', label: 'Themes' },
              { id: 'font', label: 'Font' },
              { id: 'wayland', label: 'Wayland' },
              { id: 'keybinds', label: 'Keybinds' },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className="rounded-md py-1.5 text-xs font-medium whitespace-nowrap transition-colors"
                style={{
                  backgroundColor: active ? theme.surfaceAlt : 'transparent',
                  color: active ? theme.foreground : theme.muted,
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Keybinds Filter Bar */}
      {activeTab === 'keybinds' && (
        <div className="space-y-2 px-4 py-3" style={{ borderBottom: `1px solid ${theme.border}` }}>
          <div
            className="flex items-center gap-2 rounded-md px-2.5 py-1.5"
            style={{
              backgroundColor: theme.background,
              boxShadow: `inset 0 0 0 1px ${theme.border}`,
            }}
          >
            <Search className="h-3.5 w-3.5 shrink-0" style={{ color: theme.muted }} />
            <input
              type="text"
              value={keybindFilter}
              onChange={(e) => setKeybindFilter(e.target.value)}
              placeholder="Filter actions or shortcuts..."
              className="w-full bg-transparent text-xs outline-none placeholder:opacity-60"
              style={{ color: theme.foreground }}
            />
          </div>

          <p className="text-[11px]" style={{ color: conflictMsg ? theme.ansi.red : theme.muted }}>
            {conflictMsg ??
              'Click any shortcut and press a Ctrl or Alt chord. Syncs live to nexshell.toml.'}
          </p>
        </div>
      )}

      {/* Body */}
      <div className="nexshell-scroll flex-1 space-y-6 overflow-y-auto p-4 text-xs">
        {activeTab === 'themes' && (
          <>
            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <span className="font-semibold">Built-in Palettes</span>
                <span style={{ color: theme.muted }}>{BUILTIN_THEMES.length} themes</span>
              </div>
              <div className="space-y-1.5">
                {BUILTIN_THEMES.map((preset) => {
                  const selected = settings.themeId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        onUpdateSettings({
                          themeId: preset.id,
                          customColors: {},
                        })
                      }
                      className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-colors"
                      style={{
                        backgroundColor: selected ? theme.surfaceAlt : 'transparent',
                        boxShadow: `inset 0 0 0 1px ${selected ? theme.accent : theme.border}`,
                      }}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{preset.name}</span>
                          <span style={{ color: theme.muted }}>·</span>
                          <span style={{ color: theme.muted }}>
                            {preset.variant === 'dark' ? 'Dark' : 'Light'}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[11px]" style={{ color: theme.muted }}>
                          {preset.description}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        {[
                          preset.background,
                          preset.accent,
                          preset.ansi.green,
                          preset.ansi.yellow,
                          preset.ansi.red,
                        ].map((hex, i) => (
                          <span
                            key={i}
                            className="h-3.5 w-3.5 rounded-sm"
                            style={{
                              backgroundColor: hex,
                              boxShadow: `inset 0 0 0 1px ${theme.border}`,
                            }}
                          />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-2" style={{ borderTop: `1px solid ${theme.border}` }}>
              <div className="mb-3 flex items-center justify-between">
                <span className="font-semibold">Custom Color Overrides</span>
                {hasCustomOverrides && (
                  <button
                    type="button"
                    onClick={onResetCustomColors}
                    className="flex items-center gap-1 text-[11px] font-medium transition-opacity hover:opacity-80"
                    style={{ color: theme.accent }}
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset overrides
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {(
                  [
                    { key: 'background', label: 'Background' },
                    { key: 'surface', label: 'Chrome Surface' },
                    { key: 'foreground', label: 'Foreground' },
                    { key: 'accent', label: 'Accent' },
                    { key: 'cursor', label: 'Cursor' },
                  ] as const
                ).map((item) => (
                  <label
                    key={item.key}
                    className="flex cursor-pointer items-center justify-between rounded-md px-2.5 py-2"
                    style={{
                      backgroundColor: theme.background,
                      boxShadow: `inset 0 0 0 1px ${theme.border}`,
                    }}
                  >
                    <span>{item.label}</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px]" style={{ color: theme.muted }}>
                        {theme[item.key]}
                      </span>
                      <input
                        type="color"
                        value={theme[item.key]}
                        onChange={(e) => onUpdateCustomColor(item.key, e.target.value)}
                        className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0"
                      />
                    </div>
                  </label>
                ))}
              </div>

              <div className="mt-4">
                <div className="mb-2 text-[11px] font-medium" style={{ color: theme.muted }}>
                  ANSI 16-Color Slots
                </div>
                <div className="grid grid-cols-8 gap-1.5">
                  {ANSI_KEYS.map((ansiKey) => (
                    <label
                      key={ansiKey}
                      title={`${ansiKey}: ${theme.ansi[ansiKey]}`}
                      className="flex cursor-pointer flex-col items-center gap-1"
                    >
                      <input
                        type="color"
                        value={theme.ansi[ansiKey]}
                        onChange={(e) => onUpdateAnsiColor(ansiKey, e.target.value)}
                        className="h-7 w-full cursor-pointer rounded border-0 bg-transparent p-0"
                      />
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}

        {activeTab === 'font' && (
          <div className="space-y-5">
            <div>
              <label className="mb-2 block font-semibold">Monospace Font Family</label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'jetbrains', label: 'JetBrains Mono' },
                    { id: 'ibm', label: 'IBM Plex Mono' },
                    { id: 'fira', label: 'Fira Code' },
                    { id: 'system', label: 'System Mono' },
                  ] as Array<{ id: FontFamilyId; label: string }>
                ).map((f) => {
                  const active = settings.fontFamily === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => onUpdateSettings({ fontFamily: f.id })}
                      className="rounded-md px-3 py-2 text-left text-xs font-medium transition-colors"
                      style={{
                        backgroundColor: active ? theme.surfaceAlt : theme.background,
                        boxShadow: `inset 0 0 0 1px ${active ? theme.accent : theme.border}`,
                      }}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <SliderField
              label="Font Size"
              valueDisplay={`${settings.fontSize.toFixed(1)} px`}
              min={11}
              max={20}
              step={0.5}
              value={settings.fontSize}
              theme={theme}
              onChange={(v) => onUpdateSettings({ fontSize: v })}
            />

            <SliderField
              label="Line Height"
              valueDisplay={`${settings.lineHeight.toFixed(2)}×`}
              min={1.2}
              max={1.85}
              step={0.05}
              value={settings.lineHeight}
              theme={theme}
              onChange={(v) => onUpdateSettings({ lineHeight: v })}
            />

            <SliderField
              label="Cell Padding"
              valueDisplay={`${settings.padding} px`}
              min={6}
              max={28}
              step={2}
              value={settings.padding}
              theme={theme}
              onChange={(v) => onUpdateSettings({ padding: v })}
            />

            <div>
              <label className="mb-2 block font-semibold">Cursor Shape</label>
              <div className="grid grid-cols-3 gap-2">
                {(['block', 'beam', 'underline'] as CursorShape[]).map((shape) => {
                  const active = settings.cursorShape === shape;
                  return (
                    <button
                      key={shape}
                      type="button"
                      onClick={() => onUpdateSettings({ cursorShape: shape })}
                      className="rounded-md py-2 text-center text-xs font-medium capitalize transition-colors"
                      style={{
                        backgroundColor: active ? theme.surfaceAlt : theme.background,
                        boxShadow: `inset 0 0 0 1px ${active ? theme.accent : theme.border}`,
                      }}
                    >
                      {shape}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5 pt-2" style={{ borderTop: `1px solid ${theme.border}` }}>
              <ToggleRow
                label="Cursor Blink"
                description="Animate active cursor at 1Hz"
                checked={settings.cursorBlink}
                theme={theme}
                onChange={(v) => onUpdateSettings({ cursorBlink: v })}
              />
              <ToggleRow
                label="Font Ligatures"
                description="Render programming ligatures (->, !=, ===)"
                checked={settings.ligatures}
                theme={theme}
                onChange={(v) => onUpdateSettings({ ligatures: v })}
              />
              <ToggleRow
                label="Copy on Select"
                description="Copy text to Wayland clipboard upon drag selection"
                checked={settings.copyOnSelect}
                theme={theme}
                onChange={(v) => onUpdateSettings({ copyOnSelect: v })}
              />
              <ToggleRow
                label="Visual Bell Flash"
                description="Subtle focus-border flash on terminal bell"
                checked={settings.bellMode === 'visual'}
                theme={theme}
                onChange={(v) => onUpdateSettings({ bellMode: v ? 'visual' : 'none' })}
              />
            </div>
          </div>
        )}

        {activeTab === 'wayland' && (
          <div className="space-y-5">
            <SliderField
              label="Window Opacity"
              valueDisplay={`${Math.round(settings.opacity * 100)}%`}
              min={0.62}
              max={1}
              step={0.02}
              value={settings.opacity}
              theme={theme}
              onChange={(v) => onUpdateSettings({ opacity: v })}
            />

            <SliderField
              label="Wayland Backdrop Blur"
              valueDisplay={`${settings.blurPx} px`}
              min={0}
              max={28}
              step={2}
              value={settings.blurPx}
              theme={theme}
              onChange={(v) => onUpdateSettings({ blurPx: v })}
            />

            <div>
              <label className="mb-2 block font-semibold">iced Rendering Backend</label>
              <div className="space-y-1.5">
                {(
                  [
                    {
                      id: 'wgpu-vulkan',
                      label: 'wgpu · Vulkan (Recommended)',
                      desc: 'Native Wayland swapchain with Mailbox low-latency presentation.',
                    },
                    {
                      id: 'wgpu-gl',
                      label: 'wgpu · OpenGL ES 3.2',
                      desc: 'Hardware GPU fallback for older Mesa Linux drivers.',
                    },
                    {
                      id: 'tiny-skia',
                      label: 'tiny-skia · CPU Renderer',
                      desc: 'Software rasterizer for headless or virtualized Wayland compositors.',
                    },
                  ] as Array<{ id: WaylandRenderer; label: string; desc: string }>
                ).map((item) => {
                  const active = settings.waylandRenderer === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onUpdateSettings({ waylandRenderer: item.id })}
                      className="w-full rounded-lg px-3 py-2.5 text-left transition-colors"
                      style={{
                        backgroundColor: active ? theme.surfaceAlt : theme.background,
                        boxShadow: `inset 0 0 0 1px ${active ? theme.accent : theme.border}`,
                      }}
                    >
                      <div className="font-medium">{item.label}</div>
                      <div className="mt-0.5 text-[11px]" style={{ color: theme.muted }}>
                        {item.desc}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5 pt-2" style={{ borderTop: `1px solid ${theme.border}` }}>
              <ToggleRow
                label="Fractional Scaling"
                description="Use wp_fractional_scale_v1 for crisp HiDPI glyph subpixels"
                checked={settings.waylandFractionalScaling}
                theme={theme}
                onChange={(v) => onUpdateSettings({ waylandFractionalScaling: v })}
              />
              <ToggleRow
                label="Server-Side Decorations"
                description="Request xdg-decoration from compositor instead of CSD"
                checked={settings.waylandServerSideDecorations}
                theme={theme}
                onChange={(v) => onUpdateSettings({ waylandServerSideDecorations: v })}
              />
            </div>

            <div className="pt-2" style={{ borderTop: `1px solid ${theme.border}` }}>
              <button
                type="button"
                onClick={() => onUpdateSettings(DEFAULT_SETTINGS)}
                className="flex w-full items-center justify-center gap-2 rounded-md py-2 text-xs font-medium transition-colors hover:bg-white/10"
                style={{
                  boxShadow: `inset 0 0 0 1px ${theme.border}`,
                  color: theme.muted,
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset All Appearance Settings
              </button>
            </div>
          </div>
        )}

        {activeTab === 'keybinds' && (
          <div className="space-y-5">
            {KEYBIND_CATEGORIES.map((category) => {
              const items = filteredKeybinds.filter((d) => d.category === category);
              if (items.length === 0) return null;

              return (
                <div key={category}>
                  <div
                    className="mb-2 text-[11px] font-semibold"
                    style={{ color: theme.muted }}
                  >
                    {category}
                  </div>
                  <div className="divide-y" style={{ borderColor: theme.border }}>
                    {items.map((def) => {
                      const isRecording = recordingAction === def.action;
                      const current = keybinds[def.action];
                      const isModified = current !== DEFAULT_KEYBINDS[def.action];

                      return (
                        <div
                          key={def.action}
                          className="flex items-center justify-between gap-3 py-2"
                          style={{ borderColor: theme.border }}
                        >
                          <div className="min-w-0">
                            <div className="truncate font-medium">{def.label}</div>
                            {isModified && (
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateKeybind(def.action, DEFAULT_KEYBINDS[def.action])
                                }
                                className="text-[10.5px] transition-opacity hover:opacity-80"
                                style={{ color: theme.accent }}
                              >
                                Reset to {formatComboLabel(DEFAULT_KEYBINDS[def.action])}
                              </button>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              setConflictMsg(null);
                              setRecordingAction(isRecording ? null : def.action);
                            }}
                            className="shrink-0 rounded-md px-2.5 py-1 font-mono text-[11px] whitespace-nowrap transition-colors"
                            style={{
                              backgroundColor: isRecording ? theme.accent : theme.background,
                              color: isRecording
                                ? theme.variant === 'dark'
                                  ? '#0b0e14'
                                  : '#ffffff'
                                : theme.foreground,
                              boxShadow: `inset 0 0 0 1px ${
                                isRecording ? theme.accent : theme.border
                              }`,
                            }}
                          >
                            {isRecording ? 'Press keys...' : formatComboLabel(current)}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
};

interface SliderFieldProps {
  label: string;
  valueDisplay: string;
  min: number;
  max: number;
  step: number;
  value: number;
  theme: TerminalTheme;
  onChange: (value: number) => void;
}

const SliderField: React.FC<SliderFieldProps> = ({
  label,
  valueDisplay,
  min,
  max,
  step,
  value,
  theme,
  onChange,
}) => (
  <div>
    <div className="mb-1.5 flex items-center justify-between">
      <span className="font-semibold">{label}</span>
      <span className="font-mono text-[11px] tabular-nums" style={{ color: theme.muted }}>
        {valueDisplay}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="h-1.5 w-full cursor-pointer appearance-none rounded-full"
      style={{
        backgroundColor: theme.border,
        accentColor: theme.accent,
      }}
    />
  </div>
);

interface ToggleRowProps {
  label: string;
  description: string;
  checked: boolean;
  theme: TerminalTheme;
  onChange: (next: boolean) => void;
}

const ToggleRow: React.FC<ToggleRowProps> = ({ label, description, checked, theme, onChange }) => (
  <div className="flex items-center justify-between gap-3">
    <div className="min-w-0">
      <div className="font-medium">{label}</div>
      <div className="text-[11px]" style={{ color: theme.muted }}>
        {description}
      </div>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="relative h-5 w-9 shrink-0 rounded-full transition-colors"
      style={{
        backgroundColor: checked ? theme.accent : theme.border,
      }}
    >
      <span
        className="block h-3.5 w-3.5 rounded-full transition-transform"
        style={{
          backgroundColor: theme.variant === 'dark' ? '#0b0e14' : '#ffffff',
          transform: checked ? 'translateX(19px)' : 'translateX(3px)',
        }}
      />
    </button>
  </div>
);
