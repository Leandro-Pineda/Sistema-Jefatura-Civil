import type {
  DatosEquipoTecnologico,
  DatosMobiliario,
  TipoBien,
} from "../models/control-bienes/tiposBienes.js";
import type { EquipoTecnologico } from "../models/control-bienes/mEquipoTecnologico.js";
import type { Mobiliario } from "../models/control-bienes/mMobiliario.js";

export interface IBienBaseView {
  obtenerTipoSeleccionado(): TipoBien | "";
  obtenerDatosMobiliario(): DatosMobiliario;
  obtenerDatosEquipoTecnologico(): DatosEquipoTecnologico;
  alternarCamposVisibles(tipo: TipoBien | ""): void;
  limpiarFormulario(): void;
  mostrarFormulario(): void;
  ocultarFormulario(): void;
  enlazarEventoGuardar(handler: (event: SubmitEvent) => void): void;
  enlazarEventoCancelar(handler: () => void): void;
  enlazarEventoAgregar(handler: () => void): void;
  enlazarCambioTipo(handler: (tipo: TipoBien | "") => void): void;
}

export interface IBienBaseController {
  iniciarControlador(): void;
  guardarMobiliario(bien: Mobiliario): Promise<void>;
  guardarEquipoTecnologico(bien: EquipoTecnologico): Promise<void>;
}
