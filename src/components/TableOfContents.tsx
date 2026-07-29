import { List, FileText, FolderOpen } from 'lucide-react';
import type { NotionPage } from '../types';

interface TableOfContentsProps {
  pages: NotionPage[];
  onNavigate: (page: NotionPage) => void;
}

function TocEntry({ page, onNavigate }: { page: NotionPage; onNavigate: (page: NotionPage) => void }) {
  const hasChildren = page.children.length > 0;

  return (
    <div>
      <button
        onClick={() => onNavigate(page)}
        className="group flex w-full items-center gap-2 rounded-md px-3 py-1.5 text-left transition-colors hover:bg-orange-50"
        style={{ paddingLeft: `${page.depth * 20 + 12}px` }}
      >
        {hasChildren ? (
          <FolderOpen className="h-3.5 w-3.5 shrink-0 text-orange-400" />
        ) : (
          <FileText className="h-3.5 w-3.5 shrink-0 text-slate-300" />
        )}
        <span className={`text-sm ${page.depth === 0 ? 'font-semibold text-slate-800' : 'text-slate-600'}`}>
          {page.title}
        </span>
        <span className="ml-auto flex h-5 w-5 shrink-0 items-center justify-center rounded bg-slate-100 text-[10px] font-medium text-slate-400 opacity-0 transition-opacity group-hover:opacity-100">
          →
        </span>
      </button>
      {page.children.map((child) => (
        <TocEntry key={child.id} page={child} onNavigate={onNavigate} />
      ))}
    </div>
  );
}

export default function TableOfContents({ pages, onNavigate }: TableOfContentsProps) {
  return (
    <div className="mx-auto max-w-3xl px-6 py-8">
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-red-500">
          <List className="h-5 w-5 text-white" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-900">Table of Contents</h2>
          <p className="text-sm text-slate-400">Hierarchical document structure</p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm">
        {pages.map((page) => (
          <TocEntry key={page.id} page={page} onNavigate={onNavigate} />
        ))}
      </div>
    </div>
  );
}
