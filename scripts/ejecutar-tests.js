const path = require('node:path');
const { spawn } = require('node:child_process');

const argumentos = process.argv.slice(2);
const cliPlaywright = path.resolve(__dirname, '..', 'node_modules', 'playwright', 'cli.js');
const hijo = spawn(process.execPath, [cliPlaywright, 'test', ...argumentos], {
  cwd: path.resolve(__dirname, '..'),
  stdio: 'inherit',
  shell: false
});

hijo.on('exit', (codigo) => {
  const tablero = path.resolve(__dirname, '..', 'reports', 'playwright-board.html');
  const abrir = process.platform === 'win32'
    ? spawn('explorer.exe', [tablero], { detached: true, stdio: 'ignore' })
    : process.platform === 'darwin'
      ? spawn('open', [tablero], { detached: true, stdio: 'ignore' })
      : spawn('xdg-open', [tablero], { detached: true, stdio: 'ignore' });

  abrir.on('error', () => {});
  abrir.unref();
  process.exitCode = codigo === null ? 1 : codigo;
});
