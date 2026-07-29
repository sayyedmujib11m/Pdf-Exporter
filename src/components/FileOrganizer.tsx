import { useState, useMemo, useRef, useCallback } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
} from '@dnd-kit/core';
import type { NotionPage } from '../types';
import DraggableTreeItem from './DraggableTreeItem';
import {
  movePage,
  flattenTree,
  sortTreeAlphabetically,
  countAllPages,
  cloneTree,
  removePage,
  findPageById,
} from '../utils/treeOperations';
import {
  FolderTree,
  Undo2,
  RotateCcw,
  ArrowDownAZ,
  Layers,
  GripVertical,
  Info,
  CheckSquare,
  Trash2,
  ArrowUpToLine,
  Plus,
  X,
  Download,
} from 'lucide-react';

interface FileOrganizerProps {
  pages: NotionPage[];
  onPagesChange: (pages: NotionPage[]) => void;
  onExport: () => void;
}

/**
 * Parse a droppable zone ID like "page-5::inside" into { pageId, position }
 */
function parseDropId(dropId: string): { pageId: string; position: 'before' | 'after' | 'inside' } | null {
  const sepIndex = dropId.lastIndexOf('::');
  if (sepIndex === -1) return null;
  const pageId = dropId.substring(0, sepIndex);
  const position = dropId.substring(sepIndex + 2) as 'before' | 'after' | 'inside';
  if (!['before', 'after', 'inside'].includes(position)) return null;
  return { pageId, position };
}

export default function FileOrganizer({ pages, onPagesChange, onExport }: FileOrganizerProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [overDropId, setOverDropId] = useState<string | null>(null);
  const [history, setHistory] = useState<NotionPage[][]>([]);
  const [initialState] = useState<NotionPage[]>(() => cloneTree(pages));
  const [showTips, setShowTips] = useState(false);
  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showAddModal, setShowAddModal] = useState(false);
  const [newPageTitle, setNewPageTitle] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } })
  );

  const activePage = useMemo(() => {
    if (!activeId) return null;
    return findPageById(pages, activeId);
  }, [activeId, pages]);

  const saveToHistory = useCallback(() => {
    setHistory(prev => [...prev.slice(-19), cloneTree(pages)]);
  }, [pages]);

  const handleUndo = () => {
    if (history.length === 0) return;
    onPagesChange(history[history.length - 1]);
    setHistory(prev => prev.slice(0, -1));
  };

  const handleReset = () => {
    onPagesChange(cloneTree(initialState));
    setHistory([]);
    setSelectedIds(new Set());
  };

  const handleFlatten = () => { saveToHistory(); onPagesChange(flattenTree(pages)); };
  const handleSort = () => { saveToHistory(); onPagesChange(sortTreeAlphabetically(pages)); };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);
    setOverDropId(null);

    if (!over) return;

    const sourceId = active.id as string;
    const parsed = parseDropId(over.id as string);
    if (!parsed) return;
    if (parsed.pageId === sourceId) return;

    saveToHistory();
    const newPages = movePage(pages, sourceId, parsed.pageId, parsed.position);
    onPagesChange(newPages);
  };

  const handleMoveToRoot = (pageId: string) => {
    saveToHistory();
    onPagesChange(movePage(pages, pageId, null, 'root'));
  };

  const handleToggleSelect = (pageId: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.has(pageId) ? next.delete(pageId) : next.add(pageId);
      return next;
    });
  };

  const handleDeleteSelected = () => {
    if (selectedIds.size === 0) return;
    saveToHistory();
    let newPages = cloneTree(pages);
    for (const id of selectedIds) {
      const [updated] = removePage(newPages, id);
      newPages = updated;
    }
    onPagesChange(newPages);
    setSelectedIds(new Set());
    setIsSelectMode(false);
  };

  const handleMoveSelectedToRoot = () => {
    if (selectedIds.size === 0) return;
    saveToHistory();
    let newPages = cloneTree(pages);
    for (const id of selectedIds) {
      newPages = movePage(newPages, id, null, 'root');
    }
    onPagesChange(newPages);
    setSelectedIds(new Set());
  };

  const handleAddPage = () => {
    if (!newPageTitle.trim()) return;
    saveToHistory();
    const newPage: NotionPage = {
      id: `new-page-${Date.now()}`,
      title: newPageTitle.trim(),
      htmlContent: `<div class="page-body"><h1>${newPageTitle.trim()}</h1><p>New page content.</p></div>`,
      path: `${newPageTitle.trim()}.html`,
      depth: 0,
      parentId: null,
      children: [],
    };
    onPagesChange([...pages, newPage]);
    setNewPageTitle('');
    setShowAddModal(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.name.endsWith('.html')) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const content = evt.target?.result as string;
      saveToHistory();
      onPagesChange([...pages, {
        id: `uploaded-${Date.now()}`,
        title: file.name.replace('.html', ''),
        htmlContent: content,
        path: file.name,
        depth: 0,
        parentId: null,
        children: [],
      }]);
      setShowAddModal(false);
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const totalPages = countAllPages(pages);

  return (
    <div className="flex flex-col h-full">
      {/* ─── Toolbar ─── */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-white px-4 py-2">
        <button onClick={handleUndo} disabled={history.length === 0}
          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
          title="Undo">
          <Undo2 className="h-3.5 w-3.5" /><span className="hidden sm:inline">Undo</span>
        </button>
        <div className="h-5 w-px bg-slate-200" />
        <button onClick={handleFlatten}
          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100" title="Flatten all">
          <Layers className="h-3.5 w-3.5" /><span className="hidden sm:inline">Flatten</span>
        </button>
        <button onClick={handleSort}
          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100" title="Sort A-Z">
          <ArrowDownAZ className="h-3.5 w-3.5" /><span className="hidden sm:inline">Sort</span>
        </button>
        <div className="h-5 w-px bg-slate-200" />
        <button onClick={() => { setIsSelectMode(!isSelectMode); if (isSelectMode) setSelectedIds(new Set()); }}
          className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${isSelectMode ? 'bg-violet-100 text-violet-700' : 'text-slate-600 hover:bg-slate-100'}`}
          title="Select mode">
          <CheckSquare className="h-3.5 w-3.5" /><span className="hidden sm:inline">Select</span>
        </button>
        <button onClick={() => setShowAddModal(true)}
          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100" title="Add page">
          <Plus className="h-3.5 w-3.5" /><span className="hidden sm:inline">Add</span>
        </button>
        <div className="h-5 w-px bg-slate-200" />
        <button onClick={handleReset} disabled={history.length === 0}
          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-40 disabled:cursor-not-allowed" title="Reset">
          <RotateCcw className="h-3.5 w-3.5" />
        </button>

        <div className="ml-auto flex items-center gap-2">
          <span className="text-xs text-slate-400">{totalPages} pages • {pages.length} root</span>
          <button onClick={() => setShowTips(!showTips)}
            className={`h-7 w-7 flex items-center justify-center rounded-lg transition-colors ${showTips ? 'bg-blue-100 text-blue-600' : 'text-slate-400 hover:bg-slate-100'}`}>
            <Info className="h-3.5 w-3.5" />
          </button>
          <button onClick={onExport}
            className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-orange-500 to-red-500 px-4 py-1.5 text-xs font-semibold text-white shadow-sm hover:from-orange-600 hover:to-red-600">
            <Download className="h-3.5 w-3.5" /><span className="hidden sm:inline">Export PDF</span>
          </button>
        </div>
      </div>

      {/* ─── Bulk actions bar ─── */}
      {isSelectMode && selectedIds.size > 0 && (
        <div className="flex items-center gap-2 border-b border-violet-200 bg-violet-50 px-4 py-2">
          <span className="text-sm font-medium text-violet-700">{selectedIds.size} selected</span>
          <div className="h-4 w-px bg-violet-200" />
          <button onClick={handleMoveSelectedToRoot}
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-violet-700 hover:bg-violet-100">
            <ArrowUpToLine className="h-3.5 w-3.5" />Move to root
          </button>
          <button onClick={handleDeleteSelected}
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50">
            <Trash2 className="h-3.5 w-3.5" />Delete
          </button>
          <button onClick={() => { setSelectedIds(new Set()); setIsSelectMode(false); }}
            className="ml-auto text-xs text-violet-600 hover:text-violet-800">Cancel</button>
        </div>
      )}

      {/* ─── Tips ─── */}
      {showTips && (
        <div className="border-b border-blue-100 bg-blue-50 px-4 py-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-blue-800">
            <div className="flex items-center gap-2">
              <div className="shrink-0 h-[3px] w-5 bg-blue-500 rounded" />
              <span>Drop on <strong>edge</strong> = reorder</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="shrink-0 h-5 w-5 rounded bg-green-100 ring-2 ring-green-400" />
              <span>Drop on <strong>title</strong> = make child</span>
            </div>
            <div className="flex items-center gap-2">
              <ArrowUpToLine className="h-4 w-4 shrink-0 text-orange-500" />
              <span>Click arrow = <strong>move to root</strong></span>
            </div>
          </div>
        </div>
      )}

      {/* ─── Tree ─── */}
      <div className="flex-1 overflow-auto p-4 bg-slate-50/50">
        <DndContext
          sensors={sensors}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDragCancel={() => { setActiveId(null); setOverDropId(null); }}
        >
          <div className="space-y-0.5 rounded-xl border border-slate-200 bg-white p-2 shadow-sm min-h-[200px]">
            {pages.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <FolderTree className="h-12 w-12 text-slate-200 mb-3" />
                <p className="text-sm text-slate-400">No pages yet</p>
                <button onClick={() => setShowAddModal(true)}
                  className="mt-3 flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-200">
                  <Plus className="h-3.5 w-3.5" />Add first page
                </button>
              </div>
            ) : (
              pages.map((page) => (
                <DraggableTreeItem
                  key={page.id}
                  page={page}
                  depth={0}
                  activeId={activeId}
                  overDropId={overDropId}
                  onMoveToRoot={handleMoveToRoot}
                  selectedIds={selectedIds}
                  onToggleSelect={handleToggleSelect}
                  isSelectMode={isSelectMode}
                />
              ))
            )}
          </div>

          <DragOverlay dropAnimation={null}>
            {activePage ? (
              <div className="rounded-lg border-2 border-violet-400 bg-white px-4 py-2.5 shadow-xl">
                <div className="flex items-center gap-2">
                  <GripVertical className="h-4 w-4 text-violet-400" />
                  <span className="text-sm font-semibold text-violet-700">{activePage.title}</span>
                  {activePage.children.length > 0 && (
                    <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-bold text-violet-600">
                      +{countAllPages([activePage]) - 1}
                    </span>
                  )}
                </div>
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      </div>

      {/* ─── Add Page Modal ─── */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-800">Add Page</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Create blank page</label>
                <div className="flex gap-2">
                  <input type="text" value={newPageTitle} onChange={e => setNewPageTitle(e.target.value)}
                    placeholder="Page title..." autoFocus
                    className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-orange-300 focus:outline-none focus:ring-2 focus:ring-orange-100"
                    onKeyDown={e => e.key === 'Enter' && handleAddPage()} />
                  <button onClick={handleAddPage} disabled={!newPageTitle.trim()}
                    className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-medium text-white hover:bg-orange-600 disabled:opacity-50">Add</button>
                </div>
              </div>
              <div className="relative">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200" /></div>
                <div className="relative flex justify-center text-xs"><span className="bg-white px-2 text-slate-400">or</span></div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Upload HTML file</label>
                <input ref={fileInputRef} type="file" accept=".html" onChange={handleFileUpload}
                  className="w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200" />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
