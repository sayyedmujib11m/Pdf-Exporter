import { useState } from 'react';
import { FileText, Layers, GitBranch, ChevronDown, ChevronUp, TreePine, AlertTriangle } from 'lucide-react';
import type { NotionPage } from '../types';
import { countPages } from '../utils/notionParser';

interface StatsBarProps {
  pages: NotionPage[];
  onSuggestOrganize?: () => void;
}

function getMaxDepth(pages: NotionPage[]): number {
  let max = 0;
  function walk(page: NotionPage) {
    if (page.depth > max) max = page.depth;
    page.children.forEach(walk);
  }
  pages.forEach(walk);
  return max;
}

function HierarchySummary({ pages }: { pages: NotionPage[] }) {
  function renderLine(page: NotionPage, isLast: boolean, prefix: string) {
    const connector = isLast ? '└── ' : '├── ';
    const childPrefix = prefix + (isLast ? '    ' : '│   ');
    const lines: React.JSX.Element[] = [];

    lines.push(
      <div key={page.id} className="flex items-center gap-1">
        <span className="text-slate-300 select-none whitespace-pre font-mono text-[11px]">
          {prefix}{connector}
        </span>
        <span className={`text-[11px] ${page.children.length > 0 ? 'font-semibold text-orange-600' : 'text-slate-500'}`}>
          {page.title}
        </span>
        {page.children.length > 0 && (
          <span className="ml-1 rounded bg-orange-50 px-1 py-px text-[9px] font-medium text-orange-400">
            {page.children.length}
          </span>
        )}
      </div>
    );

    page.children.forEach((child, i) => {
      const childIsLast = i === page.children.length - 1;
      lines.push(...renderLine(child, childIsLast, childPrefix));
    });

    return lines;
  }

  return (
    <div className="border-t border-slate-100 bg-slate-50/50 px-4 py-3">
      <div className="flex items-center gap-1.5 mb-2">
        <TreePine className="h-3 w-3 text-green-500" />
        <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
          Resolved Hierarchy
        </span>
      </div>
      <div className="max-h-48 overflow-auto rounded-lg border border-slate-100 bg-white p-2">
        {pages.map((page, i) => {
          const isLast = i === pages.length - 1;
          const connector = isLast ? '└── ' : '├── ';
          const childPrefix = isLast ? '    ' : '│   ';

          return (
            <div key={page.id}>
              <div className="flex items-center gap-1">
                <span className="text-slate-300 select-none whitespace-pre font-mono text-[11px]">
                  {connector}
                </span>
                <span className="text-[11px] font-semibold text-orange-600">
                  {page.title}
                </span>
                {page.children.length > 0 && (
                  <span className="ml-1 rounded bg-orange-50 px-1 py-px text-[9px] font-medium text-orange-400">
                    {page.children.length}
                  </span>
                )}
              </div>
              {page.children.map((child, ci) => {
                const childIsLast = ci === page.children.length - 1;
                return renderLine(child, childIsLast, childPrefix).map((el) => el);
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function StatsBar({ pages, onSuggestOrganize }: StatsBarProps) {
  const [showHierarchy, setShowHierarchy] = useState(false);
  const total = countPages(pages);
  const topLevel = pages.length;
  const maxDepth = getMaxDepth(pages);

  // Detect potential hierarchy issues:
  // - Many root pages relative to total (suggests flat structure when it shouldn't be)
  // - Very shallow depth when there are many pages
  const flatRatio = topLevel / total;
  const hasHierarchyWarning = total > 5 && (flatRatio > 0.5 || (total > 10 && maxDepth === 0));

  return (
    <div>
      <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50/80 px-4 py-2">
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <FileText className="h-3.5 w-3.5 text-orange-400" />
          <span className="font-semibold text-slate-700">{total}</span>
          <span className="hidden sm:inline">pages</span>
        </div>
        <div className="h-3 w-px bg-slate-200" />
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <Layers className="h-3.5 w-3.5 text-blue-400" />
          <span className="font-semibold text-slate-700">{topLevel}</span>
          <span className="hidden sm:inline">root</span>
        </div>
        <div className="h-3 w-px bg-slate-200" />
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <GitBranch className="h-3.5 w-3.5 text-green-400" />
          <span className="font-semibold text-slate-700">{maxDepth + 1}</span>
          <span className="hidden sm:inline">levels</span>
        </div>
        <button
          onClick={() => setShowHierarchy(!showHierarchy)}
          className="ml-auto flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
        >
          {showHierarchy ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          Tree
        </button>
      </div>

      {/* Hierarchy warning */}
      {hasHierarchyWarning && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2">
          <div className="flex items-center gap-2 text-[11px] text-amber-700">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            <span>
              <strong>Hierarchy may need adjustment.</strong>
              {' '}Many pages at root level — expected nesting may not have been detected.
            </span>
            {onSuggestOrganize && (
              <button
                onClick={onSuggestOrganize}
                className="ml-auto shrink-0 rounded bg-amber-200 px-2 py-0.5 font-medium text-amber-800 hover:bg-amber-300 transition-colors"
              >
                Organize →
              </button>
            )}
          </div>
        </div>
      )}

      {showHierarchy && <HierarchySummary pages={pages} />}
    </div>
  );
}
