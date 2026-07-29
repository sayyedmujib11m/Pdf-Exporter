import { useState, useCallback } from 'react';
import type { NotionPage, ConversionSettings, ProcessingStatus } from './types';
import { parseNotionExport } from './utils/notionParser';
import { generatePDF, downloadBlob } from './utils/pdfGenerator';
import { createSampleTree } from './utils/sampleData';
import Header from './components/Header';
import UploadZone from './components/UploadZone';
import TreeView from './components/TreeView';
import PagePreview from './components/PagePreview';
import TableOfContents from './components/TableOfContents';
import SettingsPanel from './components/SettingsPanel';
import ExportPanel from './components/ExportPanel';
import StatsBar from './components/StatsBar';
import ProcessingOverlay from './components/ProcessingOverlay';
import InfoModal from './components/InfoModal';
import FileOrganizer from './components/FileOrganizer';
import { BookOpen, List, Settings, FolderTree, PanelLeftClose, PanelLeft, Download } from 'lucide-react';
import { findPageById } from './utils/treeOperations';

const defaultSettings: ConversionSettings = {
  outputMode: 'single',
  includeTableOfContents: true,
  includeCoverPage: true,
  preserveLinks: true,
  pageSize: 'a4',
  fontSize: 'medium',
  theme: 'light',
  headerFooter: true,
};

type ViewTab = 'preview' | 'toc' | 'organize';
type SidePanel = 'tree' | 'settings' | null;

export default function App() {
  const [pages, setPages] = useState<NotionPage[]>([]);
  const [selectedPage, setSelectedPage] = useState<NotionPage | null>(null);
  const [settings, setSettings] = useState<ConversionSettings>(defaultSettings);
  const [status, setStatus] = useState<ProcessingStatus>({
    stage: 'idle',
    progress: 0,
    message: '',
    totalFiles: 0,
    processedFiles: 0,
  });
  const [showInfo, setShowInfo] = useState(false);
  const [viewTab, setViewTab] = useState<ViewTab>('preview');
  const [sidePanel, setSidePanel] = useState<SidePanel>('tree');
  const [isGenerating, setIsGenerating] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const hasData = pages.length > 0;

  const handleFileSelected = useCallback(async (file: File) => {
    setStatus({
      stage: 'extracting',
      progress: 0,
      message: 'Starting extraction...',
      totalFiles: 0,
      processedFiles: 0,
    });

    try {
      const tree = await parseNotionExport(file, (progress, message) => {
        setStatus((prev) => ({
          ...prev,
          progress,
          message,
          stage: progress < 50 ? 'extracting' : progress < 80 ? 'building-tree' : 'rendering',
        }));
      });

      setPages(tree);
      setSelectedPage(tree[0] || null);
      setStatus({ stage: 'complete', progress: 100, message: 'Export parsed successfully!', totalFiles: 0, processedFiles: 0 });
      setTimeout(() => {
        setStatus({ stage: 'idle', progress: 0, message: '', totalFiles: 0, processedFiles: 0 });
      }, 1500);
    } catch (err) {
      setStatus({
        stage: 'error',
        progress: 0,
        message: `Failed to parse export: ${err instanceof Error ? err.message : 'Unknown error'}`,
        totalFiles: 0,
        processedFiles: 0,
      });
      setTimeout(() => {
        setStatus({ stage: 'idle', progress: 0, message: '', totalFiles: 0, processedFiles: 0 });
      }, 3000);
    }
  }, []);

  const handleUseSample = useCallback(() => {
    const sample = createSampleTree();
    setPages(sample);
    setSelectedPage(sample[0]);
  }, []);

  const handleReset = useCallback(() => {
    setPages([]);
    setSelectedPage(null);
    setViewTab('preview');
    setSidePanel('tree');
  }, []);

  const handleGenerate = useCallback(async () => {
    setIsGenerating(true);
    setStatus({
      stage: 'generating-pdf',
      progress: 0,
      message: 'Initializing PDF generation...',
      totalFiles: 0,
      processedFiles: 0,
    });

    try {
      const blobs = await generatePDF(pages, settings, (progress, message) => {
        setStatus((prev) => ({ ...prev, progress, message }));
      });

      if (settings.outputMode === 'single' && blobs.length === 1) {
        downloadBlob(blobs[0], 'notion-export.pdf');
      } else {
        for (let i = 0; i < blobs.length; i++) {
          const name = pages[i]?.title || `section-${i + 1}`;
          downloadBlob(blobs[i], `${name.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`);
        }
      }

      setStatus({
        stage: 'complete',
        progress: 100,
        message: `PDF${blobs.length > 1 ? 's' : ''} downloaded successfully!`,
        totalFiles: 0,
        processedFiles: 0,
      });
      setTimeout(() => {
        setStatus({ stage: 'idle', progress: 0, message: '', totalFiles: 0, processedFiles: 0 });
      }, 2000);
    } catch (err) {
      setStatus({
        stage: 'error',
        progress: 0,
        message: `PDF generation failed: ${err instanceof Error ? err.message : 'Unknown error'}`,
        totalFiles: 0,
        processedFiles: 0,
      });
      setTimeout(() => {
        setStatus({ stage: 'idle', progress: 0, message: '', totalFiles: 0, processedFiles: 0 });
      }, 3000);
    }

    setIsGenerating(false);
  }, [pages, settings]);

  const handleNavigate = useCallback((page: NotionPage) => {
    setSelectedPage(page);
    setViewTab('preview');
  }, []);

  const handlePagesChange = useCallback((newPages: NotionPage[]) => {
    setPages(newPages);
    if (selectedPage) {
      const stillExists = findPageById(newPages, selectedPage.id);
      if (!stillExists) {
        setSelectedPage(newPages[0] || null);
      } else {
        setSelectedPage(stillExists);
      }
    }
  }, [selectedPage]);

  return (
    <div className="flex h-screen flex-col bg-slate-50">
      <Header
        hasData={hasData}
        onReset={handleReset}
        onShowInfo={() => setShowInfo(true)}
      />

      {!hasData ? (
        <UploadZone onFileSelected={handleFileSelected} onUseSample={handleUseSample} />
      ) : (
        <div className="flex flex-1 overflow-hidden">
          {/* Left Sidebar */}
          <aside
            className={`
              ${sidebarOpen ? 'w-80' : 'w-0'}
              shrink-0 border-r border-slate-200 bg-white transition-all duration-300 overflow-hidden
              flex flex-col
            `}
          >
            {sidebarOpen && (
              <>
                {/* Sidebar Header */}
                <div className="flex items-center justify-between border-b border-slate-100 px-3 py-2">
                  <div className="flex gap-1">
                    <button
                      onClick={() => setSidePanel('tree')}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        sidePanel === 'tree'
                          ? 'bg-orange-50 text-orange-700'
                          : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'
                      }`}
                    >
                      <BookOpen className="inline h-3.5 w-3.5 mr-1" />
                      Pages
                    </button>
                    <button
                      onClick={() => setSidePanel('settings')}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        sidePanel === 'settings'
                          ? 'bg-orange-50 text-orange-700'
                          : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'
                      }`}
                    >
                      <Settings className="inline h-3.5 w-3.5 mr-1" />
                      Settings
                    </button>
                  </div>
                </div>

                <StatsBar pages={pages} onSuggestOrganize={() => setViewTab('organize')} />

                {/* Sidebar Content */}
                <div className="flex-1 overflow-auto px-2 py-2">
                  {sidePanel === 'tree' ? (
                    <TreeView
                      pages={pages}
                      selectedId={selectedPage?.id || null}
                      onSelect={handleNavigate}
                    />
                  ) : (
                    <SettingsPanel settings={settings} onUpdate={setSettings} />
                  )}
                </div>

                {/* Export Panel */}
                <div className="border-t border-slate-100 p-3">
                  <ExportPanel
                    pages={pages}
                    settings={settings}
                    onGenerate={handleGenerate}
                    isGenerating={isGenerating}
                  />
                </div>
              </>
            )}
          </aside>

          {/* Main Content */}
          <main className="flex flex-1 flex-col overflow-hidden">
            {/* Toolbar */}
            <div className="flex items-center gap-2 border-b border-slate-200 bg-white px-3 py-2">
              {/* Sidebar toggle */}
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
                title={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
              >
                {sidebarOpen ? (
                  <PanelLeftClose className="h-4 w-4" />
                ) : (
                  <PanelLeft className="h-4 w-4" />
                )}
              </button>

              <div className="h-5 w-px bg-slate-200" />

              {/* View tabs */}
              <button
                onClick={() => setViewTab('preview')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  viewTab === 'preview'
                    ? 'bg-orange-50 text-orange-700'
                    : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Preview</span>
              </button>
              <button
                onClick={() => setViewTab('toc')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  viewTab === 'toc'
                    ? 'bg-orange-50 text-orange-700'
                    : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'
                }`}
              >
                <List className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Contents</span>
              </button>
              <button
                onClick={() => setViewTab('organize')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  viewTab === 'organize'
                    ? 'bg-violet-50 text-violet-700'
                    : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'
                }`}
              >
                <FolderTree className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Organize</span>
              </button>

              {/* Right side - Download button */}
              <div className="ml-auto flex items-center gap-2">
                <button
                  onClick={handleGenerate}
                  disabled={isGenerating}
                  className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-orange-500 to-red-500 px-4 py-1.5 text-xs font-semibold text-white shadow-sm hover:from-orange-600 hover:to-red-600 transition-all disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Download PDF</span>
                  <span className="sm:hidden">PDF</span>
                </button>
              </div>
            </div>

            {/* Content area */}
            <div className="flex-1 overflow-hidden bg-white">
              {viewTab === 'organize' ? (
                <FileOrganizer pages={pages} onPagesChange={handlePagesChange} onExport={handleGenerate} />
              ) : viewTab === 'preview' && selectedPage ? (
                <PagePreview
                  page={selectedPage}
                  allPages={pages}
                  onNavigate={handleNavigate}
                />
              ) : viewTab === 'preview' && !selectedPage ? (
                <div className="flex h-full items-center justify-center text-slate-400">
                  <div className="text-center">
                    <BookOpen className="mx-auto mb-3 h-12 w-12 text-slate-200" />
                    <p className="text-sm font-medium">Select a page from the sidebar</p>
                    <p className="text-xs text-slate-300">to preview its content</p>
                  </div>
                </div>
              ) : (
                <TableOfContents pages={pages} onNavigate={handleNavigate} />
              )}
            </div>
          </main>
        </div>
      )}

      {/* Overlays */}
      <ProcessingOverlay status={status} />
      <InfoModal isOpen={showInfo} onClose={() => setShowInfo(false)} />
    </div>
  );
}
