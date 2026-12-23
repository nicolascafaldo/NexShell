# Terms of Service

**Effective Date:** December 22, 2026  
**Project:** NexShell (Native Wayland Terminal Emulator & Web Documentation)

By downloading, building, installing, or using NexShell, its Fedora RPM packaging scripts, its documentation, or the NexShell web preview and download site (collectively, the "Software"), you agree to the terms below.

---

## 1. Open-Source License Grant

NexShell is distributed as free and open-source software under the **MIT License** (see [LICENSE](./LICENSE)). In the event of any conflict between these Terms of Service and the MIT License with respect to copying, modifying, distributing, or sublicensing the source code, the MIT License governs.

## 2. Local Shell Execution & User Responsibility

NexShell provides a graphical interface to your operating system's shell (such as GNU `bash`) via a local pseudo-terminal (`PTY`).

- Every command you enter or execute inside NexShell runs directly on your machine with your local user permissions (or elevated privileges if you invoke `sudo` or `dnf`).
- You are solely responsible for reviewing and understanding any shell commands, packaging scripts (`install.sh`), or configuration changes before executing them.
- NexShell does not include telemetry, analytics, remote crash reporting, or background network services.

## 3. Desktop Theme & Configuration Access

When `follow_desktop_theme = true` is enabled, NexShell reads local theme and style configuration files from standard XDG directories on your machine (such as `~/.config/` and `~/.cache/wal/`) in read-only mode to synchronize colors, fonts, and corner radius. No files outside `~/.config/nexshell/` and `~/.cache/nexshell/` are created or modified by the application.

## 4. Downloads, Verification & Web Preview

- Official source archives (such as `nexshell-fedora45.zip`) are provided with published SHA-256 checksums on [`downloads.html`](./downloads.html). You are encouraged to verify checksums before building or installing packages.
- The browser-based interactive preview is provided for visual evaluation and configuration testing only; it simulates terminal output locally in your browser and does not execute commands on your host operating system.

## 5. No Warranty & Limitation of Liability

THE SOFTWARE AND ASSOCIATED DOCUMENTATION ARE PROVIDED **"AS IS"**, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, AND NON-INFRINGEMENT.

IN NO EVENT SHALL THE AUTHORS, MAINTAINERS, OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, WITHOUT LIMITATION, DATA LOSS, SYSTEM MISCONFIGURATION, OR SERVICE INTERRUPTION) ARISING IN ANY WAY OUT OF THE USE OF THE SOFTWARE.

## 6. Trademarks & Third-Party Notices

- **Fedora** is a trademark of Red Hat, Inc.
- **Wayland** is a project of the freedesktop.org community.
- **Rust** and **Cargo** are trademarks of the Rust Foundation.
- **Vulkan** is a registered trademark of the Khronos Group Inc.

NexShell is an independent open-source project and is not affiliated with, endorsed by, or sponsored by Red Hat, Inc., the Rust Foundation, or the Khronos Group.

## 7. Updates to These Terms

These Terms of Service may be updated alongside new releases of NexShell. Revisions take effect when committed to this repository and published with the updated effective date above.
