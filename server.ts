import express from 'express';
import fs from 'fs';
import path from 'path';
import { ZipArchive, type ArchiverError } from 'archiver';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ANDROID_PROJECT_DIR = path.resolve(__dirname, 'ArtDroid-Launcher');
const PORT = 3000;

interface ProjectFileNode {
  path: string;
  name: string;
  sizeBytes: number;
  lineCount: number;
  category: 'kotlin' | 'xml' | 'gradle' | 'docs' | 'asset';
  isBinary: boolean;
}

const BINARY_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.jar']);

function categorizeFile(relPath: string): ProjectFileNode['category'] {
  if (relPath.endsWith('.kt') || relPath.endsWith('.java')) return 'kotlin';
  if (relPath.endsWith('.xml')) return 'xml';
  if (
    relPath.endsWith('.kts') ||
    relPath.endsWith('.properties') ||
    relPath.endsWith('.yml') ||
    relPath.endsWith('.yaml') ||
    relPath.endsWith('gradlew') ||
    relPath.endsWith('gradlew.bat') ||
    relPath.endsWith('.pro')
  ) {
    return 'gradle';
  }
  const ext = path.extname(relPath).toLowerCase();
  if (
    BINARY_EXTENSIONS.has(ext) ||
    ext === '.html' ||
    ext === '.css' ||
    ext === '.js' ||
    ext === '.svg'
  ) {
    return 'asset';
  }
  return 'docs';
}

function walkProjectFiles(dir: string, rootDir: string, acc: ProjectFileNode[] = []): ProjectFileNode[] {
  if (!fs.existsSync(dir)) return acc;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === '.git' || entry.name === 'build' || entry.name === '.gradle') continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkProjectFiles(fullPath, rootDir, acc);
    } else if (entry.isFile()) {
      const relPath = path.relative(rootDir, fullPath).replace(/\\/g, '/');
      const stat = fs.statSync(fullPath);
      const ext = path.extname(entry.name).toLowerCase();
      const isBinary = BINARY_EXTENSIONS.has(ext);
      let lineCount = 0;
      if (!isBinary) {
        const content = fs.readFileSync(fullPath, 'utf-8');
        lineCount = content.split(/\r?\n/).length;
      }
      acc.push({
        path: relPath,
        name: entry.name,
        sizeBytes: stat.size,
        lineCount,
        category: categorizeFile(relPath),
        isBinary,
      });
    }
  }
  return acc;
}

async function startServer() {
  const app = express();
  const webOsAssetsDir = path.join(ANDROID_PROJECT_DIR, 'app/src/main/assets/artdroid_os');
  if (fs.existsSync(webOsAssetsDir)) {
    app.use('/artdroid-os', express.static(webOsAssetsDir));
  }

  app.get('/api/project/tree', (_req, res) => {
    try {
      const files = walkProjectFiles(ANDROID_PROJECT_DIR, ANDROID_PROJECT_DIR).sort((a, b) =>
        a.path.localeCompare(b.path)
      );
      const summary = {
        totalFiles: files.length,
        kotlinFiles: files.filter((f) => f.category === 'kotlin').length,
        xmlFiles: files.filter((f) => f.category === 'xml').length,
        gradleAndCiFiles: files.filter((f) => f.category === 'gradle').length,
        totalLines: files.reduce((sum, f) => sum + f.lineCount, 0),
        totalBytes: files.reduce((sum, f) => sum + f.sizeBytes, 0),
      };
      res.json({ summary, files });
    } catch (err) {
      res.status(500).json({ error: 'Failed to scan ArtDroid-Launcher directory' });
    }
  });

  app.get('/api/project/file', (req, res) => {
    const requestedPath = String(req.query.path || '');
    if (!requestedPath || requestedPath.includes('..')) {
      res.status(400).json({ error: 'Invalid file path' });
      return;
    }

    const resolved = path.resolve(ANDROID_PROJECT_DIR, requestedPath);
    if (!resolved.startsWith(ANDROID_PROJECT_DIR + path.sep)) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
      res.status(404).json({ error: 'File not found' });
      return;
    }

    const ext = path.extname(resolved).toLowerCase();
    if (BINARY_EXTENSIONS.has(ext)) {
      const stat = fs.statSync(resolved);
      res.json({
        path: requestedPath,
        isBinary: true,
        sizeBytes: stat.size,
        content: null,
      });
      return;
    }

    const content = fs.readFileSync(resolved, 'utf-8');
    res.json({
      path: requestedPath,
      isBinary: false,
      sizeBytes: Buffer.byteLength(content, 'utf-8'),
      content,
    });
  });

  app.get('/api/project/download-zip', (_req, res) => {
    if (!fs.existsSync(ANDROID_PROJECT_DIR)) {
      res.status(404).json({ error: 'Android project folder not found' });
      return;
    }

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="ArtDroid-Launcher.zip"');

    const archive = new ZipArchive({ zlib: { level: 9 } });
    archive.on('error', (err: ArchiverError) => {
      if (!res.headersSent) {
        res.status(500).json({ error: err.message });
      }
    });

    archive.pipe(res);
    archive.directory(ANDROID_PROJECT_DIR, 'ArtDroid-Launcher');
    archive.finalize();
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ArtDroid Repository Portal running at http://localhost:${PORT}`);
  });
}

startServer();
