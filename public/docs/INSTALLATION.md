# Installation Guide (Fedora Linux 45)

NexShell is built and packaged specifically for **Fedora Linux 45** using native Fedora system libraries, `rpmbuild`, and `dnf`. It runs natively on Wayland with Vulkan (`wgpu`) and requires **no Qt, GTK, or GDK** libraries.

---

## System Requirements

| Requirement | Minimum / Target |
| :--- | :--- |
| **Operating System** | Fedora Linux 45 (`x86_64` or `aarch64`) |
| **Display Server** | Wayland compositor (GNOME Mutter, KDE KWin, Hyprland, Sway, Niri, ModernWM) |
| **Graphics API** | Vulkan-capable GPU driver (`vulkan-loader`) |
| **Shell** | GNU `bash` (`/bin/bash` default; configurable in `nexshell.toml`) |
| **Build Toolchain** | `rust >= 1.82`, `cargo`, `gcc`, `pkgconf-pkg-config`, `rpm-build` |

### System Dependencies Installed Automatically

`./install.sh` checks installed RPMs and only installs missing packages via `dnf`:

- `rust`
- `cargo`
- `gcc`
- `pkgconf-pkg-config`
- `rpm-build`
- `wayland-devel`
- `libxkbcommon-devel`
- `vulkan-loader-devel`
- `bash`

Runtime dependencies declared by `packaging/nexshell.spec`:
- `bash`, `libwayland-client`, `libxkbcommon`, `vulkan-loader`

---

## Install from `nexshell-fedora45.zip`

1. Download `nexshell-fedora45.zip` from [`downloads.html`](../downloads.html) or the repository root.
2. Verify the archive integrity (optional, recommended):
   ```bash
   sha256sum nexshell-fedora45.zip
   ```
3. Unpack, build the native RPM, install via `dnf`, and launch:
   ```bash
   unzip nexshell-fedora45.zip
   cd nexshell
   chmod +x install.sh
   ./install.sh --run
   ```

### What `install.sh` Does

1. Verifies `dnf` is present and installs any missing Fedora RPM build dependencies.
2. Reads the active release version dynamically from `packaging/nexshell.spec`.
3. Packages a clean source tarball into `~/rpmbuild/SOURCES/nexshell-<version>.tar.gz`.
4. Runs `rpmbuild -bb ~/rpmbuild/SPECS/nexshell.spec` with release LTO optimizations (`opt-level = 3`, `lto = "thin"`, `strip = true`).
5. Installs (or reinstalls) the resulting `.rpm` using `sudo dnf install -y` / `sudo dnf reinstall -y`.
6. Seeds `~/.config/nexshell/nexshell.toml` if you do not already have a user configuration file.

### Installed Paths

| Path | Purpose |
| :--- | :--- |
| `/usr/bin/nexshell` | Native Rust + Wayland executable |
| `/usr/share/applications/nexshell.desktop` | Wayland desktop launcher entry |
| `/etc/skel/.config/nexshell/nexshell.toml` | System default config template |
| `~/.config/nexshell/nexshell.toml` | Active per-user configuration |

---

## Installer Command Options

```bash
./install.sh              # Build RPM and install via dnf
./install.sh --run        # Build, install via dnf, and launch NexShell
./install.sh --build-only # Build the .rpm without installing
./install.sh --uninstall  # Remove nexshell cleanly via dnf
./install.sh --help       # Print usage summary
```

---

## Troubleshooting

### Vulkan Adapter Not Found
Ensure your Mesa or vendor Vulkan ICD package is installed:
```bash
sudo dnf install -y mesa-vulkan-drivers vulkan-tools
vulkaninfo --summary
```

### Launching Under a Wayland Compositor
Verify `WAYLAND_DISPLAY` is set in your session:
```bash
echo "$WAYLAND_DISPLAY"
```
NexShell prefers native Wayland by default (`prefer_native_wayland = true` in `[wayland]`) and advertises `app_id = "nexshell"` for compositor window rules.

### Rebuilding After Local Source Edits
Simply re-run `./install.sh --run` inside the extracted `nexshell/` directory. `install.sh` automatically rebuilds the tarball and runs `sudo dnf reinstall -y` with the fresh RPM.
