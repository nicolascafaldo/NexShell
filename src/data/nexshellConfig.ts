import { KEYBIND_DEFINITIONS } from './keybinds';
import type { KeybindMap, TerminalSettings, TerminalTheme } from '../types/terminal';

export function generateNexShellToml(
  theme: TerminalTheme,
  settings: TerminalSettings,
  keybinds: KeybindMap
): string {
  const fontMap = {
    jetbrains: 'JetBrains Mono',
    ibm: 'IBM Plex Mono',
    fira: 'Fira Code',
    system: 'monospace',
  };

  const keybindEntries = KEYBIND_DEFINITIONS.map(
    (def) => `${def.action.replace(/[A-Z]/g, (m) => `_${m.toLowerCase()}`)} = "${keybinds[def.action]}"`
  ).join('\n');

  return `# NexShell Configuration (~/.config/nexshell/nexshell.toml)
# Target: Fedora Linux 45 (Pure Wayland · Rust + iced · Zero Qt / GTK / GDK)

[wayland]
target_distro = "fedora-45"
prefer_native_wayland = true
renderer = "${settings.waylandRenderer}"
fractional_scaling = ${settings.waylandFractionalScaling}
server_side_decorations = ${settings.waylandServerSideDecorations}
present_mode = "mailbox"
app_id = "nexshell"
toolkit = "iced-pure-wayland"

[window]
layout = "command-blocks"
opacity = ${settings.opacity.toFixed(2)}
backdrop_blur_px = ${settings.blurPx}
padding_px = ${settings.padding}
dynamic_title = true

[font]
ui_family = "Plus Jakarta Sans"
mono_family = "${fontMap[settings.fontFamily]}"
size = ${settings.fontSize.toFixed(1)}
line_height = ${settings.lineHeight.toFixed(2)}
ligatures = ${settings.ligatures}

[terminal]
shell = "/bin/bash"
scrollback_lines = ${settings.scrollbackLimit}
cursor_shape = "${settings.cursorShape}"
cursor_blink = ${settings.cursorBlink}
copy_on_select = ${settings.copyOnSelect}
bell_mode = "${settings.bellMode}"

[theme]
name = "${theme.name}"
variant = "${theme.variant}"
background = "${theme.background}"
surface = "${theme.surface}"
border = "${theme.border}"
foreground = "${theme.foreground}"
muted = "${theme.muted}"
accent = "${theme.accent}"
cursor = "${theme.cursor}"
selection_background = "${theme.selectionBg}"
selection_foreground = "${theme.selectionFg}"

[theme.ansi]
black = "${theme.ansi.black}"
red = "${theme.ansi.red}"
green = "${theme.ansi.green}"
yellow = "${theme.ansi.yellow}"
blue = "${theme.ansi.blue}"
magenta = "${theme.ansi.magenta}"
cyan = "${theme.ansi.cyan}"
white = "${theme.ansi.white}"
bright_black = "${theme.ansi.brightBlack}"
bright_red = "${theme.ansi.brightRed}"
bright_green = "${theme.ansi.brightGreen}"
bright_yellow = "${theme.ansi.brightYellow}"
bright_blue = "${theme.ansi.brightBlue}"
bright_magenta = "${theme.ansi.brightMagenta}"
bright_cyan = "${theme.ansi.brightCyan}"
bright_white = "${theme.ansi.brightWhite}"

[keybinds]
${keybindEntries}
`;
}
