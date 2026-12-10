const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

const tablero = path.resolve(__dirname, '..', 'reports', 'playwright-board.html');
if (!fs.existsSync(tablero)) {
  console.error('No existe el tablero. Ejecuta primero npm run test:e2e.');
  process.exitCode = 1;
} else {
  const abrir = process.platform === 'win32'
    ? spawn('explorer.exe', [tablero], { detached: true, stdio: 'ignore' })
    : process.platform === 'darwin'
      ? spawn('open', [tablero], { detached: true, stdio: 'ignore' })
      : spawn('xdg-open', [tablero], { detached: true, stdio: 'ignore' });
  abrir.on('error', (error) => console.error(error.message));
  abrir.unref();
}
