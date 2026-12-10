import fs from 'node:fs';
import path from 'node:path';

export default function limpiarDatosTemporales() {
  fs.rmSync(path.resolve(__dirname, '..', '.test-data'), { recursive: true, force: true });
}
