import type { VirtualDir, VirtualFile, VirtualNode } from '../types/terminal';

function file(name: string, content: string, mode = '-rw-r--r--', modified = 'Dec 22 00:30'): VirtualFile {
  return { type: 'file', name, content, mode, modified };
}

function dir(name: string, children: Record<string, VirtualNode>, mode = 'drwxr-xr-x', modified = 'Dec 22 00:30'): VirtualDir {
  return { type: 'dir', name, mode, modified, children };
}

export function createInitialVfs(initialToml: string): VirtualDir {
  return dir('/', {
    home: dir('home', {
      user: dir('user', {
        '.bashrc': file(
          '.bashrc',
          `export EDITOR=nvim
export WAYLAND_DISPLAY=wayland-1
export XDG_SESSION_TYPE=wayland
export COLORTERM=truecolor
export TERM=xterm-256color

alias ll="ls -la"
alias la="ls -a"
alias gs="git status"
alias cb="cargo build --release"
`
        ),
        '.config': dir('.config', {
          nexshell: dir('nexshell', {
            'nexshell.toml': file('nexshell.toml', initialToml),
          }),
        }),
        projects: dir('projects', {
          nexshell: dir('nexshell', {
            'Cargo.toml': file(
              'Cargo.toml',
              `[package]
name = "nexshell"
version = "0.5.0"
edition = "2021"
description = "Wayland-native Linux terminal for Fedora 45 built with Rust and iced"

[dependencies]
iced = { version = "0.13", default-features = false, features = ["wgpu", "tokio", "fira-sans"] }
portable-pty = "0.8"
serde = { version = "1.0", features = ["derive"] }
toml = "0.8"
dirs = "5.0"
`
            ),
            'README.md': file(
              'README.md',
              `# NexShell

A Wayland-native, GPU-accelerated Linux terminal emulator written in Rust with iced.

## Features
- Native Wayland backend via iced + wgpu (Vulkan)
- Fractional scaling and compositor backdrop blur support
- Dynamic split panes and multi-tab workflow management
- Hot-reloaded TOML themes and customizable keybinds

## Build
cargo build --release
`
            ),
            src: dir('src', {
              'main.rs': file(
                'main.rs',
                `mod app;
mod config;
mod layout;
mod terminal;
mod wayland;

use app::NexShellApp;
use config::NexShellConfig;

fn main() -> iced::Result {
    wayland::configure_wayland_environment();
    let config = NexShellConfig::load_or_default();

    iced::application(NexShellApp::title, NexShellApp::update, NexShellApp::view)
        .subscription(NexShellApp::subscription)
        .theme(NexShellApp::theme)
        .window(wayland::window_settings(&config))
        .antialiasing(true)
        .run_with(move || NexShellApp::new(config))
}
`
              ),
              'app.rs': file(
                'app.rs',
                `// Main iced MVU state: tabs, split-pane trees, keybind router, and PTY subscriptions.
`
              ),
            }),
            packaging: dir('packaging', {
              'nexshell.desktop': file(
                'nexshell.desktop',
                `[Desktop Entry]
Type=Application
Name=NexShell
Comment=Wayland-native Rust and iced terminal emulator
Exec=nexshell
Icon=utilities-terminal
Terminal=false
Categories=System;TerminalEmulator;
StartupWMClass=nexshell
`
              ),
            }),
          }),
        }),
        notes: dir('notes', {
          'wayland-checklist.md': file(
            'wayland-checklist.md',
            `Wayland Native Checklist
- wp_fractional_scale_v1 enabled
- xdg-shell client-side decorations with resize handles
- zwp_text_input_v3 IME support
- wgpu Vulkan swapchain with Fifo / Mailbox present mode
- Primary selection & Wayland clipboard integration
`
          ),
        }),
      }),
    }),
    etc: dir('etc', {
      'os-release': file(
        'os-release',
        `NAME="Fedora Linux"
VERSION="45 (Workstation Edition)"
ID=fedora
VERSION_ID=45
PRETTY_NAME="Fedora Linux 45 (Workstation Edition)"
ANSI_COLOR="0;38;2;60;110;180"
HOME_URL="https://fedoraproject.org/"
SUPPORT_URL="https://ask.fedoraproject.org/"
VARIANT="Workstation Edition"
VARIANT_ID=workstation
`
      ),
      hostname: file('hostname', 'fedora45-workstation\n'),
    }),
    var: dir('var', {
      log: dir('log', {
        'wayland.log': file(
          'wayland.log',
          `[00:14:02.114] wl_display@1 connected via /run/user/1000/wayland-1
[00:14:02.118] wl_compositor v6 bound
[00:14:02.119] xdg_wm_base v6 bound
[00:14:02.121] wp_fractional_scale_manager_v1 bound (scale=1.25)
[00:14:02.142] wgpu adapter: AMD Radeon RX 7800 XT (Vulkan 1.3.296)
[00:14:02.149] iced_wgpu surface configured (Mailbox, Bgra8UnormSrgb)
`
        ),
      }),
    }),
  });
}

export function normalizePath(inputPath: string, cwd: string, home = '/home/user'): string {
  let raw = inputPath.trim();
  if (!raw || raw === '~') return home;
  if (raw.startsWith('~/')) {
    raw = `${home}/${raw.slice(2)}`;
  }
  const combined = raw.startsWith('/') ? raw : `${cwd}/${raw}`;
  const parts = combined.split('/');
  const stack: string[] = [];
  for (const part of parts) {
    if (!part || part === '.') continue;
    if (part === '..') {
      stack.pop();
    } else {
      stack.push(part);
    }
  }
  return '/' + stack.join('/');
}

export function displayPath(absPath: string, home = '/home/user'): string {
  if (absPath === home) return '~';
  if (absPath.startsWith(`${home}/`)) {
    return `~${absPath.slice(home.length)}`;
  }
  return absPath;
}

export function getNode(root: VirtualDir, absPath: string): VirtualNode | null {
  if (absPath === '/') return root;
  const parts = absPath.split('/').filter(Boolean);
  let curr: VirtualNode = root;
  for (const part of parts) {
    if (curr.type !== 'dir') return null;
    const next: VirtualNode | undefined = curr.children[part];
    if (!next) return null;
    curr = next;
  }
  return curr;
}

export function getParentAndName(absPath: string): { parentPath: string; name: string } | null {
  if (absPath === '/') return null;
  const parts = absPath.split('/').filter(Boolean);
  const name = parts.pop()!;
  const parentPath = '/' + parts.join('/');
  return { parentPath, name };
}

export function cloneVfs(node: VirtualDir): VirtualDir {
  return structuredClone(node);
}

export function writeFileInVfs(
  root: VirtualDir,
  absPath: string,
  content: string,
  append = false
): { ok: boolean; error?: string } {
  const info = getParentAndName(absPath);
  if (!info) return { ok: false, error: 'Cannot write to root directory' };
  const parent = getNode(root, info.parentPath);
  if (!parent || parent.type !== 'dir') {
    return { ok: false, error: `No such directory: ${info.parentPath}` };
  }
  const existing = parent.children[info.name];
  if (existing && existing.type === 'dir') {
    return { ok: false, error: `${absPath}: Is a directory` };
  }
  const now = new Date();
  const modified = now.toLocaleDateString('en-US', { month: 'short', day: '2-digit' }) +
    ' ' +
    now.toTimeString().slice(0, 5);
  const nextContent = append && existing?.type === 'file' ? existing.content + content : content;
  parent.children[info.name] = {
    type: 'file',
    name: info.name,
    content: nextContent,
    mode: existing?.mode ?? '-rw-r--r--',
    modified,
  };
  return { ok: true };
}

export function mkdirInVfs(
  root: VirtualDir,
  absPath: string,
  recursive = false
): { ok: boolean; error?: string } {
  const parts = absPath.split('/').filter(Boolean);
  let curr: VirtualDir = root;
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    const isLast = i === parts.length - 1;
    const existing = curr.children[part];
    if (existing) {
      if (existing.type !== 'dir') {
        return { ok: false, error: `Cannot create directory '${absPath}': File exists` };
      }
      if (isLast && !recursive) {
        return { ok: false, error: `mkdir: cannot create directory '${absPath}': File exists` };
      }
      curr = existing;
    } else {
      if (!isLast && !recursive) {
        return { ok: false, error: `mkdir: cannot create directory '${absPath}': No such file or directory` };
      }
      const nextDir = dir(part, {});
      curr.children[part] = nextDir;
      curr = nextDir;
    }
  }
  return { ok: true };
}

export function removeInVfs(
  root: VirtualDir,
  absPath: string,
  recursive = false
): { ok: boolean; error?: string } {
  if (absPath === '/') return { ok: false, error: 'rm: refusing to remove root directory' };
  const info = getParentAndName(absPath);
  if (!info) return { ok: false, error: 'rm: invalid path' };
  const parent = getNode(root, info.parentPath);
  if (!parent || parent.type !== 'dir' || !parent.children[info.name]) {
    return { ok: false, error: `rm: cannot remove '${absPath}': No such file or directory` };
  }
  const target = parent.children[info.name];
  if (target.type === 'dir' && !recursive) {
    return { ok: false, error: `rm: cannot remove '${absPath}': Is a directory (use -r)` };
  }
  delete parent.children[info.name];
  return { ok: true };
}

export function findInVfs(root: VirtualDir, startPath: string, pattern?: string): string[] {
  const node = getNode(root, startPath);
  if (!node) return [];
  const results: string[] = [];
  const regex = pattern
    ? new RegExp('^' + pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', 'i')
    : null;

  function walk(curr: VirtualNode, currPath: string) {
    if (!regex || regex.test(curr.name)) {
      results.push(currPath);
    }
    if (curr.type === 'dir') {
      const keys = Object.keys(curr.children).sort();
      for (const k of keys) {
        const childPath = currPath === '/' ? `/${k}` : `${currPath}/${k}`;
        walk(curr.children[k], childPath);
      }
    }
  }

  walk(node, startPath);
  return results;
}
