import { Download, FileText, Zap } from 'lucide-react';
import type { NotionPage, ConversionSettings } from '../types';
import { countPages } from '../utils/notionParser';

interface ExportPanelProps {
  pages: NotionPage[];
  settings: ConversionSettings;
  onGenerate: () => void;
  isGenerating: boolean;
}

export default function ExportPanel({ pages, settings, onGenerate, isGenerating }: ExportPanelProps) {
  const totalPages = countPages(pages);
  const topLevelCount = pages.length;

  return (
    <div className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center gap-2">
        <Zap className="h-4 w-4 text-orange-500" />
        <h3 className="text-sm font-semibold text-slate-700">Export Summary</h3>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3">
        <div className="rounded-lg bg-slate-50 p-3">
          <div className="text-xl font-bold text-slate-800">{totalPages}</div>
          <div className="text-[10px] font-medium text-slate-400 uppercase">Total Pages</div>
        </div>
        <div className="rounded-lg bg-slate-50 p-3">
          <div className="text-xl font-bold text-slate-800">{topLevelCount}</div>
          <div className="text-[10px] font-medium text-slate-400 uppercase">Top Sections</div>
        </div>
      </div>

      <div className="mb-4 space-y-2 text-xs text-slate-500">
        <div className="flex items-center justify-between">
          <span>Output</span>
          <span className="font-medium text-slate-700">
            {settings.outputMode === 'single' ? 'Single PDF' : `${topLevelCount} PDFs`}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span>Page Size</span>
          <span className="font-medium text-slate-700 uppercase">{settings.pageSize}</span>
        </div>
        <div className="flex items-center justify-between">
          <span>TOC</span>
          <span className={`font-medium ${settings.includeTableOfContents ? 'text-green-600' : 'text-slate-400'}`}>
            {settings.includeTableOfContents ? 'Included' : 'Excluded'}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span>Cover Page</span>
          <span className={`font-medium ${settings.includeCoverPage ? 'text-green-600' : 'text-slate-400'}`}>
            {settings.includeCoverPage ? 'Included' : 'Excluded'}
          </span>
        </div>
      </div>

      <button
        onClick={onGenerate}
        disabled={isGenerating}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-red-600 px-4 py-3 text-sm font-semibold text-white shadow-md shadow-orange-200 transition-all hover:shadow-lg hover:shadow-orange-300 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isGenerating ? (
          <>
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
            Generating...
          </>
        ) : (
          <>
            <Download className="h-4 w-4" />
            Generate & Download PDF
          </>
        )}
      </button>

      <div className="mt-3 flex items-center gap-1.5 rounded-lg bg-orange-50 p-2.5 text-[10px] text-orange-600">
        <FileText className="h-3 w-3 shrink-0" />
        PDF generation happens entirely in your browser. No files are uploaded to any server.
      </div>
    </div>
  );
}
