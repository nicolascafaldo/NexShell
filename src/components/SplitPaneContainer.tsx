import React, { useRef, useState } from 'react';
import type {
  PaneNode,
  PaneState,
  SplitDirection,
  TerminalSettings,
  TerminalTheme,
  VirtualDir,
} from '../types/terminal';
import { TerminalPane } from './TerminalPane';

interface SplitPaneContainerProps {
  node: PaneNode;
  panes: Record<string, PaneState>;
  activePaneId: string;
  zoomedPaneId: string | null;
  totalPaneCount: number;
  theme: TerminalTheme;
  settings: TerminalSettings;
  vfs: VirtualDir;
  searchQuery: string;
  searchCaseSensitive: boolean;
  searchRegex: boolean;
  onFocusPane: (paneId: string) => void;
  onExecuteInPane: (paneId: string, command: string) => void;
  onToggleCollapseBlock: (paneId: string, blockId: string) => void;
  onSplitPane: (paneId: string, direction: SplitDirection) => void;
  onClosePane: (paneId: string) => void;
  onToggleZoomPane: (paneId: string) => void;
  onClearPane: (paneId: string) => void;
  onResizeSplit: (splitId: string, ratio: number) => void;
  onOpenSearch: () => void;
  onCopyFeedback: (msg: string) => void;
}

export const SplitPaneContainer: React.FC<SplitPaneContainerProps> = (props) => {
  const { node, zoomedPaneId, panes } = props;

  if (zoomedPaneId && panes[zoomedPaneId]) {
    return (
      <div className="h-full w-full">
        <TerminalPane
          pane={panes[zoomedPaneId]}
          isFocused={true}
          showHeader={true}
          isZoomed={true}
          theme={props.theme}
          settings={props.settings}
          vfs={props.vfs}
          searchQuery={props.searchQuery}
          searchCaseSensitive={props.searchCaseSensitive}
          searchRegex={props.searchRegex}
          onFocus={() => props.onFocusPane(zoomedPaneId)}
          onExecute={(cmd) => props.onExecuteInPane(zoomedPaneId, cmd)}
          onToggleCollapseBlock={(blockId) => props.onToggleCollapseBlock(zoomedPaneId, blockId)}
          onSplit={(dir) => props.onSplitPane(zoomedPaneId, dir)}
          onClose={() => props.onClosePane(zoomedPaneId)}
          onToggleZoom={() => props.onToggleZoomPane(zoomedPaneId)}
          onClear={() => props.onClearPane(zoomedPaneId)}
          onOpenSearch={props.onOpenSearch}
          onCopyFeedback={props.onCopyFeedback}
        />
      </div>
    );
  }

  return <SplitNodeRenderer {...props} node={node} />;
};

const SplitNodeRenderer: React.FC<SplitPaneContainerProps> = (props) => {
  const { node, panes, activePaneId, totalPaneCount, theme, onResizeSplit } = props;
  const containerRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);

  if (node.type === 'leaf') {
    const pane = panes[node.paneId];
    if (!pane) return null;
    return (
      <TerminalPane
        pane={pane}
        isFocused={pane.id === activePaneId}
        showHeader={totalPaneCount > 1}
        isZoomed={false}
        theme={props.theme}
        settings={props.settings}
        vfs={props.vfs}
        searchQuery={props.searchQuery}
        searchCaseSensitive={props.searchCaseSensitive}
        searchRegex={props.searchRegex}
        onFocus={() => props.onFocusPane(pane.id)}
        onExecute={(cmd) => props.onExecuteInPane(pane.id, cmd)}
        onToggleCollapseBlock={(blockId) => props.onToggleCollapseBlock(pane.id, blockId)}
        onSplit={(dir) => props.onSplitPane(pane.id, dir)}
        onClose={() => props.onClosePane(pane.id)}
        onToggleZoom={() => props.onToggleZoomPane(pane.id)}
        onClear={() => props.onClearPane(pane.id)}
        onOpenSearch={props.onOpenSearch}
        onCopyFeedback={props.onCopyFeedback}
      />
    );
  }

  const isVertical = node.direction === 'vertical';

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(true);
    const container = containerRef.current;
    if (!container) return;

    const handleMove = (moveEvent: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const rawRatio = isVertical
        ? (moveEvent.clientX - rect.left) / rect.width
        : (moveEvent.clientY - rect.top) / rect.height;
      onResizeSplit(node.id, rawRatio);
    };

    const handleUp = () => {
      setDragging(false);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  return (
    <div
      ref={containerRef}
      className={`flex h-full w-full overflow-hidden ${isVertical ? 'flex-row' : 'flex-col'}`}
    >
      <div
        className="min-h-0 min-w-0 overflow-hidden"
        style={{
          flexBasis: `${node.ratio * 100}%`,
          flexGrow: 0,
          flexShrink: 0,
        }}
      >
        <SplitNodeRenderer {...props} node={node.first} />
      </div>

      <div
        role="separator"
        aria-orientation={isVertical ? 'vertical' : 'horizontal'}
        title="Drag to resize · Double-click to equalize"
        onPointerDown={handlePointerDown}
        onDoubleClick={() => onResizeSplit(node.id, 0.5)}
        className={`relative z-10 shrink-0 select-none transition-colors ${
          isVertical ? 'w-[1px] cursor-col-resize' : 'h-[1px] cursor-row-resize'
        }`}
        style={{
          backgroundColor: dragging ? theme.accent : theme.border,
        }}
      >
        <div
          className={`absolute ${
            isVertical ? 'inset-y-0 -left-1.5 -right-1.5' : 'inset-x-0 -top-1.5 -bottom-1.5'
          }`}
        />
      </div>

      <div className="min-h-0 min-w-0 flex-1 overflow-hidden">
        <SplitNodeRenderer {...props} node={node.second} />
      </div>
    </div>
  );
};
