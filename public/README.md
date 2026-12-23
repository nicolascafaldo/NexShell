# NexShell

**Wayland-native, GPU-accelerated Linux terminal emulator built in Rust for Fedora Linux 45.**

NexShell pairs a pure-Wayland `iced` + `wgpu` (Vulkan) rendering pipeline with a real `portable-pty` + `vt100` terminal engine, split-pane workspaces, a dedicated two-row floating prompt dock, and automatic desktop theme synchronization—with **zero Qt, zero GTK, and zero GDK** library dependencies.

![NexShell Obsidian Workspace](docs/screenshots/nexshell-obsidian-workspace.png)

---

## Highlights

- **Pure Native Wayland & Vulkan Rendering** — Built on Rust `iced 0.13` (`wgpu-vulkan`), `libwayland-client`, and `libxkbcommon`. Fractional scaling, configurable translucency, and crisp HiDPI text without XWayland or GTK/Qt toolkits.
- **Clean Output Card + Two-Row Prompt Dock** — Separates clean command output in the upper card from the dedicated bottom prompt dock (`user@host cwd · bash`, history, clear, and command input), while seamlessly handing off full-screen TUIs (`htop`, `vim`, `cmatrix`, `btop`) and control chords (`Ctrl+C`, `Ctrl+L`, `Ctrl+Z`, `Ctrl+D`) directly to the PTY.
- **Tabs & Recursive Split Panes** — Split any pane vertically or horizontally, zoom into a single pane, and navigate across sessions with fully customizable keyboard shortcuts.
- **Automatic Desktop Theme & Style Sync** — Detects colors, light/dark polarity, UI/monospace fonts, and window corner radius from Pywal/Wallust, ModernWM, GTK4/GTK3 CSS, KDE `kdeglobals`, Waybar CSS, Hyprland/Niri, and GNOME `gsettings`—with 3-second live hot-reload and zero toolkit dependencies.
- **8 Built-in Curated Themes** — Switch instantly between *Obsidian*, *Tokyo Night*, *Catppuccin Mocha*, *Gruvbox Dark*, *Nord Polar*, *Rosé Pine*, *Kanagawa Wave*, and *Alabaster Light*, or let Desktop Auto-Sync drive the palette.
- **Native Fedora 45 RPM & DNF Installer** — Ships with an RPM `.spec`, `.desktop` entry, default `nexshell.toml`, and a single `./install.sh --run` command that installs via `dnf`.

---

## Screenshots

<table>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/nexshell-obsidian-workspace.png" alt="NexShell Obsidian Workspace" />
      <p align="center"><strong>Obsidian Workspace</strong> · Dual-pane Studio layout with <code>fastfetch</code>, <code>ls -la</code>, <code>git status</code>, and <code>cargo check</code></p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/nexshell-split-panes.png" alt="NexShell Three-Pane Split Layout" />
      <p align="center"><strong>Recursive Split Panes</strong> · Vertical and horizontal splits running <code>fastfetch</code>, <code>cargo check</code>, and <code>wayland-info</code></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/nexshell-settings-themes.png" alt="NexShell Settings Drawer and Built-in Palettes" />
      <p align="center"><strong>Settings Drawer &amp; Palettes</strong> · Zoomed pane with 8 curated themes and live custom color overrides</p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/nexshell-alabaster-light.png" alt="NexShell Alabaster Light Theme" />
      <p align="center"><strong>Alabaster Light</strong> · High-contrast daylight studio palette with crisp syntax readability</p>
    </td>
  </tr>
</table>

---

## Quick Start (Fedora Linux 45)

Download the source bundle from [`downloads.html`](./downloads.html) or grab [`nexshell-fedora45.zip`](./nexshell-fedora45.zip) directly from this repository, then build and install the native RPM package via `dnf`:

```bash
unzip nexshell-fedora45.zip
cd nexshell
chmod +x install.sh
./install.sh --run
```

### Installer Flags

| Command | Action |
| :--- | :--- |
| `./install.sh` | Install missing Fedora build dependencies via `dnf`, build the RPM, and install `nexshell` |
| `./install.sh --run` | Build, install via `dnf`, and launch NexShell natively on Wayland |
| `./install.sh --build-only` | Compile and package the Fedora 45 `.rpm` in `~/rpmbuild/RPMS/` without installing |
| `./install.sh --uninstall` | Remove `nexshell` cleanly via `sudo dnf remove` |

---

## Interactive Web Preview & GitHub Pages Site

This repository also includes:

- **[`downloads.html`](./downloads.html)** — Standalone static download & documentation landing page ready for GitHub Pages, complete with SHA-256 checksum verification, copyable DNF install commands, and screenshot lightbox.
- **Interactive Studio Web Preview** — Run locally with Node.js to preview themes, split panes, keybinds, and settings in the browser:

```bash
npm install
npm run dev
```

---

## Documentation

| Guide | Description |
| :--- | :--- |
| **[Installation Guide](docs/INSTALLATION.md)** | Fedora 45 RPM/DNF installation, system packages, Wayland environment checks, and troubleshooting |
| **[Configuration Reference](docs/CONFIGURATION.md)** | Full `~/.config/nexshell/nexshell.toml` schema covering Wayland, window opacity, fonts, PTY, and themes |
| **[Theming & Desktop Sync](docs/THEMING.md)** | Automatic desktop theme detection sources, hot-reload behavior, custom overrides, and the 8 built-in palettes |
| **[Keyboard Shortcuts](docs/KEYBINDS.md)** | Complete default keybind matrix for tabs, split panes, zoom, font scaling, clipboard, and Direct PTY controls |
| **[Architecture Overview](docs/ARCHITECTURE.md)** | Crate structure, pure-Wayland `wgpu`/Vulkan pipeline, VT100 cell rendering, and bash prompt isolation |

---

## Project Structure

```text
.
├── README.md                  # Repository overview and quick start
├── LICENSE                    # MIT License
├── TERMS.md                   # Terms of Service & software notice
├── downloads.html             # Static GitHub Pages download & docs website
├── nexshell-fedora45.zip      # Native Fedora 45 Rust + RPM source archive (v0.8.0)
├── docs/
│   ├── INSTALLATION.md
│   ├── CONFIGURATION.md
│   ├── THEMING.md
│   ├── KEYBINDS.md
│   ├── ARCHITECTURE.md
│   └── screenshots/           # Application screenshots for Git & Pages
└── src/                       # Interactive browser preview (React + Vite + Tailwind)
```

---

## License & Legal

- **License:** [MIT License](./LICENSE)
- **Terms of Service:** [TERMS.md](./TERMS.md)
- **Downloads Page:** [downloads.html](./downloads.html)
