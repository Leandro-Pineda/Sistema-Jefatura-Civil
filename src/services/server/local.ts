import { iniciarServidor } from "./index.js";

void iniciarServidor().catch((error: unknown) => {
  const mensaje = error instanceof Error ? error.message : String(error);
  console.error(`No se pudo iniciar el servidor: ${mensaje}`);
  process.exitCode = 1;
});
