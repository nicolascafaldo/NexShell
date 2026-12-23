import { BUILTIN_THEMES } from '../data/themes';
import type {
  AnsiSegment,
  PaneState,
  SplitDirection,
  TerminalLine,
  TerminalSettings,
  TerminalTheme,
  VirtualDir,
  VirtualNode,
} from '../types/terminal';
import {
  cloneVfs,
  displayPath,
  findInVfs,
  getNode,
  getParentAndName,
  mkdirInVfs,
  normalizePath,
  removeInVfs,
  writeFileInVfs,
} from './vfs';

let lineCounter = 1;
export function makeLine(segments: AnsiSegment[], isPrompt = false): TerminalLine {
  lineCounter += 1;
  return { id: `ln-${Date.now()}-${lineCounter}`, segments, isPrompt };
}

export function textLine(text: string, fg?: AnsiSegment['fg'], bold?: boolean): TerminalLine {
  return makeLine([{ text, fg, bold }]);
}

export interface ShellActionEffect {
  type:
    | 'clear'
    | 'exitPane'
    | 'setTheme'
    | 'splitPane'
    | 'newTab'
    | 'renameTab'
    | 'openDrawer'
    | 'bell';
  themeId?: string;
  direction?: SplitDirection;
  title?: string;
  drawer?: 'themes' | 'keybinds';
}

export interface ShellExecutionResult {
  lines: TerminalLine[];
  cwd: string;
  env: Record<string, string>;
  aliases: Record<string, string>;
  exitCode: number;
  vfs: VirtualDir;
  effects: ShellActionEffect[];
}

export const KNOWN_COMMANDS = [
  'help',
  'ls',
  'll',
  'la',
  'cd',
  'pwd',
  'cat',
  'head',
  'tail',
  'grep',
  'find',
  'tree',
  'mkdir',
  'touch',
  'rm',
  'cp',
  'mv',
  'echo',
  'clear',
  'whoami',
  'hostname',
  'uname',
  'date',
  'uptime',
  'env',
  'export',
  'unset',
  'alias',
  'history',
  'wc',
  'sort',
  'uniq',
  'rev',
  'df',
  'free',
  'ps',
  'ss',
  'wayland-info',
  'fastfetch',
  'neofetch',
  'cargo',
  'rustc',
  'git',
  'theme',
  'split',
  'tab',
  'nexshell',
  'man',
  'chmod',
  'which',
  'exit',
];

function tokenizeCommand(input: string, env: Record<string, string>): string[] {
  const tokens: string[] = [];
  let current = '';
  let quote: '"' | "'" | null = null;
  let escape = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (escape) {
      current += ch;
      escape = false;
      continue;
    }
    if (ch === '\\' && quote !== "'") {
      escape = true;
      continue;
    }
    if (quote) {
      if (ch === quote) {
        quote = null;
      } else {
        current += ch;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (/\s/.test(ch)) {
      if (current.length > 0) {
        tokens.push(expandEnv(current, env));
        current = '';
      }
      continue;
    }
    current += ch;
  }
  if (current.length > 0) {
    tokens.push(expandEnv(current, env));
  }
  return tokens;
}

function expandEnv(token: string, env: Record<string, string>): string {
  return token.replace(/\$([A-Za-z_?][A-Za-z0-9_]*)/g, (_, key: string) => {
    return env[key] ?? '';
  });
}

function splitTopLevel(input: string, separator: string): string[] {
  const parts: string[] = [];
  let current = '';
  let quote: '"' | "'" | null = null;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (quote) {
      current += ch;
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      current += ch;
      continue;
    }
    if (input.slice(i, i + separator.length) === separator) {
      parts.push(current.trim());
      current = '';
      i += separator.length - 1;
      continue;
    }
    current += ch;
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

function plainTextOfLines(lines: TerminalLine[]): string {
  return lines.map((l) => l.segments.map((s) => s.text).join('')).join('\n');
}

function renderFastfetch(theme: TerminalTheme, settings: TerminalSettings): TerminalLine[] {
  const rendererLabel =
    settings.waylandRenderer === 'wgpu-vulkan'
      ? 'iced_wgpu (Vulkan 1.3)'
      : settings.waylandRenderer === 'wgpu-gl'
        ? 'iced_wgpu (OpenGL ES 3.2)'
        : 'iced_tiny_skia (CPU fallback)';

  const outerBlue = theme.variant === 'dark' ? '#51a2da' : '#3c6eb4';
  const innerAccent = theme.variant === 'dark' ? '#eef6ff' : '#1d4ed8';

  const logoRows: Array<Array<{ text: string; fg?: string; bold?: boolean }>> = [
    [{ text: '     .::::::::.    ', fg: outerBlue, bold: true }],
    [
      { text: '   .:::::', fg: outerBlue, bold: true },
      { text: 'coodc', fg: innerAccent, bold: true },
      { text: '::.  ', fg: outerBlue, bold: true },
    ],
    [
      { text: '  ::::::', fg: outerBlue, bold: true },
      { text: 'dO', fg: innerAccent, bold: true },
      { text: ':::', fg: outerBlue, bold: true },
      { text: 'Od', fg: innerAccent, bold: true },
      { text: '::  ', fg: outerBlue, bold: true },
    ],
    [
      { text: '  ::::::', fg: outerBlue, bold: true },
      { text: 'dO', fg: innerAccent, bold: true },
      { text: ':::::::  ', fg: outerBlue, bold: true },
    ],
    [
      { text: '  :::', fg: outerBlue, bold: true },
      { text: 'coOdOoc', fg: innerAccent, bold: true },
      { text: ':::::  ', fg: outerBlue, bold: true },
    ],
    [
      { text: '  ::', fg: outerBlue, bold: true },
      { text: 'dO', fg: innerAccent, bold: true },
      { text: '::', fg: outerBlue, bold: true },
      { text: 'dO', fg: innerAccent, bold: true },
      { text: ':::::::  ', fg: outerBlue, bold: true },
    ],
    [
      { text: '  ::', fg: outerBlue, bold: true },
      { text: 'dO', fg: innerAccent, bold: true },
      { text: '::', fg: outerBlue, bold: true },
      { text: 'dO', fg: innerAccent, bold: true },
      { text: ':::::::  ', fg: outerBlue, bold: true },
    ],
    [
      { text: '  ::', fg: outerBlue, bold: true },
      { text: "'coOd'", fg: innerAccent, bold: true },
      { text: '::::::   ', fg: outerBlue, bold: true },
    ],
    [{ text: "   '::::::::::'    ", fg: outerBlue, bold: true }],
  ];

  const info: Array<[string, string]> = [
    ['OS', 'Fedora Linux 45 (Workstation Edition) x86_64'],
    ['Kernel', '6.18.2-200.fc45.x86_64'],
    ['Display', 'Wayland native (wayland-1 · wp_fractional_scale_v1)'],
    ['Terminal', 'NexShell (Rust + iced 0.13 · Zero Qt/GDK)'],
    ['Renderer', rendererLabel],
    ['Shell', 'bash 5.2.37'],
    ['Theme', `${theme.name} (${Math.round(settings.opacity * 100)}% opacity)`],
    ['Memory', '2.14 GiB / 32.00 GiB (6.7%)'],
  ];

  const rows: TerminalLine[] = [];
  for (let i = 0; i < info.length; i++) {
    const [k, v] = info[i];
    rows.push(
      makeLine([
        ...logoRows[i],
        { text: `${k}: `, fg: 'blue', bold: true },
        { text: v, fg: undefined },
      ])
    );
  }

  // ANSI color bar swatch line aligned with bottom row of Fedora logo
  const swatchKeys: Array<AnsiSegment['fg']> = [
    'black',
    'red',
    'green',
    'yellow',
    'blue',
    'magenta',
    'cyan',
    'white',
  ];
  rows.push(
    makeLine([
      ...logoRows[8],
      ...swatchKeys.map((k) => ({ text: '███', fg: k })),
    ])
  );

  return rows;
}

export function executeCommandLine(
  rawInput: string,
  pane: PaneState,
  initialVfs: VirtualDir,
  theme: TerminalTheme,
  settings: TerminalSettings
): ShellExecutionResult {
  const vfs = cloneVfs(initialVfs);
  let cwd = pane.cwd;
  const env: Record<string, string> = { ...pane.env, PWD: cwd, '?': String(pane.lastExitCode) };
  const aliases = { ...pane.aliases };
  const outputLines: TerminalLine[] = [];
  const effects: ShellActionEffect[] = [];
  let lastExitCode = 0;

  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { lines: [], cwd, env, aliases, exitCode: 0, vfs, effects };
  }

  // Split by ; first, then &&
  const semiSegments = splitTopLevel(trimmed, ';');

  for (const semiSeg of semiSegments) {
    const andSegments = splitTopLevel(semiSeg, '&&');
    for (const andSeg of andSegments) {
      const pipeSegments = splitTopLevel(andSeg, '|');
      let stdinText: string | null = null;
      let segExit = 0;
      let pipeOut: TerminalLine[] = [];

      for (let pIdx = 0; pIdx < pipeSegments.length; pIdx++) {
        let segment = pipeSegments[pIdx];
        let redirectTarget: string | null = null;
        let redirectAppend = false;

        // Simple output redirection detection (only outside quotes)
        const appendMatch = segment.match(/^(.*?)\s*>>\s*(\S+)$/);
        const writeMatch = !appendMatch ? segment.match(/^(.*?)\s*>\s*(\S+)$/) : null;
        if (appendMatch) {
          segment = appendMatch[1].trim();
          redirectTarget = appendMatch[2].trim();
          redirectAppend = true;
        } else if (writeMatch) {
          segment = writeMatch[1].trim();
          redirectTarget = writeMatch[2].trim();
          redirectAppend = false;
        }

        let tokens = tokenizeCommand(segment, { ...env, PWD: cwd, '?': String(lastExitCode) });
        if (tokens.length === 0) continue;

        // Alias expansion on first token
        if (aliases[tokens[0]]) {
          const aliasTokens = tokenizeCommand(aliases[tokens[0]], env);
          tokens = [...aliasTokens, ...tokens.slice(1)];
        }

        const cmd = tokens[0];
        const args = tokens.slice(1);

        const res = runSingleCommand(
          cmd,
          args,
          stdinText,
          cwd,
          env,
          aliases,
          pane.history,
          vfs,
          theme,
          settings,
          effects
        );

        cwd = res.cwd;
        env.PWD = cwd;
        segExit = res.exitCode;
        pipeOut = res.lines;

        if (redirectTarget) {
          const absTarget = normalizePath(redirectTarget, cwd, env.HOME ?? '/home/user');
          const content = plainTextOfLines(pipeOut) + (pipeOut.length ? '\n' : '');
          const writeRes = writeFileInVfs(vfs, absTarget, content, redirectAppend);
          if (!writeRes.ok) {
            pipeOut = [textLine(writeRes.error ?? 'Redirection failed', 'red')];
            segExit = 1;
          } else {
            pipeOut = [];
          }
        }

        if (pIdx < pipeSegments.length - 1) {
          stdinText = plainTextOfLines(pipeOut);
          pipeOut = [];
        }
      }

      outputLines.push(...pipeOut);
      lastExitCode = segExit;
      env['?'] = String(lastExitCode);

      if (lastExitCode !== 0) break;
    }
  }

  return {
    lines: outputLines,
    cwd,
    env,
    aliases,
    exitCode: lastExitCode,
    vfs,
    effects,
  };
}

function runSingleCommand(
  cmd: string,
  args: string[],
  stdinText: string | null,
  cwd: string,
  env: Record<string, string>,
  aliases: Record<string, string>,
  history: string[],
  vfs: VirtualDir,
  theme: TerminalTheme,
  settings: TerminalSettings,
  effects: ShellActionEffect[]
): { lines: TerminalLine[]; cwd: string; exitCode: number } {
  const home = env.HOME ?? '/home/user';

  switch (cmd) {
    case 'help': {
      return {
        cwd,
        exitCode: 0,
        lines: [
          textLine('NexShell — Available Commands', 'cyan', true),
          makeLine([
            { text: '  Files & Paths   ', fg: 'blue', bold: true },
            { text: 'ls, ll, cd, pwd, cat, head, tail, grep, find, tree, mkdir, touch, rm, cp, mv, chmod' },
          ]),
          makeLine([
            { text: '  Text & Pipes    ', fg: 'blue', bold: true },
            { text: 'echo, wc, sort, uniq, rev   (supports | pipes, > / >> redirects, && chains)' },
          ]),
          makeLine([
            { text: '  Linux & Dev     ', fg: 'blue', bold: true },
            { text: 'fastfetch, wayland-info, cargo, rustc, git, ps, df, free, ss, uname, uptime, date' },
          ]),
          makeLine([
            { text: '  Workspace CLI   ', fg: 'blue', bold: true },
            { text: 'theme [name], split [v|h], tab [new|rename <name>], nexshell [settings|themes|keybinds]' },
          ]),
          makeLine([
            { text: '  Session         ', fg: 'blue', bold: true },
            { text: 'env, export, alias, history, clear, exit' },
          ]),
        ],
      };
    }

    case 'clear': {
      effects.push({ type: 'clear' });
      return { cwd, exitCode: 0, lines: [] };
    }

    case 'exit': {
      effects.push({ type: 'exitPane' });
      return { cwd, exitCode: 0, lines: [] };
    }

    case 'pwd': {
      return { cwd, exitCode: 0, lines: [textLine(cwd)] };
    }

    case 'whoami': {
      return { cwd, exitCode: 0, lines: [textLine(env.USER ?? 'user')] };
    }

    case 'hostname': {
      return { cwd, exitCode: 0, lines: [textLine('fedora45-workstation')] };
    }

    case 'uname': {
      if (args.includes('-a')) {
        return {
          cwd,
          exitCode: 0,
          lines: [textLine('Linux fedora45-workstation 6.18.2-200.fc45.x86_64 #1 SMP PREEMPT_DYNAMIC x86_64 GNU/Linux')],
        };
      }
      return { cwd, exitCode: 0, lines: [textLine('Linux')] };
    }

    case 'date': {
      return { cwd, exitCode: 0, lines: [textLine(new Date().toString())] };
    }

    case 'uptime': {
      return {
        cwd,
        exitCode: 0,
        lines: [textLine(' 00:35:16 up 4 days,  7:18,  2 users,  load average: 0.24, 0.31, 0.28')],
      };
    }

    case 'which': {
      const target = args[0];
      if (!target) return { cwd, exitCode: 1, lines: [] };
      if (KNOWN_COMMANDS.includes(target)) {
        return { cwd, exitCode: 0, lines: [textLine(`/usr/bin/${target}`)] };
      }
      return { cwd, exitCode: 1, lines: [textLine(`${target} not found`, 'red')] };
    }

    case 'cd': {
      const target = args[0] ?? '~';
      const resolved = normalizePath(target === '-' ? env.OLDPWD ?? home : target, cwd, home);
      const node = getNode(vfs, resolved);
      if (!node) {
        effects.push({ type: 'bell' });
        return { cwd, exitCode: 1, lines: [textLine(`cd: no such file or directory: ${target}`, 'red')] };
      }
      if (node.type !== 'dir') {
        return { cwd, exitCode: 1, lines: [textLine(`cd: not a directory: ${target}`, 'red')] };
      }
      env.OLDPWD = cwd;
      return { cwd: resolved, exitCode: 0, lines: [] };
    }

    case 'ls':
    case 'll':
    case 'la': {
      const flags = args.filter((a) => a.startsWith('-')).join('');
      const showAll = cmd === 'll' || cmd === 'la' || flags.includes('a');
      const longFormat = cmd === 'll' || flags.includes('l');
      const pathArg = args.find((a) => !a.startsWith('-')) ?? '.';
      const resolved = normalizePath(pathArg, cwd, home);
      const node = getNode(vfs, resolved);
      if (!node) {
        return { cwd, exitCode: 1, lines: [textLine(`ls: cannot access '${pathArg}': No such file or directory`, 'red')] };
      }

      if (node.type === 'file') {
        if (longFormat) {
          return {
            cwd,
            exitCode: 0,
            lines: [textLine(`${node.mode} 1 user user ${String(node.content.length).padStart(5)} ${node.modified} ${node.name}`)],
          };
        }
        return { cwd, exitCode: 0, lines: [textLine(node.name)] };
      }

      const entries = Object.values(node.children)
        .filter((child) => showAll || !child.name.startsWith('.'))
        .sort((a, b) => {
          if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
          return a.name.localeCompare(b.name);
        });

      if (longFormat) {
        const lines: TerminalLine[] = [textLine(`total ${entries.length * 4}`, 'brightBlack')];
        for (const entry of entries) {
          const size = entry.type === 'dir' ? 4096 : entry.content.length;
          lines.push(
            makeLine([
              { text: `${entry.mode} `, fg: 'brightBlack' },
              { text: '1 user user ' },
              { text: `${String(size).padStart(5)} `, fg: 'yellow' },
              { text: `${entry.modified} `, fg: 'brightBlack' },
              {
                text: entry.type === 'dir' ? `${entry.name}/` : entry.name,
                fg: entry.type === 'dir' ? 'blue' : entry.name.endsWith('.rs') ? 'green' : entry.name.endsWith('.toml') ? 'cyan' : undefined,
                bold: entry.type === 'dir',
              },
            ])
          );
        }
        return { cwd, exitCode: 0, lines };
      }

      const segments: AnsiSegment[] = [];
      entries.forEach((entry, i) => {
        if (i > 0) segments.push({ text: '  ' });
        segments.push({
          text: entry.type === 'dir' ? `${entry.name}/` : entry.name,
          fg: entry.type === 'dir' ? 'blue' : entry.name.endsWith('.rs') ? 'green' : entry.name.endsWith('.toml') ? 'cyan' : undefined,
          bold: entry.type === 'dir',
        });
      });
      return { cwd, exitCode: 0, lines: segments.length ? [makeLine(segments)] : [] };
    }

    case 'cat': {
      if (args.length === 0 && stdinText !== null) {
        return { cwd, exitCode: 0, lines: stdinText.split('\n').map((l) => textLine(l)) };
      }
      if (args.length === 0) {
        return { cwd, exitCode: 1, lines: [textLine('cat: missing file operand', 'red')] };
      }
      const out: TerminalLine[] = [];
      for (const arg of args) {
        const resolved = normalizePath(arg, cwd, home);
        const node = getNode(vfs, resolved);
        if (!node) {
          return { cwd, exitCode: 1, lines: [textLine(`cat: ${arg}: No such file or directory`, 'red')] };
        }
        if (node.type === 'dir') {
          return { cwd, exitCode: 1, lines: [textLine(`cat: ${arg}: Is a directory`, 'red')] };
        }
        const rawLines = node.content.replace(/\n$/, '').split('\n');
        rawLines.forEach((l) => out.push(textLine(l)));
      }
      return { cwd, exitCode: 0, lines: out };
    }

    case 'head':
    case 'tail': {
      let count = 10;
      const files: string[] = [];
      for (let i = 0; i < args.length; i++) {
        if (args[i] === '-n' && args[i + 1]) {
          count = Math.max(1, parseInt(args[i + 1], 10) || 10);
          i++;
        } else if (/^-\d+$/.test(args[i])) {
          count = Math.max(1, parseInt(args[i].slice(1), 10) || 10);
        } else {
          files.push(args[i]);
        }
      }

      let rawLines: string[] = [];
      if (files.length === 0 && stdinText !== null) {
        rawLines = stdinText.split('\n');
      } else if (files.length > 0) {
        const node = getNode(vfs, normalizePath(files[0], cwd, home));
        if (!node || node.type !== 'file') {
          return { cwd, exitCode: 1, lines: [textLine(`${cmd}: cannot open '${files[0]}'`, 'red')] };
        }
        rawLines = node.content.replace(/\n$/, '').split('\n');
      } else {
        return { cwd, exitCode: 1, lines: [textLine(`${cmd}: missing file operand`, 'red')] };
      }

      const sliced = cmd === 'head' ? rawLines.slice(0, count) : rawLines.slice(-count);
      return { cwd, exitCode: 0, lines: sliced.map((l) => textLine(l)) };
    }

    case 'grep': {
      const ignoreCase = args.includes('-i');
      const showLineNumbers = args.includes('-n');
      const nonFlags = args.filter((a) => !a.startsWith('-'));
      const pattern = nonFlags[0];
      const fileArg = nonFlags[1];
      if (!pattern) {
        return { cwd, exitCode: 1, lines: [textLine('usage: grep [-i] [-n] <pattern> [file]', 'yellow')] };
      }

      let sourceLines: string[] = [];
      if (fileArg) {
        const node = getNode(vfs, normalizePath(fileArg, cwd, home));
        if (!node || node.type !== 'file') {
          return { cwd, exitCode: 1, lines: [textLine(`grep: ${fileArg}: No such file`, 'red')] };
        }
        sourceLines = node.content.replace(/\n$/, '').split('\n');
      } else if (stdinText !== null) {
        sourceLines = stdinText.split('\n');
      } else {
        return { cwd, exitCode: 1, lines: [textLine('grep: provide a file or pipe input', 'yellow')] };
      }

      let regex: RegExp;
      try {
        regex = new RegExp(pattern, ignoreCase ? 'gi' : 'g');
      } catch {
        return { cwd, exitCode: 2, lines: [textLine(`grep: invalid regex '${pattern}'`, 'red')] };
      }

      const matches: TerminalLine[] = [];
      sourceLines.forEach((line, idx) => {
        regex.lastIndex = 0;
        if (!regex.test(line)) return;
        regex.lastIndex = 0;
        const segments: AnsiSegment[] = [];
        if (showLineNumbers) {
          segments.push({ text: `${idx + 1}:`, fg: 'green' });
        }
        let lastIdx = 0;
        let m: RegExpExecArray | null;
        while ((m = regex.exec(line)) !== null) {
          if (m.index > lastIdx) {
            segments.push({ text: line.slice(lastIdx, m.index) });
          }
          segments.push({ text: m[0], fg: 'red', bold: true });
          lastIdx = m.index + m[0].length;
          if (m[0].length === 0) break;
        }
        if (lastIdx < line.length) {
          segments.push({ text: line.slice(lastIdx) });
        }
        matches.push(makeLine(segments));
      });

      return { cwd, exitCode: matches.length ? 0 : 1, lines: matches };
    }

    case 'find': {
      const startArg = args[0] && !args[0].startsWith('-') ? args[0] : '.';
      const nameIdx = args.indexOf('-name');
      const pattern = nameIdx >= 0 ? args[nameIdx + 1] : undefined;
      const startAbs = normalizePath(startArg, cwd, home);
      const found = findInVfs(vfs, startAbs, pattern);
      return {
        cwd,
        exitCode: 0,
        lines: found.map((p) => textLine(displayPath(p, home))),
      };
    }

    case 'tree': {
      const targetArg = args[0] ?? '.';
      const resolved = normalizePath(targetArg, cwd, home);
      const node = getNode(vfs, resolved);
      if (!node || node.type !== 'dir') {
        return { cwd, exitCode: 1, lines: [textLine(`tree: '${targetArg}' is not a directory`, 'red')] };
      }
      const lines: TerminalLine[] = [textLine(displayPath(resolved, home), 'blue', true)];
      let dirCount = 0;
      let fileCount = 0;

      function walkTree(dirNode: VirtualNode, prefix: string) {
        if (dirNode.type !== 'dir') return;
        const entries = Object.values(dirNode.children)
          .filter((c) => !c.name.startsWith('.'))
          .sort((a, b) => a.name.localeCompare(b.name));
        entries.forEach((entry, idx) => {
          const isLast = idx === entries.length - 1;
          const branch = isLast ? '└── ' : '├── ';
          if (entry.type === 'dir') dirCount++;
          else fileCount++;
          lines.push(
            makeLine([
              { text: prefix + branch, fg: 'brightBlack' },
              {
                text: entry.name,
                fg: entry.type === 'dir' ? 'blue' : entry.name.endsWith('.rs') ? 'green' : undefined,
                bold: entry.type === 'dir',
              },
            ])
          );
          if (entry.type === 'dir') {
            walkTree(entry, prefix + (isLast ? '    ' : '│   '));
          }
        });
      }

      walkTree(node, '');
      lines.push(textLine(`\n${dirCount} directories, ${fileCount} files`, 'brightBlack'));
      return { cwd, exitCode: 0, lines };
    }

    case 'mkdir': {
      const recursive = args.includes('-p');
      const targets = args.filter((a) => !a.startsWith('-'));
      if (!targets.length) {
        return { cwd, exitCode: 1, lines: [textLine('mkdir: missing operand', 'red')] };
      }
      for (const target of targets) {
        const res = mkdirInVfs(vfs, normalizePath(target, cwd, home), recursive);
        if (!res.ok) return { cwd, exitCode: 1, lines: [textLine(res.error ?? 'mkdir failed', 'red')] };
      }
      return { cwd, exitCode: 0, lines: [] };
    }

    case 'touch': {
      const targets = args.filter((a) => !a.startsWith('-'));
      if (!targets.length) {
        return { cwd, exitCode: 1, lines: [textLine('touch: missing file operand', 'red')] };
      }
      for (const target of targets) {
        const abs = normalizePath(target, cwd, home);
        const existing = getNode(vfs, abs);
        if (!existing) {
          const res = writeFileInVfs(vfs, abs, '', false);
          if (!res.ok) return { cwd, exitCode: 1, lines: [textLine(res.error ?? 'touch failed', 'red')] };
        }
      }
      return { cwd, exitCode: 0, lines: [] };
    }

    case 'rm': {
      const recursive = args.some((a) => a.startsWith('-') && (a.includes('r') || a.includes('R')));
      const targets = args.filter((a) => !a.startsWith('-'));
      if (!targets.length) {
        return { cwd, exitCode: 1, lines: [textLine('rm: missing operand', 'red')] };
      }
      for (const target of targets) {
        const res = removeInVfs(vfs, normalizePath(target, cwd, home), recursive);
        if (!res.ok) return { cwd, exitCode: 1, lines: [textLine(res.error ?? 'rm failed', 'red')] };
      }
      return { cwd, exitCode: 0, lines: [] };
    }

    case 'cp':
    case 'mv': {
      const nonFlags = args.filter((a) => !a.startsWith('-'));
      if (nonFlags.length < 2) {
        return { cwd, exitCode: 1, lines: [textLine(`${cmd}: missing destination operand`, 'red')] };
      }
      const srcAbs = normalizePath(nonFlags[0], cwd, home);
      let dstAbs = normalizePath(nonFlags[1], cwd, home);
      const srcNode = getNode(vfs, srcAbs);
      if (!srcNode) {
        return { cwd, exitCode: 1, lines: [textLine(`${cmd}: cannot stat '${nonFlags[0]}': No such file or directory`, 'red')] };
      }
      const existingDst = getNode(vfs, dstAbs);
      if (existingDst && existingDst.type === 'dir') {
        dstAbs = `${dstAbs === '/' ? '' : dstAbs}/${srcNode.name}`;
      }
      const dstInfo = getParentAndName(dstAbs);
      if (!dstInfo) return { cwd, exitCode: 1, lines: [textLine(`${cmd}: invalid destination`, 'red')] };
      const dstParent = getNode(vfs, dstInfo.parentPath);
      if (!dstParent || dstParent.type !== 'dir') {
        return { cwd, exitCode: 1, lines: [textLine(`${cmd}: destination parent does not exist`, 'red')] };
      }
      const cloned = structuredClone(srcNode);
      cloned.name = dstInfo.name;
      dstParent.children[dstInfo.name] = cloned;
      if (cmd === 'mv') {
        removeInVfs(vfs, srcAbs, true);
      }
      return { cwd, exitCode: 0, lines: [] };
    }

    case 'chmod': {
      if (args.length < 2) {
        return { cwd, exitCode: 1, lines: [textLine('usage: chmod <mode> <file>', 'yellow')] };
      }
      const target = getNode(vfs, normalizePath(args[1], cwd, home));
      if (!target) {
        return { cwd, exitCode: 1, lines: [textLine(`chmod: cannot access '${args[1]}': No such file`, 'red')] };
      }
      if (args[0].includes('x')) {
        target.mode = target.type === 'dir' ? 'drwxr-xr-x' : '-rwxr-xr-x';
      }
      return { cwd, exitCode: 0, lines: [] };
    }

    case 'echo': {
      return { cwd, exitCode: 0, lines: [textLine(args.join(' '))] };
    }

    case 'wc': {
      let text = stdinText ?? '';
      let label = '';
      const fileArg = args.find((a) => !a.startsWith('-'));
      if (fileArg) {
        const node = getNode(vfs, normalizePath(fileArg, cwd, home));
        if (!node || node.type !== 'file') {
          return { cwd, exitCode: 1, lines: [textLine(`wc: ${fileArg}: No such file`, 'red')] };
        }
        text = node.content;
        label = ` ${fileArg}`;
      }
      const linesCount = text ? text.replace(/\n$/, '').split('\n').length : 0;
      const wordsCount = text.trim() ? text.trim().split(/\s+/).length : 0;
      const bytesCount = new TextEncoder().encode(text).length;
      if (args.includes('-l')) {
        return { cwd, exitCode: 0, lines: [textLine(`${linesCount}${label}`)] };
      }
      return {
        cwd,
        exitCode: 0,
        lines: [textLine(`  ${linesCount}  ${wordsCount}  ${bytesCount}${label}`)],
      };
    }

    case 'sort': {
      const reverse = args.includes('-r');
      const fileArg = args.find((a) => !a.startsWith('-'));
      let text = stdinText ?? '';
      if (fileArg) {
        const node = getNode(vfs, normalizePath(fileArg, cwd, home));
        if (!node || node.type !== 'file') {
          return { cwd, exitCode: 1, lines: [textLine(`sort: ${fileArg}: No such file`, 'red')] };
        }
        text = node.content;
      }
      const rows = text.replace(/\n$/, '').split('\n');
      rows.sort((a, b) => (reverse ? b.localeCompare(a) : a.localeCompare(b)));
      return { cwd, exitCode: 0, lines: rows.map((r) => textLine(r)) };
    }

    case 'uniq': {
      const rows = (stdinText ?? '').split('\n');
      const out: string[] = [];
      for (const r of rows) {
        if (out[out.length - 1] !== r) out.push(r);
      }
      return { cwd, exitCode: 0, lines: out.map((r) => textLine(r)) };
    }

    case 'rev': {
      const rows = (stdinText ?? args.join(' ')).split('\n');
      return { cwd, exitCode: 0, lines: rows.map((r) => textLine([...r].reverse().join(''))) };
    }

    case 'env': {
      return {
        cwd,
        exitCode: 0,
        lines: Object.entries(env)
          .filter(([k]) => k !== '?')
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([k, v]) =>
            makeLine([
              { text: k, fg: 'cyan' },
              { text: '=' },
              { text: v },
            ])
          ),
      };
    }

    case 'export': {
      for (const arg of args) {
        const eqIdx = arg.indexOf('=');
        if (eqIdx > 0) {
          env[arg.slice(0, eqIdx)] = arg.slice(eqIdx + 1);
        }
      }
      return { cwd, exitCode: 0, lines: [] };
    }

    case 'unset': {
      for (const arg of args) {
        delete env[arg];
      }
      return { cwd, exitCode: 0, lines: [] };
    }

    case 'alias': {
      if (args.length === 0) {
        return {
          cwd,
          exitCode: 0,
          lines: Object.entries(aliases).map(([k, v]) =>
            makeLine([
              { text: `${k}=`, fg: 'green' },
              { text: `'${v}'` },
            ])
          ),
        };
      }
      const raw = args.join(' ');
      const eq = raw.indexOf('=');
      if (eq > 0) {
        aliases[raw.slice(0, eq)] = raw.slice(eq + 1);
      }
      return { cwd, exitCode: 0, lines: [] };
    }

    case 'history': {
      return {
        cwd,
        exitCode: 0,
        lines: history.map((cmdItem, idx) =>
          makeLine([
            { text: `${String(idx + 1).padStart(4)}  `, fg: 'brightBlack' },
            { text: cmdItem },
          ])
        ),
      };
    }

    case 'df': {
      return {
        cwd,
        exitCode: 0,
        lines: [
          textLine('Filesystem      Size  Used Avail Use% Mounted on', 'cyan', true),
          textLine('/dev/nvme0n1p2  931G  218G  665G  25% /'),
          textLine('/dev/nvme0n1p1  511M   94M  418M  19% /boot'),
          textLine('tmpfs            16G  1.4M   16G   1% /run/user/1000'),
        ],
      };
    }

    case 'free': {
      return {
        cwd,
        exitCode: 0,
        lines: [
          textLine('               total        used        free      shared  buff/cache   available', 'cyan', true),
          textLine('Mem:           31Gi       2.1Gi        23Gi       210Mi       5.8Gi        28Gi'),
          textLine('Swap:         8.0Gi          0B       8.0Gi'),
        ],
      };
    }

    case 'ps': {
      return {
        cwd,
        exitCode: 0,
        lines: [
          textLine('  PID TTY          TIME CMD', 'cyan', true),
          textLine('  914 tty2     00:02:14 gnome-shell --wayland'),
          textLine(' 1420 ?        00:00:18 nexshell --wayland'),
          textLine(' 1428 pts/0    00:00:01 bash'),
          textLine(' 1504 pts/1    00:00:00 bash'),
          textLine(' 1692 pts/0    00:00:00 ps'),
        ],
      };
    }

    case 'ss': {
      return {
        cwd,
        exitCode: 0,
        lines: [
          textLine('Netid  State   Recv-Q  Send-Q  Local Address:Port   Peer Address:Port', 'cyan', true),
          textLine('u_str  ESTAB   0       0       /run/user/1000/wayland-1 28194  * 28195'),
          textLine('tcp    LISTEN  0       128     127.0.0.1:3000       0.0.0.0:*'),
        ],
      };
    }

    case 'wayland-info': {
      return {
        cwd,
        exitCode: 0,
        lines: [
          textLine('Wayland Compositor Interface Report', 'cyan', true),
          makeLine([{ text: '  socket:           ', fg: 'brightBlack' }, { text: '/run/user/1000/wayland-1' }]),
          makeLine([{ text: '  wl_compositor:    ', fg: 'brightBlack' }, { text: 'version 6' }]),
          makeLine([{ text: '  xdg_wm_base:      ', fg: 'brightBlack' }, { text: 'version 6 (client-side decorations)' }]),
          makeLine([
            { text: '  fractional_scale: ', fg: 'brightBlack' },
            { text: settings.waylandFractionalScaling ? 'wp_fractional_scale_v1 active (1.25x)' : 'disabled (integer 1x)', fg: 'green' },
          ]),
          makeLine([{ text: '  text_input:       ', fg: 'brightBlack' }, { text: 'zwp_text_input_v3' }]),
          makeLine([{ text: '  graphics_backend: ', fg: 'brightBlack' }, { text: settings.waylandRenderer, fg: 'blue', bold: true }]),
          makeLine([{ text: '  present_mode:     ', fg: 'brightBlack' }, { text: 'Mailbox (zero-tearing low latency)' }]),
        ],
      };
    }

    case 'fastfetch':
    case 'neofetch': {
      return { cwd, exitCode: 0, lines: renderFastfetch(theme, settings) };
    }

    case 'rustc': {
      return {
        cwd,
        exitCode: 0,
        lines: [textLine('rustc 1.84.0 (9fc6b4312 2025-01-07)')],
      };
    }

    case 'cargo': {
      const sub = args[0] ?? 'check';
      if (sub === '--version' || sub === '-V') {
        return { cwd, exitCode: 0, lines: [textLine('cargo 1.84.0 (66221abde 2024-11-19)')] };
      }
      if (sub === 'build') {
        const release = args.includes('--release');
        return {
          cwd,
          exitCode: 0,
          lines: [
            makeLine([{ text: '   Compiling ', fg: 'green', bold: true }, { text: 'portable-pty v0.8.1' }]),
            makeLine([{ text: '   Compiling ', fg: 'green', bold: true }, { text: 'iced_wgpu v0.13.4' }]),
            makeLine([{ text: '   Compiling ', fg: 'green', bold: true }, { text: 'nexshell v0.5.0 (/home/user/projects/nexshell)' }]),
            makeLine([
              { text: '    Finished ', fg: 'green', bold: true },
              { text: `${release ? '`release` profile [optimized]' : '`dev` profile [unoptimized + debuginfo]'} target(s) in 1.42s` },
            ]),
          ],
        };
      }
      if (sub === 'test') {
        return {
          cwd,
          exitCode: 0,
          lines: [
            makeLine([{ text: '     Running ', fg: 'green', bold: true }, { text: 'unittests src/main.rs (target/debug/deps/nexshell)' }]),
            textLine('running 5 tests'),
            makeLine([{ text: 'test layout::pane_tree::tests::split_and_close ... ' }, { text: 'ok', fg: 'green', bold: true }]),
            makeLine([{ text: 'test config::keybinds::tests::parse_wayland_chord ... ' }, { text: 'ok', fg: 'green', bold: true }]),
            makeLine([{ text: 'test config::theme::tests::load_toml_palette ... ' }, { text: 'ok', fg: 'green', bold: true }]),
            makeLine([{ text: 'test terminal::pty::tests::strip_ansi_sequences ... ' }, { text: 'ok', fg: 'green', bold: true }]),
            makeLine([{ text: 'test wayland::tests::fractional_scale_metrics ... ' }, { text: 'ok', fg: 'green', bold: true }]),
            makeLine([
              { text: 'test result: ' },
              { text: 'ok', fg: 'green', bold: true },
              { text: '. 5 passed; 0 failed; 0 ignored; finished in 0.01s' },
            ]),
          ],
        };
      }
      return {
        cwd,
        exitCode: 0,
        lines: [
          makeLine([{ text: '    Checking ', fg: 'green', bold: true }, { text: 'nexshell v0.5.0 (/home/user/projects/nexshell)' }]),
          makeLine([{ text: '    Finished ', fg: 'green', bold: true }, { text: '`dev` profile [unoptimized + debuginfo] target(s) in 0.28s' }]),
        ],
      };
    }

    case 'git': {
      const sub = args[0] ?? 'status';
      if (sub === 'status') {
        return {
          cwd,
          exitCode: 0,
          lines: [
            makeLine([{ text: 'On branch ' }, { text: 'main', fg: 'green', bold: true }]),
            textLine("Your branch is up to date with 'origin/main'."),
            textLine(''),
            textLine('Changes not staged for commit:', 'brightBlack'),
            makeLine([{ text: '  modified:   ', fg: 'yellow' }, { text: 'src/wayland/mod.rs' }]),
            makeLine([{ text: '  modified:   ', fg: 'yellow' }, { text: 'nexshell.toml' }]),
          ],
        };
      }
      if (sub === 'log') {
        return {
          cwd,
          exitCode: 0,
          lines: [
            makeLine([{ text: 'e49c1a2 ', fg: 'yellow' }, { text: '(HEAD -> main) ', fg: 'cyan' }, { text: 'feat(wayland): enable wp_fractional_scale_v1 and Mailbox present mode' }]),
            makeLine([{ text: '9c30b7f ', fg: 'yellow' }, { text: 'feat(panes): add recursive split-pane layout tree with keyboard focus cycling' }]),
            makeLine([{ text: '4a18d03 ', fg: 'yellow' }, { text: 'feat(theme): support hot-reloaded TOML palettes and custom ANSI slots' }]),
            makeLine([{ text: '1b7f520 ', fg: 'yellow' }, { text: 'init: bootstrap iced 0.13 + alacritty_terminal + portable-pty shell' }]),
          ],
        };
      }
      if (sub === 'branch') {
        return {
          cwd,
          exitCode: 0,
          lines: [
            makeLine([{ text: '* ', fg: 'green' }, { text: 'main', fg: 'green', bold: true }]),
            textLine('  wayland-blur-protocol'),
          ],
        };
      }
      return { cwd, exitCode: 0, lines: [textLine(`git ${sub}: clean working tree`)] };
    }

    case 'theme': {
      const target = args[0]?.toLowerCase();
      if (!target || target === 'list') {
        return {
          cwd,
          exitCode: 0,
          lines: [
            textLine('Available themes (run `theme <id>` to switch immediately):', 'cyan', true),
            ...BUILTIN_THEMES.map((t) =>
              makeLine([
                { text: t.id === theme.id ? '  * ' : '    ', fg: 'green', bold: true },
                { text: t.id.padEnd(20), fg: 'blue', bold: t.id === theme.id },
                { text: `${t.name} — ${t.description}`, fg: 'brightBlack' },
              ])
            ),
          ],
        };
      }
      const match = BUILTIN_THEMES.find(
        (t) => t.id.toLowerCase() === target || t.name.toLowerCase().includes(target)
      );
      if (!match) {
        return {
          cwd,
          exitCode: 1,
          lines: [textLine(`theme: unknown theme '${target}'. Run 'theme list' to see options.`, 'red')],
        };
      }
      effects.push({ type: 'setTheme', themeId: match.id });
      return {
        cwd,
        exitCode: 0,
        lines: [makeLine([{ text: 'Theme switched to ', fg: 'brightBlack' }, { text: match.name, fg: 'green', bold: true }])],
      };
    }

    case 'split': {
      const dirArg = args[0]?.toLowerCase();
      const direction: SplitDirection = dirArg === 'h' || dirArg === 'horizontal' || dirArg === 'down' ? 'horizontal' : 'vertical';
      effects.push({ type: 'splitPane', direction });
      return {
        cwd,
        exitCode: 0,
        lines: [textLine(`Opened ${direction === 'vertical' ? 'right' : 'bottom'} split pane.`, 'brightBlack')],
      };
    }

    case 'tab': {
      const sub = args[0]?.toLowerCase();
      if (sub === 'rename' && args.length > 1) {
        const title = args.slice(1).join(' ');
        effects.push({ type: 'renameTab', title });
        return { cwd, exitCode: 0, lines: [textLine(`Renamed active tab to '${title}'.`, 'brightBlack')] };
      }
      effects.push({ type: 'newTab' });
      return { cwd, exitCode: 0, lines: [] };
    }

    case 'nexshell': {
      const sub = args[0]?.toLowerCase();
      if (sub === 'keybinds' || sub === 'keys') {
        effects.push({ type: 'openDrawer', drawer: 'keybinds' });
        return { cwd, exitCode: 0, lines: [textLine('Opening custom keybind manager...', 'cyan')] };
      }
      if (sub === 'themes' || sub === 'config' || sub === 'settings') {
        effects.push({ type: 'openDrawer', drawer: 'themes' });
        return { cwd, exitCode: 0, lines: [textLine('Opening settings...', 'cyan')] };
      }
      return {
        cwd,
        exitCode: 0,
        lines: [
          textLine('NexShell CLI — Wayland Terminal Workspace Control', 'cyan', true),
          textLine('  nexshell settings   Open settings (themes, font, Wayland, keybinds)'),
          textLine('  theme <id>          Switch palette directly from the shell'),
          textLine('  split [v|h]         Split current pane vertically or horizontally'),
        ],
      };
    }

    case 'man': {
      const topic = args[0] ?? 'nexshell';
      return {
        cwd,
        exitCode: 0,
        lines: [
          textLine(`${topic.toUpperCase()}(1)                 NexShell User Manual                 ${topic.toUpperCase()}(1)`, 'cyan', true),
          textLine('NAME', 'blue', true),
          textLine(`       ${topic} — Linux command available inside NexShell terminal session`),
          textLine('SYNOPSIS', 'blue', true),
          textLine('       Run `help` for built-in commands, pipes, and workspace controls.'),
        ],
      };
    }

    default: {
      effects.push({ type: 'bell' });
      return {
        cwd,
        exitCode: 127,
        lines: [
          makeLine([{ text: `bash: ${cmd}: command not found`, fg: 'red' }]),
        ],
      };
    }
  }
}

export function getTabCompletions(
  input: string,
  cwd: string,
  vfs: VirtualDir,
  home = '/home/user'
): { completed: string; suggestions: string[] } {
  const parts = input.split(/\s+/);
  const endsWithSpace = /\s$/.test(input);

  if (parts.length <= 1 && !endsWithSpace) {
    const prefix = parts[0] ?? '';
    const matches = KNOWN_COMMANDS.filter((c) => c.startsWith(prefix)).sort();
    if (matches.length === 1) {
      return { completed: matches[0] + ' ', suggestions: [] };
    }
    if (matches.length > 1) {
      return { completed: commonPrefix(matches), suggestions: matches };
    }
    return { completed: input, suggestions: [] };
  }

  // Complete file/dir path for last token
  const rawToken = endsWithSpace ? '' : parts[parts.length - 1];
  const slashIdx = rawToken.lastIndexOf('/');
  const dirPrefix = slashIdx >= 0 ? rawToken.slice(0, slashIdx + 1) : '';
  const basePrefix = slashIdx >= 0 ? rawToken.slice(slashIdx + 1) : rawToken;
  const searchDirPath = normalizePath(dirPrefix || '.', cwd, home);
  const dirNode = getNode(vfs, searchDirPath);

  if (!dirNode || dirNode.type !== 'dir') {
    return { completed: input, suggestions: [] };
  }

  const candidates = Object.values(dirNode.children)
    .filter((child) => child.name.startsWith(basePrefix))
    .sort((a, b) => a.name.localeCompare(b.name));

  if (candidates.length === 0) {
    return { completed: input, suggestions: [] };
  }

  const head = endsWithSpace ? input : input.slice(0, input.length - rawToken.length);
  if (candidates.length === 1) {
    const single = candidates[0];
    const suffix = single.type === 'dir' ? '/' : ' ';
    return {
      completed: `${head}${dirPrefix}${single.name}${suffix}`,
      suggestions: [],
    };
  }

  const names = candidates.map((c) => (c.type === 'dir' ? `${c.name}/` : c.name));
  const shared = commonPrefix(candidates.map((c) => c.name));
  return {
    completed: `${head}${dirPrefix}${shared}`,
    suggestions: names,
  };
}

function commonPrefix(items: string[]): string {
  if (!items.length) return '';
  let prefix = items[0];
  for (let i = 1; i < items.length; i++) {
    while (!items[i].startsWith(prefix) && prefix.length > 0) {
      prefix = prefix.slice(0, -1);
    }
  }
  return prefix;
}
