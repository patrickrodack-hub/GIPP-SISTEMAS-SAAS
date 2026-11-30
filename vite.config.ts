import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { visualizer } from 'rollup-plugin-visualizer';
import { fileURLToPath } from 'url';
import { defineConfig, type PluginOption } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default defineConfig(() => {
  const plugins: PluginOption[] = [
    react(),
    tailwindcss(),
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
    build: {
      outDir: 'dist',
      emptyOutDir: true,
      sourcemap: false,
      reportCompressedSize: false,
      minify: 'esbuild',
      chunkSizeWarningLimit: 2500,
      rollupOptions: {
        maxParallelFileOps: 4,
        output: {
          manualChunks(id) {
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
      },
      dedupe: ['react', 'react-dom'],
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
