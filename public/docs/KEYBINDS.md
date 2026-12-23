# Keyboard Shortcuts

All workspace keybinds are configurable in `~/.config/nexshell/nexshell.toml` under `[keybinds]` or via **Settings → Keybinds** (`Ctrl+Shift+K`).

> **Compositor Safety:** NexShell intentionally ignores chords containing the `Super`/`Logo` key so your Wayland window manager shortcuts (Hyprland, Sway, Niri, GNOME, KDE, ModernWM) are never intercepted.

---

## Default Workspace Keybinds

### Tabs

| Action | Default Shortcut | Config Key |
| :--- | :--- | :--- |
| New Tab | `Ctrl+Shift+T` | `new_tab` |
| Close Active Tab | `Ctrl+Shift+W` | `close_tab` |
| Next Tab | `Ctrl+Tab` | `next_tab` |
| Previous Tab | `Ctrl+Shift+Tab` | `prev_tab` |

### Split Panes

| Action | Default Shortcut | Config Key |
| :--- | :--- | :--- |
| Split Vertically (Right) | `Ctrl+Shift+D` | `split_vertical` |
| Split Horizontally (Down) | `Ctrl+Shift+E` | `split_horizontal` |
| Close Active Pane | `Ctrl+Shift+X` | `close_pane` |
| Focus Next Pane | `Alt+ArrowRight` | `focus_next_pane` |
| Focus Previous Pane | `Alt+ArrowLeft` | `focus_prev_pane` |
| Toggle Pane Zoom | `Ctrl+Shift+Z` | `toggle_zoom_pane` |

### Terminal, Clipboard & View

| Action | Default Shortcut | Config Key |
| :--- | :--- | :--- |
| Copy Terminal Output | `Ctrl+Shift+C` | `copy` |
| Paste from Clipboard | `Ctrl+Shift+V` | `paste` |
| Clear Terminal Screen | `Ctrl+Shift+L` | `clear_terminal` |
| Increase Font Size | `Ctrl+=` | `font_increase` |
| Decrease Font Size | `Ctrl+-` | `font_decrease` |
| Reset Font Size | `Ctrl+0` | `font_reset` |
| Open Settings Drawer | `Ctrl+Shift+,` | `open_settings` |
| Open Keybinds Tab | `Ctrl+Shift+K` | `open_keybinds` |

---

## Standard Terminal Control Signals

Even when typing in the floating bottom prompt dock, standard POSIX terminal control chords work as expected:

| Shortcut | Behavior |
| :--- | :--- |
| `Ctrl+C` | Sends `SIGINT` (`0x03`) directly to the running process in the active PTY |
| `Ctrl+L` | Clears the terminal viewport (`0x0c`) |
| `Ctrl+D` | Sends `EOF` (`0x04`) in Direct PTY / interactive mode |
| `Ctrl+Z` | Sends `SIGTSTP` (`0x1a`) to suspend the active foreground job |
| `Up` / `Down` | Cycles command history in the prompt dock (or sends arrow escape sequences in full-screen TUIs) |
| `Enter` | Executes the command in the active pane's real `bash` PTY |

### Automatic TUI Handoff

When an application switches to the alternate screen buffer (`htop`, `vim`, `nano`, `cmatrix`, `less`, `btop`), NexShell automatically routes all keystrokes directly to the PTY so navigation, arrows, function keys, and exit chords (`q`, `Esc`, `Ctrl+C`) behave identically to a classic terminal. When the TUI exits, focus returns smoothly to the bottom prompt dock.
