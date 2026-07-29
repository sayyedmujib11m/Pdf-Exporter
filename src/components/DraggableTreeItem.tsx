import { useDraggable, useDroppable } from '@dnd-kit/core';
import type { NotionPage } from '../types';
import {
  GripVertical,
  FileText,
  FolderOpen,
  Folder,
  ChevronRight,
  ChevronDown,
  ArrowUpToLine,
  Square,
  CheckSquare,
  CornerDownRight,
} from 'lucide-react';
import { useState } from 'react';
import { countAllPages } from '../utils/treeOperations';

interface DraggableTreeItemProps {
  page: NotionPage;
  depth: number;
  activeId: string | null;
  overDropId: string | null;
  onMoveToRoot: (pageId: string) => void;
  selectedIds: Set<string>;
  onToggleSelect: (pageId: string) => void;
  isSelectMode: boolean;
}

export default function DraggableTreeItem({
  page,
  depth,
  activeId,
  overDropId,
  onMoveToRoot,
  selectedIds,
  onToggleSelect,
  isSelectMode,
}: DraggableTreeItemProps) {
  const [isExpanded, setIsExpanded] = useState(depth < 2);

  const hasChildren = page.children.length > 0;
  const isDragging = activeId === page.id;
  const childCount = countAllPages([page]) - 1;
  const isSelected = selectedIds.has(page.id);

  // Draggable handle
  const { attributes, listeners, setNodeRef: setDragRef, transform } = useDraggable({
    id: page.id,
  });

  // Three droppable zones
  const { setNodeRef: setBeforeRef, isOver: isOverBefore } = useDroppable({
    id: `${page.id}::before`,
  });
  const { setNodeRef: setInsideRef, isOver: isOverInside } = useDroppable({
    id: `${page.id}::inside`,
  });
  const { setNodeRef: setAfterRef, isOver: isOverAfter } = useDroppable({
    id: `${page.id}::after`,
  });

  // Highlight state when this item's zones are active targets
  const isTargetBefore = isOverBefore && activeId && activeId !== page.id;
  const isTargetInside = isOverInside && activeId && activeId !== page.id;
  const isTargetAfter = isOverAfter && activeId && activeId !== page.id;

  const dragStyle = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined;

  return (
    <div className="relative">
      {/* ═══ DROP ZONE: BEFORE ═══ thin strip at top */}
      <div
        ref={setBeforeRef}
        className="absolute left-0 right-0 top-0 h-[10px] z-10"
      />
      {isTargetBefore && (
        <div
          className="absolute left-2 right-2 top-0 z-20 flex items-center pointer-events-none"
          style={{ marginLeft: `${depth * 20}px` }}
        >
          <div className="h-2.5 w-2.5 rounded-full bg-blue-500 border-2 border-white -ml-1 shadow" />
          <div className="flex-1 h-[3px] bg-blue-500 rounded-r" />
        </div>
      )}

      {/* ═══ MAIN ROW ═══ */}
      <div
        ref={setDragRef}
        style={dragStyle}
        className={`
          group relative flex items-center gap-1.5 rounded-lg px-2 py-2 transition-colors select-none
          ${isDragging ? 'opacity-30 bg-slate-100' : ''}
          ${isSelected && !isTargetInside ? 'bg-violet-50 ring-1 ring-violet-200' : ''}
          ${!isDragging && !isTargetInside && !isSelected ? 'hover:bg-slate-50' : ''}
        `}
        {...attributes}
      >
        {/* Indentation */}
        <div style={{ width: `${depth * 20}px` }} className="shrink-0" />

        {/* Selection checkbox */}
        {isSelectMode && (
          <button
            onClick={(e) => { e.stopPropagation(); onToggleSelect(page.id); }}
            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded transition-colors ${
              isSelected ? 'text-violet-600' : 'text-slate-300 hover:text-slate-500'
            }`}
          >
            {isSelected ? <CheckSquare className="h-4 w-4" /> : <Square className="h-4 w-4" />}
          </button>
        )}

        {/* Drag handle */}
        <div
          className="flex h-7 w-7 shrink-0 cursor-grab items-center justify-center rounded-md bg-slate-100 text-slate-400 hover:bg-slate-200 hover:text-slate-600 active:cursor-grabbing touch-none"
          {...listeners}
        >
          <GripVertical className="h-4 w-4" />
        </div>

        {/* Expand/collapse */}
        {hasChildren ? (
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </button>
        ) : (
          <div className="w-6 shrink-0" />
        )}

        {/* Icon */}
        {hasChildren
          ? (isExpanded
              ? <FolderOpen className="h-4 w-4 shrink-0 text-amber-500" />
              : <Folder className="h-4 w-4 shrink-0 text-amber-500" />)
          : <FileText className="h-4 w-4 shrink-0 text-slate-400" />
        }

        {/* ═══ DROP ZONE: INSIDE ═══ covers the title area */}
        <div ref={setInsideRef} className={`
          flex-1 min-w-0 flex items-center gap-1.5 px-1.5 py-0.5 rounded-md transition-all
          ${isTargetInside ? 'bg-green-100 ring-2 ring-green-400' : ''}
        `}>
          <span className={`truncate text-sm font-medium ${
            isTargetInside ? 'text-green-700' : isSelected ? 'text-violet-700' : 'text-slate-700'
          }`}>
            {page.title}
          </span>

          {hasChildren && (
            <span className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
              isTargetInside ? 'bg-green-200 text-green-700' : 'bg-amber-100 text-amber-600'
            }`}>
              {childCount}
            </span>
          )}

          {isTargetInside && (
            <span className="flex items-center gap-1 text-[10px] font-bold text-green-600 shrink-0">
              <CornerDownRight className="h-3 w-3" />
              Drop as child
            </span>
          )}
        </div>

        {/* Move to root button */}
        {!isSelectMode && depth > 0 && !isTargetInside && (
          <button
            onClick={() => onMoveToRoot(page.id)}
            className="shrink-0 opacity-0 group-hover:opacity-100 flex h-6 items-center gap-1 px-2 rounded text-xs text-slate-500 hover:bg-orange-50 hover:text-orange-600 transition-all"
            title="Move to root level"
          >
            <ArrowUpToLine className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">To root</span>
          </button>
        )}

        {!isSelectMode && !isTargetInside && (
          <span className="shrink-0 opacity-0 group-hover:opacity-100 text-[9px] font-medium text-slate-300 px-1 transition-opacity">
            L{depth}
          </span>
        )}
      </div>

      {/* ═══ DROP ZONE: AFTER ═══ thin strip at bottom */}
      <div
        ref={setAfterRef}
        className="absolute left-0 right-0 bottom-0 h-[10px] z-10"
      />
      {isTargetAfter && (
        <div
          className="absolute left-2 right-2 bottom-0 z-20 flex items-center pointer-events-none"
          style={{ marginLeft: `${depth * 20}px` }}
        >
          <div className="h-2.5 w-2.5 rounded-full bg-blue-500 border-2 border-white -ml-1 shadow" />
          <div className="flex-1 h-[3px] bg-blue-500 rounded-r" />
        </div>
      )}

      {/* Children */}
      {hasChildren && isExpanded && (
        <div className="border-l-2 border-slate-100 ml-6">
          {page.children.map((child) => (
            <DraggableTreeItem
              key={child.id}
              page={child}
              depth={depth + 1}
              activeId={activeId}
              overDropId={overDropId}
              onMoveToRoot={onMoveToRoot}
              selectedIds={selectedIds}
              onToggleSelect={onToggleSelect}
              isSelectMode={isSelectMode}
            />
          ))}
        </div>
      )}
    </div>
  );
}
