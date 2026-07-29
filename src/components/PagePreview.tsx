import { ChevronRight, FolderOpen } from 'lucide-react';
import type { NotionPage } from '../types';

interface PagePreviewProps {
  page: NotionPage;
  allPages: NotionPage[];
  onNavigate: (page: NotionPage) => void;
}

function getBreadcrumb(page: NotionPage, allPages: NotionPage[]): NotionPage[] {
  const crumbs: NotionPage[] = [];
  
  function findPage(pages: NotionPage[], targetId: string): NotionPage | null {
    for (const p of pages) {
      if (p.id === targetId) return p;
      const found = findPage(p.children, targetId);
      if (found) return found;
    }
    return null;
  }

  let current: NotionPage | null = page;
  while (current) {
    crumbs.unshift(current);
    if (current.parentId) {
      current = findPage(allPages, current.parentId);
    } else {
      current = null;
    }
  }

  return crumbs;
}

export default function PagePreview({ page, allPages, onNavigate }: PagePreviewProps) {
  const breadcrumbs = getBreadcrumb(page, allPages);

  return (
    <div className="flex flex-1 flex-col h-full overflow-hidden bg-white">
      {/* Breadcrumb navigation */}
      <div className="sticky top-0 z-10 flex items-center gap-1.5 border-b border-slate-100 bg-white/95 backdrop-blur-sm px-6 py-2.5">
        {breadcrumbs.map((crumb, i) => (
          <span key={crumb.id} className="flex items-center gap-1.5">
            {i > 0 && <ChevronRight className="h-3.5 w-3.5 text-slate-300 shrink-0" />}
            <button
              onClick={() => onNavigate(crumb)}
              className={`text-sm transition-colors hover:bg-slate-100 px-1.5 py-0.5 rounded ${
                crumb.id === page.id
                  ? 'font-medium text-slate-900'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {crumb.title}
            </button>
          </span>
        ))}
      </div>

      {/* Main content */}
      <div className="flex-1 overflow-auto">
        <article className="mx-auto max-w-4xl px-8 py-10">
          {/* Page header */}
          <header className="mb-8">
            {/* Page icon / emoji placeholder */}
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-xl bg-gradient-to-br from-slate-50 to-slate-100 text-3xl shadow-sm border border-slate-100">
              {page.children.length > 0 ? '📁' : '📄'}
            </div>
            
            {/* Page title */}
            <h1 className="text-4xl font-bold text-slate-900 tracking-tight mb-3">
              {page.title}
            </h1>
            
            {/* Page metadata */}
            <div className="flex items-center gap-3 text-sm text-slate-400">
              {page.depth > 0 && (
                <span className="flex items-center gap-1">
                  <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-0.5 text-xs font-medium text-orange-600">
                    Level {page.depth}
                  </span>
                </span>
              )}
              {page.children.length > 0 && (
                <span className="flex items-center gap-1">
                  <FolderOpen className="h-3.5 w-3.5" />
                  {page.children.length} sub-page{page.children.length !== 1 ? 's' : ''}
                </span>
              )}
            </div>
          </header>

          {/* Rendered HTML content with Notion-like styling */}
          <div
            className="notion-content"
            dangerouslySetInnerHTML={{ __html: page.htmlContent }}
          />

          {/* Child pages section */}
          {page.children.length > 0 && (
            <section className="mt-12 pt-8 border-t border-slate-100">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-800 mb-4">
                <FolderOpen className="h-5 w-5 text-amber-500" />
                Pages inside
                <span className="ml-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-sm font-medium text-slate-500">
                  {page.children.length}
                </span>
              </h2>
              
              <div className="grid gap-3 sm:grid-cols-2">
                {page.children.map((child) => (
                  <button
                    key={child.id}
                    onClick={() => onNavigate(child)}
                    className="group flex items-start gap-4 rounded-xl border border-slate-100 bg-white p-4 text-left shadow-sm transition-all hover:border-slate-200 hover:shadow-md hover:bg-slate-50/50"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-orange-50 to-amber-50 text-lg border border-orange-100 group-hover:scale-105 transition-transform">
                      {child.children.length > 0 ? '📁' : '📄'}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-slate-800 group-hover:text-orange-600 transition-colors truncate">
                        {child.title}
                      </p>
                      <p className="text-sm text-slate-400 mt-0.5">
                        {child.children.length > 0
                          ? `${child.children.length} sub-page${child.children.length !== 1 ? 's' : ''}`
                          : 'No sub-pages'}
                      </p>
                    </div>
                    <ChevronRight className="h-5 w-5 shrink-0 text-slate-300 group-hover:text-orange-400 group-hover:translate-x-0.5 transition-all mt-2.5" />
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Navigation footer */}
          <nav className="mt-12 pt-8 border-t border-slate-100">
            <div className="flex items-center justify-between text-sm">
              {breadcrumbs.length > 1 && (
                <button
                  onClick={() => onNavigate(breadcrumbs[breadcrumbs.length - 2])}
                  className="flex items-center gap-2 text-slate-500 hover:text-slate-700 transition-colors"
                >
                  <ChevronRight className="h-4 w-4 rotate-180" />
                  Back to {breadcrumbs[breadcrumbs.length - 2].title}
                </button>
              )}
            </div>
          </nav>
        </article>
      </div>
    </div>
  );
}
