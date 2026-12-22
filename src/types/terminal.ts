export type AnsiColorKey =
  | 'black'
  | 'red'
  | 'green'
  | 'yellow'
  | 'blue'
  | 'magenta'
  | 'cyan'
  | 'white'
  | 'brightBlack'
  | 'brightRed'
  | 'brightGreen'
  | 'brightYellow'
  | 'brightBlue'
  | 'brightMagenta'
  | 'brightCyan'
  | 'brightWhite';

export type AnsiPalette = Record<AnsiColorKey, string>;

export interface TerminalTheme {
  id: string;
  name: string;
  description: string;
  variant: 'dark' | 'light';
  background: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  foreground: string;
  muted: string;
  accent: string;
  cursor: string;
  selectionBg: string;
  selectionFg: string;
  ansi: AnsiPalette;
}

export type CursorShape = 'block' | 'beam' | 'underline';
export type FontFamilyId = 'jetbrains' | 'ibm' | 'fira' | 'system';
export type BellMode = 'visual' | 'none';
export type WaylandRenderer = 'wgpu-vulkan' | 'wgpu-gl' | 'tiny-skia';

export interface TerminalSettings {
  themeId: string;
  customColors: Partial<Omit<TerminalTheme, 'id' | 'name' | 'description' | 'variant' | 'ansi'>> & {
    ansi?: Partial<AnsiPalette>;
  };
  fontFamily: FontFamilyId;
  fontSize: number;
  lineHeight: number;
  padding: number;
  opacity: number;
  blurPx: number;
  cursorShape: CursorShape;
  cursorBlink: boolean;
  ligatures: boolean;
  copyOnSelect: boolean;
  scrollbackLimit: number;
  bellMode: BellMode;
  waylandRenderer: WaylandRenderer;
  waylandFractionalScaling: boolean;
  waylandServerSideDecorations: boolean;
}

export type KeybindAction =
  | 'newTab'
  | 'closeTab'
  | 'nextTab'
  | 'prevTab'
  | 'splitVertical'
  | 'splitHorizontal'
  | 'closePane'
  | 'focusNextPane'
  | 'focusPrevPane'
  | 'toggleZoomPane'
  | 'searchScrollback'
  | 'commandPalette'
  | 'openThemes'
  | 'openKeybinds'
  | 'fontIncrease'
  | 'fontDecrease'
  | 'fontReset'
  | 'clearTerminal'
  | 'copySelection'
  | 'pasteClipboard';

export interface KeybindDefinition {
  action: KeybindAction;
  label: string;
  category: 'Tabs' | 'Split Panes' | 'Terminal' | 'Workspace';
  defaultCombo: string;
}

export type KeybindMap = Record<KeybindAction, string>;

export interface AnsiSegment {
  text: string;
  fg?: AnsiColorKey | string;
  bg?: AnsiColorKey | string;
  bold?: boolean;
  dim?: boolean;
  italic?: boolean;
  underline?: boolean;
  inverse?: boolean;
  href?: string;
}

export interface TerminalLine {
  id: string;
  segments: AnsiSegment[];
  isPrompt?: boolean;
}

export interface CommandBlock {
  id: string;
  command: string;
  cwd: string;
  timestamp: string;
  lines: TerminalLine[];
  exitCode: number;
  durationMs: number;
  collapsed?: boolean;
  interrupted?: boolean;
}

export type SplitDirection = 'vertical' | 'horizontal';

export type PaneNode =
  | {
      type: 'leaf';
      paneId: string;
    }
  | {
      type: 'split';
      id: string;
      direction: SplitDirection;
      ratio: number;
      first: PaneNode;
      second: PaneNode;
    };

export interface PaneState {
  id: string;
  cwd: string;
  blocks: CommandBlock[];
  history: string[];
  env: Record<string, string>;
  aliases: Record<string, string>;
  lastExitCode: number;
  processName: string;
  bellCount: number;
}

export interface TabState {
  id: string;
  customTitle: string | null;
  root: PaneNode;
  activePaneId: string;
  zoomedPaneId: string | null;
}

export type DrawerPanel = 'themes' | 'keybinds' | null;

export interface VirtualFile {
  type: 'file';
  name: string;
  content: string;
  mode: string;
  modified: string;
}

export interface VirtualDir {
  type: 'dir';
  name: string;
  mode: string;
  modified: string;
  children: Record<string, VirtualNode>;
}

export type VirtualNode = VirtualFile | VirtualDir;
