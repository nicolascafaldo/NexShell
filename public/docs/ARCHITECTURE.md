# Architecture Overview

NexShell is designed as a lean, pure-Wayland Rust application with zero legacy toolkit bindings (`GTK`, `GDK`, `Qt`) and direct GPU-accelerated terminal cell rendering.

---

## Crate & Module Layout

```text
nexshell/
├── Cargo.toml                 # iced 0.13 (wgpu/tokio/canvas), portable-pty 0.8, vt100 0.15.2
├── nexshell.toml              # Default user configuration template
├── install.sh                 # Fedora 45 RPM/DNF build and installation script
├── packaging/
│   ├── nexshell.spec          # Fedora 45 RPM spec file
│   └── nexshell.desktop       # Wayland XDG desktop entry
└── src/
    ├── main.rs                # Entrypoint, Wayland setup, iced application bootstrap
    ├── app.rs                 # App state, tabs, split workspace, floating prompt dock, Settings drawer
    ├── wayland/
    │   └── mod.rs             # Pure Wayland environment detection & window settings
    ├── terminal/
    │   ├── mod.rs             # Terminal pane abstraction
    │   ├── pty.rs             # portable-pty shell spawning, bashrc wrapper, OSC cwd tracking
    │   ├── canvas.rs          # GPU canvas VT100 cell renderer (256-color + truecolor + cursor)
    │   └── input.rs           # Keyboard-to-VT100 escape sequence encoder
    ├── layout/
    │   ├── mod.rs             # Layout exports
    │   └── pane_tree.rs       # Binary split-pane tree (vertical/horizontal split, focus, zoom)
    └── config/
        ├── mod.rs             # TOML config load/save (~/.config/nexshell/nexshell.toml)
        ├── theme.rs           # 8 built-in themes + xterm-256color/truecolor resolver
        ├── desktop_theme.rs   # Pure-Rust desktop theme/font/radius scanner + hot-reload fingerprint
        └── keybinds.rs        # Chord parser and action dispatcher
```

---

## Rendering & Terminal Pipeline

1. **PTY Backend (`src/terminal/pty.rs`)**:
   - Spawns `/bin/bash` inside a real OS pseudo-terminal via `portable-pty`, setting `TERM=xterm-256color` and `COLORTERM=truecolor`.
   - Dynamically resizes PTY rows and columns whenever the window resizes or split panes change.
   - Uses a lightweight cached `bashrc` wrapper (`~/.cache/nexshell/bashrc`) that preserves `/etc/bashrc`, `~/.bashrc`, and all user aliases while suppressing duplicate prompt clutter inside the upper output card and emitting OSC 0 working-directory updates for the bottom prompt dock.

2. **VT100 State Machine & GPU Canvas (`src/terminal/canvas.rs`)**:
   - Feeds raw PTY byte streams into `vt100::Parser` (`=0.15.2`) with configurable scrollback (`10,000` lines default).
   - Renders batched text runs, background cells, inverse video, bold/underline/italic attributes, full 24-bit RGB truecolor, xterm-256color lookup tables, and block/beam/underline cursors onto an `iced::widget::Canvas` backed by `wgpu` on Vulkan.

3. **Recursive Split-Pane Tree (`src/layout/pane_tree.rs`)**:
   - Models each tab's workspace as a binary tree of `Leaf(PaneId)` and `Split { direction, first, second }` nodes.
   - Supports arbitrary vertical/horizontal splits, pane closing with automatic sibling promotion, directional focus cycling, and single-pane zoom.

4. **Zero-Toolkit Desktop Theme Sync (`src/config/desktop_theme.rs`)**:
   - Reads XDG CSS/INI/TOML/JSON theme files directly in Rust without linking GTK or Qt shared libraries.
   - Computes an FNV-1a metadata fingerprint over watched theme paths every 3 seconds so desktop theme switches propagate live with negligible CPU overhead.
