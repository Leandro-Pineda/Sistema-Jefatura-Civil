import type { IBienBaseController, IBienBaseView } from "../interfaces/iBienBase.js";
import type { IReporteBienesController } from "../interfaces/iReporteBienes.js";
import { EquipoTecnologico } from "../models/control-bienes/mEquipoTecnologico.js";
import { Mobiliario } from "../models/control-bienes/mMobiliario.js";

export class CBienBase implements IBienBaseController {
  constructor(
    private readonly vista: IBienBaseView,
    private readonly controladorReporte: IReporteBienesController,
  ) {}

  public iniciarControlador(): void {
    this.vista.alternarCamposVisibles(this.vista.obtenerTipoSeleccionado());
    this.vista.enlazarCambioTipo((tipo) => {
      this.vista.alternarCamposVisibles(tipo);
    });
    this.vista.enlazarEventoAgregar(() => this.vista.mostrarFormulario());
    this.vista.enlazarEventoCancelar(() => {
      this.vista.limpiarFormulario();
      this.vista.ocultarFormulario();
    });
    this.vista.enlazarEventoGuardar((event) => {
      event.preventDefault();
      void this.procesarGuardado().catch((error: unknown) => {
        this.mostrarError(error);
      });
    });
  }

  public guardarMobiliario(bien: Mobiliario): Promise<void> {
    return this.controladorReporte.agregarBien(bien);
  }

  public guardarEquipoTecnologico(bien: EquipoTecnologico): Promise<void> {
    return this.controladorReporte.agregarBien(bien);
  }

  private async procesarGuardado(): Promise<void> {
    const tipo = this.vista.obtenerTipoSeleccionado();
    if (tipo === "mobiliario") {
      await this.guardarMobiliario(
        new Mobiliario(this.vista.obtenerDatosMobiliario()),
      );
    } else if (tipo === "tecnologico") {
      await this.guardarEquipoTecnologico(
        new EquipoTecnologico(this.vista.obtenerDatosEquipoTecnologico()),
      );
    } else {
      throw new Error("Seleccione el tipo de bien antes de guardar.");
    }

    this.vista.limpiarFormulario();
    this.vista.ocultarFormulario();
  }

  private mostrarError(error: unknown): void {
    const mensaje = error instanceof Error ? error.message : String(error);
    console.error(`No se pudo guardar el bien: ${mensaje}`);
    window.alert(`No se pudo guardar el bien: ${mensaje}`);
  }
}
