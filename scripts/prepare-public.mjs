import {
  copyFileSync,
  cpSync,
  mkdirSync,
  rmSync,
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

for (const carpeta of ["assets"]) {
  cpSync(path.join(raiz, carpeta), path.join(carpetaPublica, carpeta), {
    recursive: true,
  });
}

const distServidor = path.join(carpetaPublica, "dist", "services", "server");
rmSync(distServidor, { recursive: true, force: true });
rmSync(path.join(carpetaPublica, "dist", "index.js"), { force: true });
rmSync(path.join(carpetaPublica, "dist", "index.js.map"), { force: true });
const distServidorFuente = path.join(raiz, "dist", "services", "server");
const entradaServidor = path.join(raiz, "dist", "index.js");
cpSync(path.join(raiz, "dist"), path.join(carpetaPublica, "dist"), {
  recursive: true,
  filter: (origen) =>
    origen !== distServidorFuente &&
    !origen.startsWith(`${distServidorFuente}${path.sep}`) &&
    origen !== entradaServidor &&
    origen !== `${entradaServidor}.map`,
});
