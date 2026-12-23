# Theming & Automatic Desktop Sync

NexShell includes a pure-Rust Linux/Wayland desktop style engine (`src/config/desktop_theme.rs`) that automatically adopts your desktop's colors, light/dark polarity, UI & monospace fonts, and window corner radius—**without linking GTK, GDK, or Qt**.

![NexShell Settings Drawer and Desktop Theme Sync](screenshots/nexshell-settings-themes.jpg)

---

## How Automatic Desktop Sync Works

When `follow_desktop_theme = true` is active (the default):

1. **Startup Detection**: NexShell inspects standard XDG theme and style files in priority order to assemble a complete surface, text, border, accent, and ANSI palette.
2. **3-Second Live Hot-Reload**: A lightweight file metadata fingerprint (size + modification timestamp) polls watched desktop theme files every 3 seconds. When you switch light/dark mode, apply a new Pywal/Wallust wallpaper palette, or update your compositor theme, NexShell updates live with zero restart required.
3. **In-App Controls**: Open **Settings → Themes** (`Ctrl+Shift+,`) to see the active detected theme source, toggle **Desktop Auto**, trigger an immediate **Resync**, or pick any built-in palette manually.

---

## Supported Desktop Theme Sources

NexShell checks sources in the following priority order:

| Priority | Source | Watched Paths / Interface |
| :--- | :--- | :--- |
| 1 | **Explicit NexShell Override** | `~/.config/nexshell/desktop-colors.toml` |
| 2 | **Pywal / Wallust** | `~/.cache/wal/colors.json`, `~/.cache/wal/colors` |
| 3 | **ModernWM** | `~/.config/modernwm/theme.toml`, `style.css`, `colors.css`, `config.toml` |
| 4 | **GTK4 / GTK3 CSS & Settings** | `~/.config/gtk-4.0/{colors.css,gtk.css,settings.ini}`, `~/.config/gtk-3.0/{colors.css,gtk.css,settings.ini}` |
| 5 | **KDE Plasma / Qt Style** | `~/.config/kdeglobals`, `~/.config/qt6ct/qt6ct.conf`, `~/.config/qt5ct/qt5ct.conf` |
| 6 | **Waybar CSS** | `~/.config/waybar/colors.css`, `~/.config/waybar/style.css` |
| 7 | **Compositor Rounding & GNOME** | Hyprland / Niri corner radius configs and `gsettings` (`color-scheme`, `font-name`, `monospace-font-name`) |

### Polarity & Contrast Safeguards

- Background luminance automatically determines `dark` vs. `light` polarity.
- Surface elevation (`surface`, `surface_alt`), hairline borders (`border`), and muted labels (`muted`) are derived via controlled RGB interpolation when a desktop theme only defines base background/foreground/accent tokens.
- ANSI colors `0..=15` inherit wallpaper/theme ANSI slots when present (e.g., Pywal) and fall back to high-contrast light or dark ANSI palettes so syntax output remains readable on both dark and light desktops.

---

## Built-in Curated Themes

Selecting any built-in palette in **Settings → Themes** applies it immediately and pauses Desktop Auto-Sync until re-enabled:

| Theme | Variant | Background | Surface | Accent |
| :--- | :--- | :--- | :--- | :--- |
| **Obsidian** *(default)* | Dark | `#0d1015` | `#131720` | `#5ea1ff` |
| **Tokyo Night** | Dark | `#1a1b26` | `#1f2335` | `#7aa2f7` |
| **Catppuccin Mocha** | Dark | `#1e1e2e` | `#181825` | `#89b4fa` |
| **Gruvbox Dark** | Dark | `#1d2021` | `#282828` | `#fabd2f` |
| **Nord Polar** | Dark | `#242933` | `#2e3440` | `#88c0d0` |
| **Rosé Pine** | Dark | `#191724` | `#1f1d2e` | `#ebbcba` |
| **Kanagawa Wave** | Dark | `#1f1f28` | `#2a2a37` | `#7e9cd8` |
| **Alabaster Light** | Light | `#f7f8fa` | `#eef0f4` | `#2563eb` |

![NexShell Alabaster Light Theme](screenshots/nexshell-alabaster-light.jpg)

---

## Custom Desktop Color Override

If your compositor or window manager uses a custom theme generator, you can write directly to `~/.config/nexshell/desktop-colors.toml` and NexShell will live-reload it within 3 seconds:

```toml
name = "My Wayland Theme"
variant = "dark"
background = "#0f1117"
surface = "#161922"
surface_alt = "#1e222e"
border = "#2a3040"
foreground = "#e6ecf5"
muted = "#8a94a6"
accent = "#5ea1ff"
cursor = "#5ea1ff"
```
