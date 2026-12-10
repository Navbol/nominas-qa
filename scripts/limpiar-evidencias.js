const fs = require('node:fs');
const path = require('node:path');

const raiz = path.resolve(__dirname, '..');
const carpetas = [
  path.join(raiz, 'test-results'),
  path.join(raiz, 'playwright-report'),
  path.join(raiz, 'blob-report'),
  path.join(raiz, '.test-data')
];
const archivos = [
  path.join(raiz, 'reports', 'playwright-resultados.json'),
  path.join(raiz, 'reports', 'playwright-resumen.md'),
  path.join(raiz, 'reports', 'playwright-fallos.log'),
  path.join(raiz, 'reports', 'playwright-board.html'),
  path.join(raiz, 'reports', 'logs', 'playwright.log')
];

for (const carpeta of carpetas) {
  fs.rmSync(carpeta, { recursive: true, force: true });
}
for (const archivo of archivos) {
  fs.rmSync(archivo, { force: true });
}

const rutaLogs = path.join(raiz, 'reports', 'logs');
if (fs.existsSync(rutaLogs) && fs.readdirSync(rutaLogs).length === 0) {
  fs.rmdirSync(rutaLogs);
}

console.log('Evidencias temporales de Playwright eliminadas.');
