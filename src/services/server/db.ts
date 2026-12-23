import dotenv from "dotenv";
import mongoose from "mongoose";

export async function conectarDB(): Promise<void> {
  dotenv.config({ path: [".env", "atlas-credentials.env"] });

  const mongoUri = process.env.MONGO_URI ?? process.env.MONGODB_URI;
  if (!mongoUri) {
    const error = new Error(
      "Define MONGO_URI o MONGODB_URI en el archivo de entorno.",
    );
    console.error(`Error al conectar con MongoDB: ${error.message}`);
    throw error;
  }

  try {
    await mongoose.connect(mongoUri);
    console.info("Conexión a MongoDB establecida correctamente.");
  } catch (error: unknown) {
    const mensaje = error instanceof Error ? error.message : String(error);
    console.error(`Error al conectar con MongoDB: ${mensaje}`);
    throw error;
  }
}
