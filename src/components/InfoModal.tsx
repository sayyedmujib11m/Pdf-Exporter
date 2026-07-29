import { X, FileText, TreePine, BookOpen, Link, Image, Table, Code, List, FolderTree, GripVertical } from 'lucide-react';

interface InfoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function InfoModal({ isOpen, onClose }: InfoModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm p-4">
      <div className="relative max-h-[85vh] w-full max-w-2xl overflow-auto rounded-2xl bg-white p-8 shadow-2xl">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-red-600 shadow-md shadow-orange-200">
            <FileText className="h-5 w-5 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              About Notion<span className="text-orange-600">PDF</span>
            </h2>
            <p className="text-sm text-slate-400">Hierarchy-Preserving PDF Converter</p>
          </div>
        </div>

        <div className="space-y-6 text-sm text-slate-600">
          <div>
            <h3 className="mb-2 font-semibold text-slate-800">What is this?</h3>
            <p className="leading-relaxed">
              NotionPDF is a specialized tool that converts exported Notion content into well-structured 
              PDFs while preserving the original document hierarchy. Unlike typical HTML-to-PDF converters 
              that flatten the structure, NotionPDF understands Notion's directory-based export format 
              and maintains the parent-child relationships between pages.
            </p>
          </div>

          {/* NEW: File Organizer highlight */}
          <div className="rounded-xl border-2 border-violet-200 bg-gradient-to-br from-violet-50 to-purple-50 p-4">
            <div className="flex items-center gap-2 mb-2">
              <FolderTree className="h-5 w-5 text-violet-600" />
              <h3 className="font-bold text-violet-800">NEW: File Organizer</h3>
              <span className="rounded bg-violet-200 px-1.5 py-0.5 text-[10px] font-bold text-violet-700">
                DRAG & DROP
              </span>
            </div>
            <p className="text-violet-700 text-[13px] leading-relaxed mb-3">
              If the automatic hierarchy detection doesn't work perfectly for your export, you can now 
              <strong> manually reorganize your pages</strong> using drag and drop!
            </p>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="flex items-center gap-2 rounded-lg bg-white/60 px-3 py-2">
                <GripVertical className="h-3.5 w-3.5 text-violet-400" />
                <span className="text-violet-700">Drag pages to reorder</span>
              </div>
              <div className="flex items-center gap-2 rounded-lg bg-white/60 px-3 py-2">
                <span className="text-violet-700">Drop as child, sibling, or root</span>
              </div>
              <div className="flex items-center gap-2 rounded-lg bg-white/60 px-3 py-2">
                <span className="text-violet-700">Undo/reset changes</span>
              </div>
              <div className="flex items-center gap-2 rounded-lg bg-white/60 px-3 py-2">
                <span className="text-violet-700">Flatten or sort A-Z</span>
              </div>
            </div>
          </div>

          <div>
            <h3 className="mb-3 font-semibold text-slate-800">Key Features</h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {[
                { icon: TreePine, title: 'Hierarchy Preservation', desc: 'Maintains parent-child page structure from the directory tree' },
                { icon: FolderTree, title: 'Manual Organizer', desc: 'Drag & drop to fix hierarchy when auto-detection fails' },
                { icon: BookOpen, title: 'Table of Contents', desc: 'Auto-generated hierarchical TOC with proper nesting' },
                { icon: Link, title: 'Internal Links', desc: 'Preserves internal page references as in-document anchors' },
                { icon: Image, title: 'Rich Media', desc: 'Handles images, callouts, and embedded content' },
                { icon: Table, title: 'Tables', desc: 'Clean table rendering with proper formatting' },
                { icon: Code, title: 'Code Blocks', desc: 'Syntax-highlighted code blocks with background' },
                { icon: List, title: 'Multiple Outputs', desc: 'Single PDF or separate PDFs per top-level section' },
              ].map(({ icon: Icon, title, desc }) => (
                <div key={title} className="flex gap-3 rounded-lg border border-slate-100 p-3">
                  <Icon className="h-4 w-4 shrink-0 text-orange-500 mt-0.5" />
                  <div>
                    <div className="text-xs font-semibold text-slate-700">{title}</div>
                    <div className="text-[11px] text-slate-400">{desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="mb-2 font-semibold text-slate-800">How to Use</h3>
            <ol className="space-y-2 text-sm">
              <li className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-100 text-xs font-bold text-orange-600">1</span>
                <span>Export your Notion workspace as HTML (Settings → Export → HTML)</span>
              </li>
              <li className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-100 text-xs font-bold text-orange-600">2</span>
                <span>Upload the exported .zip file to NotionPDF</span>
              </li>
              <li className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-100 text-xs font-bold text-orange-600">3</span>
                <span>Preview the page hierarchy — use <strong>Organize</strong> tab to fix if needed</span>
              </li>
              <li className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-100 text-xs font-bold text-orange-600">4</span>
                <span>Adjust export settings and generate your structured PDF</span>
              </li>
            </ol>
          </div>

          <div className="rounded-lg bg-slate-50 p-4 text-xs text-slate-500">
            <strong className="text-slate-700">Privacy:</strong> All processing happens entirely in your browser. 
            No files are uploaded to any server. Your documents remain completely private.
          </div>
        </div>
      </div>
    </div>
  );
}
