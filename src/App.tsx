import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileCode2,
  FolderGit2,
  Maximize2,
  Minimize2,
  Monitor,
  RotateCcw,
  Search,
  Smartphone,
  Tablet,
  Terminal,
} from 'lucide-react';

type NavTab = 'live' | 'overview' | 'source' | 'wallpapers' | 'guide';
type CategoryFilter = 'all' | 'kotlin' | 'xml' | 'gradle' | 'asset' | 'docs';
type PreviewViewport = 'phone-portrait' | 'phone-landscape' | 'tablet' | 'full';

interface ProjectFileNode {
  path: string;
  name: string;
  sizeBytes: number;
  lineCount: number;
  category: 'kotlin' | 'xml' | 'gradle' | 'docs' | 'asset';
  isBinary: boolean;
}

interface ProjectSummary {
  totalFiles: number;
  kotlinFiles: number;
  xmlFiles: number;
  gradleAndCiFiles: number;
  totalLines: number;
  totalBytes: number;
}

const KEY_MODULES = [
  {
    title: 'Android Home Launcher Core',
    path: 'app/src/main/java/com/artdroid/launcher/LauncherActivity.kt',
    summary: 'Registers MAIN, HOME, and DEFAULT intent filters and routes Home presses cleanly to DesktopActivity.',
  },
  {
    title: 'Futuristic Desktop OS Surface',
    path: 'app/src/main/assets/artdroid_os/index.html',
    summary: 'ES5-safe glassmorphic Desktop OS UI with Splash, Lock Screen, 7 widgets, Start Menu, Control Center & SAF Explorer.',
  },
  {
    title: 'Android Native WebView Bridge',
    path: 'app/src/main/java/com/artdroid/launcher/AndroidNativeBridge.kt',
    summary: 'Exposes real installed apps, battery/RAM/network telemetry, SAF files, volume, and Keyguard unlock to the UI.',
  },
  {
    title: 'Desktop Workspace & Fallback',
    path: 'app/src/main/java/com/artdroid/launcher/DesktopActivity.kt',
    summary: 'Hosts the ArtDroid Desktop OS WebView with Edge-to-Edge insets, Keyguard unlock, and native RecyclerView fallback.',
  },
  {
    title: 'PackageManager App Repository',
    path: 'app/src/main/java/com/artdroid/launcher/AppRepository.kt',
    summary: 'Queries real launchable Android apps, caches icons with LruCache, and persists Room shortcuts.',
  },
  {
    title: 'GitHub Actions APK Pipeline',
    path: '.github/workflows/android-build.yml',
    summary: 'Builds app-debug.apk and app-release.apk on push to main using Java 17, Android SDK 35, and Gradle 8.9.',
  },
];

const BUNDLED_WALLPAPERS = [
  {
    key: 'wallpaper_fluent_blue',
    title: 'Fluent Azure Waves',
    subtitle: 'Default desktop backdrop · 16:9 bundled resource',
    src: '/src/assets/images/wallpaper_fluent_blue_1796456281622.jpg',
    fallbackClass: 'from-sky-200 via-blue-400 to-indigo-700',
  },
  {
    key: 'wallpaper_fluent_dark',
    title: 'Obsidian Fold',
    subtitle: 'Dark mode backdrop · 16:9 bundled resource',
    src: '/src/assets/images/wallpaper_fluent_dark_1796456281498.jpg',
    fallbackClass: 'from-slate-800 via-slate-900 to-indigo-950',
  },
  {
    key: 'wallpaper_fluent_minimal',
    title: 'Studio Frost',
    subtitle: 'Minimalist daylight backdrop · 16:9 bundled resource',
    src: '/src/assets/images/wallpaper_fluent_minimal_1796456282100.jpg',
    fallbackClass: 'from-slate-100 via-slate-200 to-slate-400',
  },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('live');
  const [previewViewport, setPreviewViewport] = useState<PreviewViewport>('tablet');
  const [previewFullscreen, setPreviewFullscreen] = useState(false);
  const [previewKey, setPreviewKey] = useState(0);
  const [files, setFiles] = useState<ProjectFileNode[]>([]);
  const [summary, setSummary] = useState<ProjectSummary | null>(null);
  const [loadingTree, setLoadingTree] = useState(true);
  const [treeError, setTreeError] = useState<string | null>(null);

  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPath, setSelectedPath] = useState<string>(
    'app/src/main/java/com/artdroid/launcher/AndroidNativeBridge.kt'
  );
  const [fileContent, setFileContent] = useState<string>('');
  const [fileIsBinary, setFileIsBinary] = useState(false);
  const [loadingFile, setLoadingFile] = useState(false);
  const [copied, setCopied] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let mounted = true;
    setLoadingTree(true);
    fetch('/api/project/tree')
      .then((res) => {
        if (!res.ok) throw new Error('Unable to load Android repository tree');
        return res.json();
      })
      .then((data) => {
        if (!mounted) return;
        setFiles(data.files || []);
        setSummary(data.summary || null);
        setLoadingTree(false);
      })
      .catch((err) => {
        if (!mounted) return;
        setTreeError(err.message || 'Failed to read repository');
        setLoadingTree(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedPath) return;
    let mounted = true;
    setLoadingFile(true);
    fetch(`/api/project/file?path=${encodeURIComponent(selectedPath)}`)
      .then((res) => {
        if (!res.ok) throw new Error('Unable to load file');
        return res.json();
      })
      .then((data) => {
        if (!mounted) return;
        setFileIsBinary(Boolean(data.isBinary));
        setFileContent(data.content || '');
        setLoadingFile(false);
      })
      .catch(() => {
        if (!mounted) return;
        setFileIsBinary(false);
        setFileContent('');
        setLoadingFile(false);
      });
    return () => {
      mounted = false;
    };
  }, [selectedPath]);

  const filteredFiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return files.filter((file) => {
      const catOk = categoryFilter === 'all' || file.category === categoryFilter;
      const searchOk = !q || file.path.toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [files, categoryFilter, searchQuery]);

  const selectedFileMeta = useMemo(
    () => files.find((f) => f.path === selectedPath) || null,
    [files, selectedPath]
  );

  const openFileInExplorer = (filePath: string) => {
    setSelectedPath(filePath);
    setActiveTab('source');
  };

  const handleCopySource = () => {
    if (!fileContent) return;
    navigator.clipboard.writeText(fileContent).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };

  const handleDownloadZip = () => {
    window.location.href = '/api/project/download-zip';
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Three-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-6 py-3.5 flex items-center justify-between gap-8">
        <a
          href="#overview"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('overview');
          }}
          className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 font-display"
        >
          ArtDroid Launcher
        </a>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <button
            type="button"
            onClick={() => setActiveTab('live')}
            className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors ${
              activeTab === 'live'
                ? 'text-slate-900 border-b-2 border-blue-600'
                : 'hover:text-slate-900'
            }`}
          >
            Live OS Preview
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors ${
              activeTab === 'overview'
                ? 'text-slate-900 border-b-2 border-blue-600'
                : 'hover:text-slate-900'
            }`}
          >
            Overview
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('source')}
            className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors ${
              activeTab === 'source'
                ? 'text-slate-900 border-b-2 border-blue-600'
                : 'hover:text-slate-900'
            }`}
          >
            Source Tree
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('wallpapers')}
            className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors ${
              activeTab === 'wallpapers'
                ? 'text-slate-900 border-b-2 border-blue-600'
                : 'hover:text-slate-900'
            }`}
          >
            Wallpapers
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('guide')}
            className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors ${
              activeTab === 'guide'
                ? 'text-slate-900 border-b-2 border-blue-600'
                : 'hover:text-slate-900'
            }`}
          >
            Build Guide
          </button>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={handleDownloadZip}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Download GitHub ZIP
          </button>
        </div>
      </header>

      {/* Mobile Tab Bar */}
      <div className="md:hidden flex items-center gap-2 px-4 py-2 bg-white border-b border-slate-200 overflow-x-auto">
        {(['live', 'overview', 'source', 'wallpapers', 'guide'] as NavTab[]).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
              activeTab === tab
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {tab === 'live'
              ? 'Live OS'
              : tab === 'overview'
              ? 'Overview'
              : tab === 'source'
              ? 'Source Tree'
              : tab === 'wallpapers'
              ? 'Wallpapers'
              : 'Build Guide'}
          </button>
        ))}
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-[1360px] w-full mx-auto px-6 py-8">
        {activeTab === 'live' && (
          <div className={previewFullscreen ? 'fixed inset-0 z-50 bg-slate-950 flex flex-col p-4' : 'space-y-4'}>
            <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold text-slate-900 font-display">
                  ArtDroid Launcher — Interactive OS Preview
                </span>
                <span className="text-xs text-slate-500 hidden sm:inline">
                  Original Android App Icons · Floating Windows · Start Menu · Control Center · SAF File Manager
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setPreviewViewport('phone-portrait')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                      previewViewport === 'phone-portrait'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    Phone
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewViewport('phone-landscape')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                      previewViewport === 'phone-landscape'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5 rotate-90" />
                    Landscape
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewViewport('tablet')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                      previewViewport === 'tablet'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Tablet className="w-3.5 h-3.5" />
                    Tablet
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewViewport('full')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                      previewViewport === 'full'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Monitor className="w-3.5 h-3.5" />
                    Full
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setPreviewKey((k) => k + 1)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reboot
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewFullscreen((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
                >
                  {previewFullscreen ? (
                    <>
                      <Minimize2 className="w-3.5 h-3.5" />
                      Exit Fullscreen
                    </>
                  ) : (
                    <>
                      <Maximize2 className="w-3.5 h-3.5" />
                      Fullscreen
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="flex-1 bg-slate-950 border border-slate-800 rounded-2xl p-4 sm:p-6 flex items-center justify-center overflow-auto min-h-[700px]">
              <div
                className="bg-black rounded-[24px] border border-slate-700 shadow-2xl overflow-hidden transition-all duration-300"
                style={{
                  width:
                    previewViewport === 'phone-portrait'
                      ? '390px'
                      : previewViewport === 'phone-landscape'
                      ? '844px'
                      : previewViewport === 'tablet'
                      ? '960px'
                      : '100%',
                  height:
                    previewViewport === 'phone-portrait'
                      ? '780px'
                      : previewViewport === 'phone-landscape'
                      ? '410px'
                      : previewViewport === 'tablet'
                      ? '660px'
                      : previewFullscreen
                      ? 'calc(100vh - 120px)'
                      : '720px',
                  maxWidth: '100%',
                }}
              >
                <iframe
                  key={previewKey}
                  src="/artdroid-os/index.html"
                  title="ArtDroid Launcher OS Interactive Preview"
                  className="w-full h-full border-0"
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'overview' && (
          <div className="space-y-8">
            <section className="bg-white border border-slate-200 rounded-xl p-8">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                <div className="max-w-2xl space-y-3">
                  <div className="text-xs font-medium text-slate-500">
                    com.artdroid.launcher · Version 1.0.0 · API 21–35 · Kotlin + Native Views
                  </div>
                  <h1 className="text-3xl font-bold tracking-tight text-slate-900 font-display text-balance">
                    ArtDroid Launcher Windows Edition — Android Native Repository
                  </h1>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Complete native Android Home Launcher project written in Kotlin with Room persistence,
                    PackageManager integration, Storage Access Framework File Explorer, Windows 11-inspired
                    taskbar and Start Menu, plus a GitHub Actions APK build workflow.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveTab('source')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    <FileCode2 className="w-4 h-4" />
                    Inspect Source Code
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadZip}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    <Download className="w-4 h-4" />
                    Export ArtDroid-Launcher.zip
                  </button>
                </div>
              </div>

              {/* Metrics Strip */}
              <div className="mt-8 pt-6 border-t border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-6">
                <div>
                  <div className="text-xs text-slate-500">Project Files</div>
                  <div className="mt-1 text-2xl font-bold text-slate-900 font-mono tabular-nums">
                    {loadingTree ? '...' : summary?.totalFiles ?? 0}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Kotlin Source Files</div>
                  <div className="mt-1 text-2xl font-bold text-slate-900 font-mono tabular-nums">
                    {loadingTree ? '...' : summary?.kotlinFiles ?? 0}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">XML Layouts &amp; Resources</div>
                  <div className="mt-1 text-2xl font-bold text-slate-900 font-mono tabular-nums">
                    {loadingTree ? '...' : summary?.xmlFiles ?? 0}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Total Source Lines</div>
                  <div className="mt-1 text-2xl font-bold text-slate-900 font-mono tabular-nums">
                    {loadingTree ? '...' : (summary?.totalLines ?? 0).toLocaleString()}
                  </div>
                </div>
              </div>
            </section>

            {/* Environment Notice */}
            <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-sm font-semibold text-slate-900">
                  APK Compilation via GitHub Actions or Android Studio
                </h2>
                <p className="text-sm text-slate-600">
                  This web container does not include a Java JDK or Android SDK. Export the repository ZIP
                  and push to GitHub to run <span className="font-mono text-xs">.github/workflows/android-build.yml</span>{' '}
                  for automated <span className="font-mono text-xs">app-debug.apk</span> and{' '}
                  <span className="font-mono text-xs">app-release.apk</span> builds.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('guide')}
                className="px-4 py-2 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                View Build Steps
              </button>
            </section>

            {/* Core Modules Grid */}
            <section className="space-y-4">
              <h2 className="text-lg font-semibold text-slate-900 font-display">
                Core Android Modules
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {KEY_MODULES.map((mod) => (
                  <button
                    key={mod.path}
                    type="button"
                    onClick={() => openFileInExplorer(mod.path)}
                    className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-blue-400 transition-colors flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <h3 className="text-sm font-semibold text-slate-900">{mod.title}</h3>
                      <p className="text-xs text-slate-600 leading-relaxed">{mod.summary}</p>
                    </div>
                    <div className="text-xs font-mono text-blue-600 truncate w-full">
                      {mod.path}
                    </div>
                  </button>
                ))}
              </div>
            </section>
          </div>
        )}

        {activeTab === 'source' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Sidebar File Tree */}
            <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col max-h-[76vh]">
              <div className="p-4 border-b border-slate-200 space-y-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter repository files..."
                    className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
                  {(['all', 'kotlin', 'xml', 'asset', 'gradle', 'docs'] as CategoryFilter[]).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                        categoryFilter === cat
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {cat === 'all'
                        ? 'All'
                        : cat === 'kotlin'
                        ? 'Kotlin'
                        : cat === 'xml'
                        ? 'XML'
                        : cat === 'asset'
                        ? 'OS UI'
                        : cat === 'gradle'
                        ? 'Gradle/CI'
                        : 'Docs'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-y-auto divide-y divide-slate-100">
                {loadingTree && (
                  <div className="p-4 text-xs text-slate-500">Scanning ArtDroid-Launcher...</div>
                )}
                {treeError && (
                  <div className="p-4 text-xs text-red-600">{treeError}</div>
                )}
                {!loadingTree && !treeError && filteredFiles.length === 0 && (
                  <div className="p-4 text-xs text-slate-500">No files match the current filter.</div>
                )}
                {filteredFiles.map((file) => {
                  const isActive = file.path === selectedPath;
                  return (
                    <button
                      key={file.path}
                      type="button"
                      onClick={() => setSelectedPath(file.path)}
                      className={`w-full text-left px-4 py-2.5 transition-colors flex items-center justify-between gap-2 ${
                        isActive ? 'bg-blue-50 text-blue-900' : 'hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <span className="text-xs font-mono truncate">{file.path}</span>
                      <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                        {file.isBinary ? formatBytes(file.sizeBytes) : `${file.lineCount}L`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* Right Source Code Viewer */}
            <section className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col max-h-[76vh]">
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-xs font-mono font-medium text-slate-900 truncate">
                    ArtDroid-Launcher/{selectedPath}
                  </div>
                  <div className="text-xs text-slate-500 tabular-nums mt-0.5">
                    {selectedFileMeta
                      ? `${selectedFileMeta.category.toUpperCase()} · ${
                          selectedFileMeta.isBinary
                            ? formatBytes(selectedFileMeta.sizeBytes)
                            : `${selectedFileMeta.lineCount} lines · ${formatBytes(selectedFileMeta.sizeBytes)}`
                        }`
                      : 'Select a file'}
                  </div>
                </div>
                {!fileIsBinary && fileContent && (
                  <button
                    type="button"
                    onClick={handleCopySource}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                )}
              </div>

              <div className="flex-1 overflow-auto bg-slate-950 text-slate-100 p-5">
                {loadingFile ? (
                  <div className="text-xs font-mono text-slate-400">Loading source...</div>
                ) : fileIsBinary ? (
                  <div className="text-xs font-mono text-slate-400">
                    Binary asset ({selectedPath}). Included in ArtDroid-Launcher.zip export.
                  </div>
                ) : (
                  <pre className="text-xs font-mono leading-relaxed whitespace-pre overflow-x-auto">
                    {fileContent}
                  </pre>
                )}
              </div>
            </section>
          </div>
        )}

        {activeTab === 'wallpapers' && (
          <div className="space-y-6">
            <div className="space-y-1">
              <h2 className="text-xl font-bold text-slate-900 font-display">
                Bundled Original Fluent Wallpapers
              </h2>
              <p className="text-sm text-slate-600">
                Original artwork bundled inside{' '}
                <span className="font-mono text-xs">app/src/main/res/drawable-nodpi/</span> without
                proprietary logos or external network dependencies.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {BUNDLED_WALLPAPERS.map((wp) => (
                <div
                  key={wp.key}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
                >
                  <div className="aspect-video w-full bg-slate-900 relative overflow-hidden">
                    {failedImages[wp.key] ? (
                      <div className={`w-full h-full bg-gradient-to-br ${wp.fallbackClass} flex items-center justify-center p-4`}>
                        <span className="text-xs font-medium text-white">{wp.title}</span>
                      </div>
                    ) : (
                      <img
                        src={wp.src}
                        alt={wp.title}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [wp.key]: true }))
                        }
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                  <div className="p-4 space-y-1">
                    <h3 className="text-sm font-semibold text-slate-900">{wp.title}</h3>
                    <p className="text-xs text-slate-500">{wp.subtitle}</p>
                    <p className="text-[11px] font-mono text-slate-400 pt-1">
                      res/drawable-nodpi/{wp.key}.jpg
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'guide' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-2.5 text-slate-900">
                <FolderGit2 className="w-5 h-5 text-blue-600" />
                <h2 className="text-base font-semibold font-display">
                  01. Upload to GitHub &amp; Build APK Automatically
                </h2>
              </div>
              <ol className="space-y-3 text-sm text-slate-600 list-decimal list-inside">
                <li>
                  Click <strong>Download GitHub ZIP</strong> in the top bar and extract{' '}
                  <span className="font-mono text-xs">ArtDroid-Launcher</span>.
                </li>
                <li>
                  Initialize a GitHub repository named <span className="font-mono text-xs">ArtDroid-Launcher</span>{' '}
                  on branch <span className="font-mono text-xs">main</span> and push all files.
                </li>
                <li>
                  GitHub Actions runs <span className="font-mono text-xs">.github/workflows/android-build.yml</span>{' '}
                  automatically to execute unit tests and build <span className="font-mono text-xs">app-debug.apk</span>.
                </li>
                <li>
                  Download the compiled APK from the GitHub Actions run <strong>Artifacts</strong> section.
                </li>
              </ol>
              <pre className="bg-slate-950 text-slate-100 rounded-lg p-4 text-xs font-mono overflow-x-auto">
{`cd ArtDroid-Launcher
git init -b main
git add .
git commit -m "Initial ArtDroid Launcher Windows Edition"
git remote add origin https://github.com/<your-username>/ArtDroid-Launcher.git
git push -u origin main`}
              </pre>
            </section>

            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-2.5 text-slate-900">
                <Terminal className="w-5 h-5 text-blue-600" />
                <h2 className="text-base font-semibold font-display">
                  02. Release APK Signing via GitHub Secrets
                </h2>
              </div>
              <p className="text-sm text-slate-600">
                Never commit <span className="font-mono text-xs">.jks</span> keystores or passwords. Add these
                four secrets in GitHub under <strong>Settings &gt; Secrets and variables &gt; Actions</strong> to
                produce a signed <span className="font-mono text-xs">app-release.apk</span>:
              </p>
              <div className="border border-slate-200 rounded-lg divide-y divide-slate-200 text-xs font-mono">
                <div className="px-3.5 py-2.5 flex justify-between gap-4">
                  <span className="text-slate-900 font-medium">KEYSTORE_BASE64</span>
                  <span className="text-slate-500">base64 -w 0 release.jks</span>
                </div>
                <div className="px-3.5 py-2.5 flex justify-between gap-4">
                  <span className="text-slate-900 font-medium">KEYSTORE_PASSWORD</span>
                  <span className="text-slate-500">Keystore store password</span>
                </div>
                <div className="px-3.5 py-2.5 flex justify-between gap-4">
                  <span className="text-slate-900 font-medium">KEY_ALIAS</span>
                  <span className="text-slate-500">Signing key alias</span>
                </div>
                <div className="px-3.5 py-2.5 flex justify-between gap-4">
                  <span className="text-slate-900 font-medium">KEY_PASSWORD</span>
                  <span className="text-slate-500">Signing key password</span>
                </div>
              </div>
            </section>

            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 lg:col-span-2">
              <div className="flex items-center gap-2.5 text-slate-900">
                <Smartphone className="w-5 h-5 text-blue-600" />
                <h2 className="text-base font-semibold font-display">
                  03. Set ArtDroid Launcher as Default Android Home App
                </h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-slate-600">
                <div className="border border-slate-200 rounded-lg p-4 space-y-1">
                  <div className="font-semibold text-slate-900">Step 1 · Install APK</div>
                  <p className="text-xs leading-relaxed">
                    Install <span className="font-mono">app-debug.apk</span> or{' '}
                    <span className="font-mono">app-release.apk</span> on Android 5.0 (API 21) or newer.
                  </p>
                </div>
                <div className="border border-slate-200 rounded-lg p-4 space-y-1">
                  <div className="font-semibold text-slate-900">Step 2 · Assign Home Role</div>
                  <p className="text-xs leading-relaxed">
                    Open ArtDroid Launcher and tap <strong>Set as Default Home Launcher</strong>, which invokes{' '}
                    <span className="font-mono">RoleManager.ROLE_HOME</span> (Android 10+) or Home Settings.
                  </p>
                </div>
                <div className="border border-slate-200 rounded-lg p-4 space-y-1">
                  <div className="font-semibold text-slate-900">Step 3 · Optional Permissions</div>
                  <p className="text-xs leading-relaxed">
                    Enable Notification Access for the Notification Center and authorize a SAF folder inside File Explorer.
                  </p>
                </div>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
