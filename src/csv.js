function leerCsv(texto) {
  const filas = [];
  let fila = [];
  let valor = '';
  let entreComillas = false;

  for (let indice = 0; indice < texto.length; indice += 1) {
    const caracter = texto[indice];
    if (entreComillas) {
      if (caracter === '"' && texto[indice + 1] === '"') {
        valor += '"';
        indice += 1;
      } else if (caracter === '"') {
        entreComillas = false;
      } else {
        valor += caracter;
      }
    } else if (caracter === '"') {
      entreComillas = true;
    } else if (caracter === ',') {
      fila.push(valor);
      valor = '';
    } else if (caracter === '\n') {
      fila.push(valor.replace(/\r$/, ''));
      filas.push(fila);
      fila = [];
      valor = '';
    } else {
      valor += caracter;
    }
  }

  if (entreComillas) {
    throw new Error('El archivo CSV tiene comillas sin cerrar.');
  }
  if (valor || fila.length > 0) {
    fila.push(valor.replace(/\r$/, ''));
    filas.push(fila);
  }

  return filas;
}

module.exports = { leerCsv };
