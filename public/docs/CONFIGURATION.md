# Configuration Reference

NexShell reads its configuration from:

```text
~/.config/nexshell/nexshell.toml
```

(or `$XDG_CONFIG_HOME/nexshell/nexshell.toml` when `XDG_CONFIG_HOME` is set). Changes made inside the in-app **Settings** drawer are persisted cleanly to this file.

---

## Complete Default Configuration

```toml
# NexShell Configuration (~/.config/nexshell/nexshell.toml)
# Target: Fedora Linux 45 (Pure Wayland · Rust + iced · Zero Qt / GTK / GDK)

follow_desktop_theme = true

[wayland]
prefer_native_wayland = true
renderer = "wgpu-vulkan"
fractional_scaling = true
server_side_decorations = false
app_id = "nexshell"

[window]
opacity = 0.88
backdrop_blur_px = 18
padding_px = 14

[font]
size = 13.5
line_height = 1.30
ligatures = true

[terminal]
shell = "/bin/bash"
scrollback_lines = 10000
cursor_shape = "block"
cursor_blink = true
copy_on_select = false

[theme]
name = "Obsidian"
description = "Deep basalt neutral surface tuned for crisp Wayland readability."
variant = "dark"
background = "#0d1015"
surface = "#131720"
surface_alt = "#1a202c"
border = "#252d3b"
foreground = "#e5ebf2"
muted = "#8694a8"
accent = "#5ea1ff"
cursor = "#5ea1ff"
ansi = [
  "#1c222d", "#f07178", "#8bd49c", "#f0c674",
  "#6cb6ff", "#c792ea", "#67d4e4", "#d0d8e2",
  "#5c6a7d", "#ff8b92", "#a8e6b7", "#ffd98a",
  "#8cc9ff", "#dcaff7", "#8be6f2", "#f4f8fc"
]

[keybinds]
new_tab = "Ctrl+Shift+T"
close_tab = "Ctrl+Shift+W"
next_tab = "Ctrl+Tab"
prev_tab = "Ctrl+Shift+Tab"
split_vertical = "Ctrl+Shift+D"
split_horizontal = "Ctrl+Shift+E"
close_pane = "Ctrl+Shift+X"
focus_next_pane = "Alt+ArrowRight"
focus_prev_pane = "Alt+ArrowLeft"
toggle_zoom_pane = "Ctrl+Shift+Z"
open_settings = "Ctrl+Shift+,"
open_keybinds = "Ctrl+Shift+K"
font_increase = "Ctrl+="
font_decrease = "Ctrl+-"
font_reset = "Ctrl+0"
clear_terminal = "Ctrl+Shift+L"
copy = "Ctrl+Shift+C"
paste = "Ctrl+Shift+V"
```

---

## Section Breakdown

### Top-Level Options

| Key | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `follow_desktop_theme` | `bool` | `true` | Automatically detects and live-reloads colors, fonts, and corner radius from your Wayland desktop environment. Set `false` to lock to a manual `[theme]`. |

### `[wayland]`

| Key | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `prefer_native_wayland` | `bool` | `true` | Connects directly to the Wayland compositor instead of XWayland. |
| `renderer` | `string` | `"wgpu-vulkan"` | GPU rendering backend (`wgpu-vulkan`). |
| `fractional_scaling` | `bool` | `true` | Enables crisp fractional HiDPI scaling (e.g., 125%, 150%, 175%). |
| `server_side_decorations` | `bool` | `false` | Uses NexShell's minimal client-side top bar when `false`; requests compositor decorations when `true`. |
| `app_id` | `string` | `"nexshell"` | Wayland `xdg_toplevel` application ID for window rules (Hyprland, Sway, Niri, ModernWM, KWin). |

### `[window]`

| Key | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `opacity` | `f32` | `0.88` | Window background opacity (`0.50` – `1.00`). |
| `backdrop_blur_px` | `u32` | `18` | Hint for compositor backdrop blur styling. |
| `padding_px` | `u32` | `14` | Inner workspace padding around output cards and dock. |

### `[font]`

| Key | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `size` | `f32` | `13.5` | Base terminal monospace font size in points (`Ctrl+=` / `Ctrl+-` adjusts dynamically). |
| `line_height` | `f32` | `1.30` | Line height multiplier for terminal rows. |
| `ligatures` | `bool` | `true` | Enables monospace ligature rendering when supported by the active font. |

### `[terminal]`

| Key | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `shell` | `string` | `"/bin/bash"` | Shell executable spawned inside each PTY pane. |
| `scrollback_lines` | `usize` | `10000` | Maximum scrollback history retained per pane. |
| `cursor_shape` | `string` | `"block"` | Cursor appearance: `"block"`, `"beam"`, or `"underline"`. |
| `cursor_blink` | `bool` | `true` | Enables blinking cursor state. |
| `copy_on_select` | `bool` | `false` | Automatically copies selected terminal output to the clipboard. |

### `[theme]`

Stores the active palette tokens (`background`, `surface`, `surface_alt`, `border`, `foreground`, `muted`, `accent`, `cursor`, `variant`) and 16-entry `ansi` color array. See [Theming & Desktop Sync](./THEMING.md) for details.

### `[keybinds]`

Maps action names to keyboard chord strings (e.g., `"Ctrl+Shift+T"`, `"Alt+ArrowRight"`). See [Keyboard Shortcuts](./KEYBINDS.md) for the complete action list.
