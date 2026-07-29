import { useState } from 'react';
import { ChevronRight, FileText, FolderOpen, Folder } from 'lucide-react';
import type { NotionPage } from '../types';

interface TreeNodeProps {
  page: NotionPage;
  selectedId: string | null;
  onSelect: (page: NotionPage) => void;
  depth?: number;
}

function TreeNode({ page, selectedId, onSelect, depth = 0 }: TreeNodeProps) {
  const [expanded, setExpanded] = useState(depth < 2);
  const hasChildren = page.children.length > 0;
  const isSelected = selectedId === page.id;

  return (
    <div>
      <button
        onClick={() => {
          onSelect(page);
          if (hasChildren) setExpanded(!expanded);
        }}
        className={`
          group flex w-full items-center gap-1.5 rounded-lg px-2 py-1.5 text-left text-sm transition-all
          ${isSelected
            ? 'bg-orange-50 text-orange-700 font-medium'
            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
          }
        `}
        style={{ paddingLeft: `${depth * 16 + 8}px` }}
      >
        {hasChildren ? (
          <ChevronRight
            className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform ${expanded ? 'rotate-90' : ''}`}
          />
        ) : (
          <span className="w-3.5 shrink-0" />
        )}

        {hasChildren ? (
          expanded ? (
            <FolderOpen className="h-4 w-4 shrink-0 text-orange-400" />
          ) : (
            <Folder className="h-4 w-4 shrink-0 text-orange-400" />
          )
        ) : (
          <FileText className="h-4 w-4 shrink-0 text-slate-400" />
        )}

        <span className="truncate">{page.title}</span>

        {hasChildren && (
          <span className="ml-auto shrink-0 rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-400">
            {page.children.length}
          </span>
        )}
      </button>

      {expanded && hasChildren && (
        <div>
          {page.children.map((child) => (
            <TreeNode
              key={child.id}
              page={child}
              selectedId={selectedId}
              onSelect={onSelect}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface TreeViewProps {
  pages: NotionPage[];
  selectedId: string | null;
  onSelect: (page: NotionPage) => void;
}

export default function TreeView({ pages, selectedId, onSelect }: TreeViewProps) {
  return (
    <div className="space-y-0.5 py-2">
      {pages.map((page) => (
        <TreeNode
          key={page.id}
          page={page}
          selectedId={selectedId}
          onSelect={onSelect}
        />
      ))}
    </div>
  );
}
