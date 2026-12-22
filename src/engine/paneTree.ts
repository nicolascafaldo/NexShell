import type { PaneNode, SplitDirection } from '../types/terminal';

export function getAllPaneIds(node: PaneNode): string[] {
  if (node.type === 'leaf') return [node.paneId];
  return [...getAllPaneIds(node.first), ...getAllPaneIds(node.second)];
}

export function splitPaneNode(
  node: PaneNode,
  targetPaneId: string,
  newPaneId: string,
  direction: SplitDirection,
  splitId: string
): PaneNode {
  if (node.type === 'leaf') {
    if (node.paneId === targetPaneId) {
      return {
        type: 'split',
        id: splitId,
        direction,
        ratio: 0.5,
        first: node,
        second: { type: 'leaf', paneId: newPaneId },
      };
    }
    return node;
  }

  return {
    ...node,
    first: splitPaneNode(node.first, targetPaneId, newPaneId, direction, splitId),
    second: splitPaneNode(node.second, targetPaneId, newPaneId, direction, splitId),
  };
}

export function removePaneNode(node: PaneNode, targetPaneId: string): PaneNode | null {
  if (node.type === 'leaf') {
    return node.paneId === targetPaneId ? null : node;
  }

  const nextFirst = removePaneNode(node.first, targetPaneId);
  const nextSecond = removePaneNode(node.second, targetPaneId);

  if (!nextFirst && !nextSecond) return null;
  if (!nextFirst) return nextSecond;
  if (!nextSecond) return nextFirst;

  return {
    ...node,
    first: nextFirst,
    second: nextSecond,
  };
}

export function updateSplitRatio(node: PaneNode, splitId: string, ratio: number): PaneNode {
  const clamped = Math.max(0.18, Math.min(0.82, ratio));
  if (node.type === 'leaf') return node;
  if (node.id === splitId) {
    return { ...node, ratio: clamped };
  }
  return {
    ...node,
    first: updateSplitRatio(node.first, splitId, clamped),
    second: updateSplitRatio(node.second, splitId, clamped),
  };
}

export function getAdjacentPaneId(
  node: PaneNode,
  currentPaneId: string,
  delta: 1 | -1
): string {
  const ids = getAllPaneIds(node);
  if (ids.length <= 1) return currentPaneId;
  const idx = ids.indexOf(currentPaneId);
  if (idx === -1) return ids[0];
  const nextIdx = (idx + delta + ids.length) % ids.length;
  return ids[nextIdx];
}
