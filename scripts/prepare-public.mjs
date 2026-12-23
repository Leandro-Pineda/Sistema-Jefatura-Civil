import {
  copyFileSync,
  cpSync,
  mkdirSync,
  readdirSync,
} from "node:fs";
import path from "node:path";

const raiz = process.cwd();
const carpetaPublica = path.join(raiz, "public");

mkdirSync(carpetaPublica, { recursive: true });

for (const archivo of readdirSync(raiz, { withFileTypes: true })) {
  if (archivo.isFile() && archivo.name.endsWith(".html")) {
    copyFileSync(
      path.join(raiz, archivo.name),
      path.join(carpetaPublica, archivo.name),
    );
  }
}

for (const carpeta of ["assets", "dist"]) {
  cpSync(path.join(raiz, carpeta), path.join(carpetaPublica, carpeta), {
    recursive: true,
  });
}
