import fs from 'node:fs';
import path from 'node:path';

const COPIES = [
  ['node_modules/chart.js/dist/chart.umd.min.js', 'vendor/chart.js/chart.umd.min.js'],
  ['node_modules/jszip/dist/jszip.min.js', 'vendor/jszip/jszip.min.js'],
  ['node_modules/pdfjs-dist/build/pdf.min.mjs', 'vendor/pdfjs/pdf.min.mjs'],
  ['node_modules/pdfjs-dist/build/pdf.worker.min.mjs', 'vendor/pdfjs/pdf.worker.min.mjs'],
  ['node_modules/@huggingface/transformers/dist/transformers.min.js', 'vendor/transformers/transformers.min.js']
];

for (const [src, dest] of COPIES) {
  if (!fs.existsSync(src)) {
    console.warn(`[vendor-fetch] missing ${src} (run npm install first)`);
    continue;
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
  console.log(`[vendor-fetch] copied -> ${dest}`);
}
