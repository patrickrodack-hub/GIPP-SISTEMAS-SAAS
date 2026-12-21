import { compile, optimize } from '@tailwindcss/node';
import { Scanner } from '@tailwindcss/oxide';
import crypto from 'crypto';
import esbuild from 'esbuild';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const assetsDir = path.join(distDir, 'assets');
const publicDir = path.join(rootDir, 'public');

const t0 = Date.now();

function hashContent(content) {
  return crypto.createHash('sha256').update(content).digest('hex').slice(0, 8);
}

/**
 * Rewrites `import { A, B as C } from "lucide-react"` to direct icon file imports
 * so esbuild never needs to parse the 1,644-module lucide-react barrel.
 */
function createLucideDirectImportsPlugin() {
  let exportMap = null;

  const loadExportMap = () => {
    if (exportMap) return exportMap;
    exportMap = new Map();
    try {
      const entryPath = path.join(rootDir, 'node_modules/lucide-react/dist/esm/lucide-react.js');
      const content = fs.readFileSync(entryPath, 'utf8');
      const exportRe = /export\s*\{([^}]+)\}\s*from\s*['"](\.\/[^'"]+)['"]\s*;/g;
      let match;
      while ((match = exportRe.exec(content)) !== null) {
        const specifiers = match[1].split(',');
        const relTarget = match[2].replace(/^\.\//, 'lucide-react/dist/esm/');
        for (const rawSpec of specifiers) {
          const spec = rawSpec.trim();
          const aliasMatch = /^default\s+as\s+([A-Za-z0-9_$]+)$/.exec(spec);
          if (aliasMatch) {
            exportMap.set(aliasMatch[1], relTarget);
          }
        }
      }
    } catch {
      exportMap = new Map();
    }
    return exportMap;
  };

  const importRe = /import\s*\{([^}]+)\}\s*from\s*['"]lucide-react['"]\s*;?/g;

  return {
    name: 'lucide-direct-imports',
    setup(build) {
      const map = loadExportMap();
      build.onLoad({ filter: /\.[jt]sx?$/ }, async (args) => {
        if (args.path.includes('node_modules') || map.size === 0) return null;
        const source = await fs.promises.readFile(args.path, 'utf8');
        if (!source.includes('lucide-react')) return null;

        let changed = false;
        const nextCode = source.replace(importRe, (fullMatch, inner) => {
          const directLines = [];
          const fallbackSpecs = [];

          for (const rawPart of inner.split(',')) {
            const part = rawPart.trim();
            if (!part) continue;
            if (/^type\s+/.test(part)) {
              fallbackSpecs.push(part);
              continue;
            }
            const asMatch = /^([A-Za-z0-9_$]+)(?:\s+as\s+([A-Za-z0-9_$]+))?$/.exec(part);
            if (!asMatch) {
              fallbackSpecs.push(part);
              continue;
            }
            const importedName = asMatch[1];
            const localName = asMatch[2] || importedName;
            const target = map.get(importedName);
            if (target) {
              directLines.push(`import ${localName} from '${target}';`);
            } else {
              fallbackSpecs.push(part);
            }
          }

          if (directLines.length === 0) return fullMatch;
          changed = true;
          if (fallbackSpecs.length > 0) {
            directLines.push(`import { ${fallbackSpecs.join(', ')} } from 'lucide-react';`);
          }
          return directLines.join('\n');
        });

        if (!changed) return null;
        const ext = path.extname(args.path).slice(1);
        const loader = ext === 'tsx' || ext === 'ts' || ext === 'jsx' ? ext : 'js';
        return { contents: nextCode, loader };
      });
    },
  };
}

/**
 * Compiles src/index.css with Tailwind CSS v4 (@tailwindcss/node + @tailwindcss/oxide)
 * and writes the hashed, minified CSS bundle into dist/assets/.
 */
async function buildTailwindCss() {
  const cssPath = path.join(rootDir, 'src', 'index.css');
  const rawCss = await fs.promises.readFile(cssPath, 'utf8');

  const compiler = await compile(rawCss, {
    base: path.dirname(cssPath),
    from: cssPath,
    onDependency() {},
  });

  const sources = [];
  if (compiler.root && compiler.root !== 'none') {
    sources.push({ ...compiler.root, negated: false });
  }
  for (const s of compiler.sources) {
    sources.push(s);
  }

  const scanner = new Scanner({ sources });
  const candidates = scanner.scan();
  const builtCss = compiler.build(candidates);
  const optimized = optimize(builtCss, { file: 'index.css', minify: true });

  const hash = hashContent(optimized.code);
  const fileName = `index-${hash}.css`;
  const relPath = `assets/${fileName}`;
  await fs.promises.writeFile(path.join(assetsDir, fileName), optimized.code, 'utf8');
  return relPath;
}

/**
 * Bundles @fortune-sheet/react/dist/index.css once into dist/assets/ (preserving its .gif assets).
 */
async function buildFortuneSheetCss() {
  const fortuneCssPath = path.join(rootDir, 'node_modules/@fortune-sheet/react/dist/index.css');
  if (!fs.existsSync(fortuneCssPath)) return null;

  const result = await esbuild.build({
    entryPoints: [fortuneCssPath],
    bundle: true,
    minify: true,
    metafile: true,
    outdir: distDir,
    publicPath: '/',
    entryNames: 'assets/fortune-sheet-[hash]',
    assetNames: 'assets/[name]-[hash]',
    loader: {
      '.gif': 'file',
      '.png': 'file',
      '.jpg': 'file',
      '.svg': 'file',
      '.woff': 'file',
      '.woff2': 'file',
      '.ttf': 'file',
      '.eot': 'file',
    },
    logLevel: 'warning',
  });

  for (const outFile of Object.keys(result.metafile?.outputs || {})) {
    const rel = path.relative(distDir, path.resolve(rootDir, outFile)).split(path.sep).join('/');
    if (rel.endsWith('.css')) return rel;
  }
  return null;
}

/**
 * Builds the frontend bundle with esbuild (native Go — fast & low RAM).
 */
async function buildClient() {
  const entrySrcPath = path.resolve(rootDir, 'src', 'main.tsx');
  const entryCssPath = path.resolve(rootDir, 'src', 'index.css');
  const fortuneCssPath = path.resolve(rootDir, 'node_modules/@fortune-sheet/react/dist/index.css');

  // Collect VITE_* public env vars for import.meta.env compatibility
  const clientEnv = {
    MODE: 'production',
    PROD: true,
    DEV: false,
    SSR: false,
    BASE_URL: '/',
  };
  for (const [key, value] of Object.entries(process.env)) {
    if (key.startsWith('VITE_') && typeof value === 'string') {
      clientEnv[key] = value;
    }
  }

  const skipPrebuiltCssPlugin = {
    name: 'skip-prebuilt-css',
    setup(build) {
      build.onResolve({ filter: /\.css$/ }, (args) => {
        if (args.path === '@fortune-sheet/react/dist/index.css') {
          return { path: fortuneCssPath, namespace: 'css-handled' };
        }
        if (args.path.startsWith('.')) {
          const resolved = path.resolve(args.resolveDir, args.path);
          if (resolved === entryCssPath || resolved === fortuneCssPath) {
            return { path: resolved, namespace: 'css-handled' };
          }
        }
        return null;
      });
      build.onLoad({ filter: /.*/, namespace: 'css-handled' }, () => ({
        contents: '',
        loader: 'js',
      }));
    },
  };

  const result = await esbuild.build({
    entryPoints: [entrySrcPath],
    bundle: true,
    splitting: true,
    format: 'esm',
    platform: 'browser',
    target: ['es2020', 'chrome90', 'safari14', 'firefox90'],
    jsx: 'automatic',
    minify: true,
    sourcemap: false,
    legalComments: 'none',
    treeShaking: true,
    metafile: true,
    outdir: distDir,
    publicPath: '/',
    entryNames: 'assets/index-[hash]',
    chunkNames: 'assets/[name]-[hash]',
    assetNames: 'assets/[name]-[hash]',
    mainFields: ['browser', 'module', 'main'],
    conditions: ['browser', 'import', 'module', 'default'],
    alias: {
      '@': rootDir,
      mammoth: path.join(rootDir, 'node_modules/mammoth/mammoth.browser.min.js'),
    },
    loader: {
      '.gif': 'file',
      '.png': 'file',
      '.jpg': 'file',
      '.jpeg': 'file',
      '.svg': 'file',
      '.webp': 'file',
      '.ico': 'file',
      '.woff': 'file',
      '.woff2': 'file',
      '.ttf': 'file',
      '.eot': 'file',
    },
    define: {
      'process.env.NODE_ENV': '"production"',
      'import.meta.env': JSON.stringify(clientEnv),
    },
    plugins: [skipPrebuiltCssPlugin, createLucideDirectImportsPlugin()],
    logLevel: 'warning',
  });

  const outputs = result.metafile?.outputs || {};
  let entryJs = null;
  const extraCssFiles = [];

  for (const [outFile, meta] of Object.entries(outputs)) {
    const rel = path.relative(distDir, path.resolve(rootDir, outFile)).split(path.sep).join('/');
    if (meta.entryPoint && rel.endsWith('.js')) {
      const resolvedEntry = path.resolve(rootDir, meta.entryPoint);
      if (resolvedEntry === entrySrcPath) {
        entryJs = rel;
      }
    } else if (rel.endsWith('.css')) {
      extraCssFiles.push(rel);
    }
  }

  if (!entryJs) {
    throw new Error('Could not locate compiled client entry JS (src/main.tsx) in esbuild metafile.');
  }

  return { entryJs, extraCssFiles, chunkCount: Object.keys(outputs).length };
}

/**
 * Generates dist/index.html referencing the hashed JS entry and CSS stylesheets.
 */
async function buildIndexHtml(entryJs, cssFiles) {
  const srcHtml = await fs.promises.readFile(path.join(rootDir, 'index.html'), 'utf8');
  const uniqueCss = [...new Set(cssFiles.filter(Boolean))];
  const cssLinks = uniqueCss
    .map((href) => `    <link rel="stylesheet" crossorigin href="/${href}" />`)
    .join('\n');
  const scriptTag = `<script type="module" crossorigin src="/${entryJs}"></script>`;

  let outHtml = srcHtml.replace(
    /<script\s+type="module"\s+src="\/src\/main\.tsx"\s*><\/script>/,
    scriptTag
  );

  if (outHtml === srcHtml) {
    throw new Error('Failed to inject entry module script into index.html');
  }

  if (cssLinks) {
    outHtml = outHtml.replace('</head>', `${cssLinks}\n  </head>`);
  }

  await fs.promises.writeFile(path.join(distDir, 'index.html'), outHtml, 'utf8');
}

/**
 * Bundles server.ts -> dist/server.cjs for production deployment.
 */
async function buildServer() {
  await esbuild.build({
    entryPoints: [path.join(rootDir, 'server.ts')],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    packages: 'external',
    outfile: path.join(distDir, 'server.cjs'),
    logLevel: 'warning',
  });
}

async function main() {
  await fs.promises.rm(distDir, { recursive: true, force: true });
  await fs.promises.mkdir(assetsDir, { recursive: true });

  if (fs.existsSync(publicDir)) {
    await fs.promises.cp(publicDir, distDir, { recursive: true });
  }

  const [tailwindCss, fortuneCss, clientResult] = await Promise.all([
    buildTailwindCss(),
    buildFortuneSheetCss(),
    buildClient(),
  ]);
  await buildIndexHtml(clientResult.entryJs, [tailwindCss, fortuneCss, ...clientResult.extraCssFiles]);
  await buildServer();

  const elapsedSec = ((Date.now() - t0) / 1000).toFixed(2);
  const rssMb = Math.round(process.memoryUsage().rss / (1024 * 1024));
  console.log(
    `[GIPP Build] Production build succeeded in ${elapsedSec}s (${clientResult.chunkCount} client artifacts + dist/server.cjs, peak Node RSS ~${rssMb} MB)`
  );
}

main().catch((err) => {
  console.error('[GIPP Build] Build failed:', err);
  process.exit(1);
});
