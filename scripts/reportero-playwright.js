const fs = require('node:fs');
const path = require('node:path');

function escaparHtml(valor) {
  return String(valor ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function archivoSeguro(valor) {
  return String(valor)
    .replace(/[^a-z0-9.-]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

class ReporteroNóminasQA {
  constructor(opciones = {}) {
    this.raiz = path.resolve(__dirname, '..');
    this.directorioReportes = path.join(this.raiz, 'reports');
    this.directorioLogs = path.join(this.directorioReportes, 'logs');
    this.resultados = [];
    this.inicio = null;
  }

  onBegin(_config, suite) {
    this.inicio = new Date();
    fs.mkdirSync(this.directorioLogs, { recursive: true });
  }

  onTestEnd(test, resultado) {
    const ruta = test.location ? path.relative(this.raiz, test.location.file) : '';
    const linea = test.location ? test.location.line : null;
    const errores = resultado.errors.map((error) => error.message || String(error));
    const adjuntos = resultado.attachments.map((adjunto) => ({
      nombre: adjunto.name,
      ruta: adjunto.path ? path.relative(this.raiz, adjunto.path).replace(/\\/g, '/') : null,
      tipo: adjunto.contentType
    }));

    this.resultados.push({
      titulo: test.title,
      suite: test.parent.title || 'Sin suite',
      archivo: ruta.replace(/\\/g, '/'),
      linea,
      estado: resultado.status,
      duracion_ms: resultado.duration,
      errores,
      adjuntos
    });
  }

  onEnd(resultadosEjecucion) {
    const fin = new Date();
    const aprobados = this.resultados.filter((resultado) => resultado.estado === 'passed').length;
    const fallidos = this.resultados.filter((resultado) => resultado.estado === 'failed').length;
    const omitidos = this.resultados.filter((resultado) => resultado.estado === 'skipped').length;
    const estado = fallidos > 0 ? 'fallido' : 'aprobado';

    const reporte = {
      estado,
      inicio: this.inicio.toISOString(),
      fin: fin.toISOString(),
      duracion_ms: fin - this.inicio,
      resumen: {
        total: this.resultados.length,
        aprobados,
        fallidos,
        omitidos
      },
      codigo_salida: resultadosEjecucion.status === 'passed' ? 0 : 1,
      resultados: this.resultados
    };

    fs.mkdirSync(this.directorioReportes, { recursive: true });
    fs.mkdirSync(this.directorioLogs, { recursive: true });

    const rutaJson = path.join(this.directorioReportes, 'playwright-resultados.json');
    const rutaMarkdown = path.join(this.directorioReportes, 'playwright-resumen.md');
    const rutaLog = path.join(this.directorioLogs, 'playwright.log');
    const rutaFallos = path.join(this.directorioReportes, 'playwright-fallos.log');
    const rutaTablero = path.join(this.directorioReportes, 'playwright-board.html');

    fs.writeFileSync(rutaJson, `${JSON.stringify(reporte, null, 2)}\n`, 'utf8');

    const filas = this.resultados.map((resultado) => {
      const adjuntos = resultado.adjuntos
        .filter((adjunto) => adjunto.ruta)
        .map((adjunto) => `[${adjunto.nombre}](../${adjunto.ruta})`)
        .join(', ');
      return `| ${resultado.suite} | ${resultado.titulo} | ${resultado.estado} | ${resultado.duracion_ms} ms | ${adjuntos || '-'} |`;
    }).join('\n');

    const resumenMarkdown = [
      '# Informe de ejecución Playwright',
      '',
      `- Estado: **${estado.toUpperCase()}**`,
      `- Inicio: ${reporte.inicio}`,
      `- Fin: ${reporte.fin}`,
      `- Duración: ${reporte.duracion_ms} ms`,
      `- Totales: ${reporte.resumen.total}; aprobados: ${aprobados}; fallidos: ${fallidos}; omitidos: ${omitidos}`,
      '',
      '| Suite | Prueba | Estado | Duración | Evidencia |',
      '|---|---|---|---:|---|',
      filas,
      ''
    ];

    const fallos = this.resultados.filter((resultado) => resultado.estado === 'failed');
    if (fallos.length > 0) {
      resumenMarkdown.push('## Fallos');
      fallos.forEach((resultado, indice) => {
        resumenMarkdown.push('', `### ${indice + 1}. ${resultado.titulo}`, '');
        resultado.errores.forEach((error) => resumenMarkdown.push('```text', error, '```', ''));
      });
    }

    fs.writeFileSync(rutaMarkdown, resumenMarkdown.join('\n'), 'utf8');

    const líneasLog = [
      `[${reporte.inicio}] Inicio de ejecución`,
      ...this.resultados.map((resultado) =>
        `[${resultado.estado.toUpperCase()}] ${resultado.suite} - ${resultado.titulo} (${resultado.duracion_ms} ms)`
      ),
      `[${reporte.fin}] Fin de ejecución: ${estado}; aprobados=${aprobados}; fallidos=${fallidos}; omitidos=${omitidos}`
    ];
    fs.writeFileSync(rutaLog, `${líneasLog.join('\n')}\n`, 'utf8');

    if (fallos.length > 0) {
      const líneasFallos = fallos.flatMap((resultado) => [
        `FALLO: ${resultado.suite} - ${resultado.titulo}`,
        `Archivo: ${resultado.archivo}${resultado.linea ? `:${resultado.linea}` : ''}`,
        ...resultado.errores,
        ''
      ]);
      fs.writeFileSync(rutaFallos, `${líneasFallos.join('\n')}\n`, 'utf8');
    } else if (fs.existsSync(rutaFallos)) {
      fs.unlinkSync(rutaFallos);
    }

    fs.writeFileSync(rutaTablero, this.crearTablero(reporte), 'utf8');
  }

  crearTablero(reporte) {
    const estadoClase = reporte.estado === 'aprobado' ? 'ok' : 'fail';
    const filas = reporte.resultados.map((resultado) => {
      const claseEstado = resultado.estado === 'passed'
        ? 'ok'
        : resultado.estado === 'failed' ? 'fail' : 'skip';
      const evidencia = resultado.adjuntos
        .filter((adjunto) => adjunto.ruta)
        .map((adjunto) => {
          const ruta = `../${adjunto.ruta}`;
          return `<a href="${escaparHtml(ruta)}" target="_blank">${escaparHtml(adjunto.nombre)}</a>`;
        })
        .join('<br>');
      const error = resultado.errores.map((mensaje) => escaparHtml(mensaje)).join('<br>');
      return `
        <tr>
          <td>${escaparHtml(resultado.suite)}</td>
          <td><strong>${escaparHtml(resultado.titulo)}</strong>${resultado.archivo ? `<br><code>${escaparHtml(resultado.archivo)}${resultado.linea ? `:${resultado.linea}` : ''}</code>` : ''}</td>
          <td><span class="estado ${claseEstado}">${escaparHtml(resultado.estado)}</span></td>
          <td>${resultado.duracion_ms} ms</td>
          <td>${error || '-'}${evidencia ? `<div class="evidencia">${evidencia}</div>` : ''}</td>
        </tr>`;
    }).join('');

    return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Tablero Playwright - Nóminas QA</title>
  <style>
    :root { color-scheme: light; font-family: system-ui, sans-serif; }
    body { margin: 0; background: #f4f6f8; color: #17212b; }
    header { background: #17324d; color: white; padding: 24px 32px; }
    main { max-width: 1200px; margin: 24px auto; padding: 0 16px 32px; }
    .resumen { display: grid; grid-template-columns: repeat(5, minmax(120px, 1fr)); gap: 12px; }
    .tarjeta { background: white; border-radius: 10px; padding: 16px; box-shadow: 0 2px 10px #0001; }
    .tarjeta strong { display: block; font-size: 28px; margin-top: 6px; }
    .estado { display: inline-block; border-radius: 999px; padding: 4px 10px; font-weight: 700; text-transform: uppercase; }
    .estado.ok { background: #dff4e5; color: #176b34; }
    .estado.fail { background: #fde0e0; color: #9c2020; }
    .estado.skip { background: #e7e9ec; color: #505b66; }
    table { width: 100%; border-collapse: collapse; background: white; margin-top: 20px; box-shadow: 0 2px 10px #0001; }
    th, td { border-bottom: 1px solid #dde3e8; padding: 12px; text-align: left; vertical-align: top; }
    th { background: #eaf0f5; }
    code { color: #6b2d5c; }
    .evidencia { margin-top: 8px; }
    .evidencia a { color: #155a8a; }
    .meta { margin-top: 8px; opacity: .9; }
  </style>
</head>
<body>
  <header>
    <h1>Tablero Playwright - Nóminas QA</h1>
    <div class="meta">Estado: <strong>${escaparHtml(reporte.estado)}</strong> · Inicio: ${escaparHtml(reporte.inicio)} · Fin: ${escaparHtml(reporte.fin)}</div>
  </header>
  <main>
    <section class="resumen">
      <article class="tarjeta"><span>Total</span><strong>${reporte.resumen.total}</strong></article>
      <article class="tarjeta"><span>Aprobadas</span><strong>${reporte.resumen.aprobados}</strong></article>
      <article class="tarjeta"><span>Fallidas</span><strong>${reporte.resumen.fallidos}</strong></article>
      <article class="tarjeta"><span>Omitidas</span><strong>${reporte.resumen.omitidos}</strong></article>
      <article class="tarjeta"><span>Duración</span><strong>${reporte.duracion_ms} ms</strong></article>
    </section>
    <table>
      <thead><tr><th>Suite</th><th>Prueba</th><th>Estado</th><th>Duración</th><th>Detalle y evidencia</th></tr></thead>
      <tbody>${filas}</tbody>
    </table>
  </main>
</body>
</html>`;
  }
}

module.exports = ReporteroNóminasQA;
