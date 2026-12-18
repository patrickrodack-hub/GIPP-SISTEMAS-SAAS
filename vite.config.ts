import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { visualizer } from 'rollup-plugin-visualizer';
import { fileURLToPath } from 'url';
import { defineConfig, type PluginOption } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Rewrites `import { A, B as C } from "lucide-react"` to direct icon file imports
 * during production builds. Avoids loading the lucide-react barrel (`icons/index.js`)
 * which otherwise forces Rollup to parse all 1,644 icon modules (~45s & ~600MB RAM).
 */
function lucideDirectImportsPlugin(): PluginOption {
  let exportMap: Map<string, string> | null = null;

  const loadExportMap = () => {
    if (exportMap) return exportMap;
    exportMap = new Map<string, string>();
    try {
      const entryPath = path.resolve(__dirname, 'node_modules/lucide-react/dist/esm/lucide-react.js');
      const content = fs.readFileSync(entryPath, 'utf8');
      const exportRe = /export\s*\{([^}]+)\}\s*from\s*['"](\.\/[^'"]+)['"]\s*;/g;
      let match: RegExpExecArray | null;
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
    apply: 'build',
    enforce: 'pre',
    buildStart() {
      loadExportMap();
    },
    transform(code, id) {
      if (id.includes('node_modules') || !/\.[jt]sx?(?:\?|$)/.test(id) || !code.includes('lucide-react')) {
        return null;
      }
      const map = loadExportMap();
      if (map.size === 0) return null;

      let changed = false;
      const nextCode = code.replace(importRe, (fullMatch, inner: string) => {
        const directLines: string[] = [];
        const fallbackSpecs: string[] = [];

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

      return changed ? { code: nextCode, map: null } : null;
    },
  };
}

export default defineConfig(({ command }) => {
  const isBuild = command === 'build';
  if (isBuild) {
    process.env.NODE_ENV = 'production';
  }
  const plugins: PluginOption[] = [
    react(),
    tailwindcss(),
    lucideDirectImportsPlugin(),
  ];

  if (process.env.ANALYZE_BUNDLE === 'true') {
    plugins.push(
      visualizer({
        filename: 'dist/stats.html',
        open: false,
        gzipSize: process.env.ANALYZE_COMPRESSION === 'true',
        brotliSize: process.env.ANALYZE_COMPRESSION === 'true',
        template: 'treemap',
      })
    );
  }

  return {
    plugins,
    define: isBuild
      ? {
          'process.env.NODE_ENV': JSON.stringify('production'),
        }
      : undefined,
    esbuild: isBuild
      ? {
          jsx: 'automatic',
          jsxDev: false,
          sourcemap: false,
          legalComments: 'none',
        }
      : undefined,
    build: {
      outDir: 'dist',
      emptyOutDir: true,
      target: 'es2020',
      sourcemap: false,
      reportCompressedSize: false,
      minify: 'esbuild',
      cssMinify: 'esbuild',
      modulePreload: { polyfill: false },
      chunkSizeWarningLimit: 2500,
      commonjsOptions: {
        ignoreDynamicRequires: true,
      },
      rollupOptions: {
        cache: false,
        maxParallelFileOps: 16,
        treeshake: {
          preset: 'recommended',
          propertyReadSideEffects: false,
          tryCatchDeoptimization: false,
        },
        output: {
          manualChunks(id) {
            if (id.includes('bibliaArcCompressed')) return 'data-bible-arc';
            if (id.includes('node_modules')) {
              if (id.includes('@fortune-sheet')) return 'vendor-sheets';
              if (id.includes('xlsx') || id.includes('docx') || id.includes('mammoth')) return 'vendor-docs';
              if (id.includes('jspdf') || id.includes('pdf-lib') || id.includes('html2canvas') || id.includes('html-to-image') || id.includes('html2pdf')) return 'vendor-pdf';
              if (id.includes('@google/genai')) return 'vendor-genai';
              if (id.includes('jszip') || id.includes('fflate')) return 'vendor-compression';
              if (id.includes('qrcode') || id.includes('jsqr')) return 'vendor-qr';
              if (id.includes('firebase')) return 'vendor-firebase';
              if (id.includes('recharts')) return 'vendor-recharts';
              if (id.includes('lucide-react') || id.includes('@phosphor-icons')) return 'vendor-icons';
              if (id.includes('motion')) return 'vendor-motion';
              if (id.includes('react') || id.includes('react-dom')) return 'vendor-react';
            }
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
        ...(isBuild
          ? {
              mammoth: path.resolve(__dirname, 'node_modules/mammoth/mammoth.browser.min.js'),
            }
          : {}),
      },
      dedupe: ['react', 'react-dom'],
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
