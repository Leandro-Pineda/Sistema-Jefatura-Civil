import type { IBienBaseView } from "../interfaces/iBienBase.js";
import type {
  DatosEquipoTecnologico,
  DatosBienBase,
  DatosMobiliario,
  TipoBien,
} from "../models/control-bienes/tiposBienes.js";
import {
  ESTADOS_FISICOS_BIENES,
  MATERIALES_MOBILIARIO,
  TIPOS_EQUIPO_TECNOLOGICO,
  TIPOS_MOBILIARIO,
} from "../models/control-bienes/tiposBienes.js";

export class VBienBase implements IBienBaseView {
  private readonly formulario = document.getElementById("form-bien");
  private readonly camposMobiliario = document.getElementById("campos-mobiliario");
  private readonly camposTecnologico = document.getElementById("campos-tecnologico");
  private readonly contenedorFormulario = document.getElementById(
    "contenedor-formulario-bien",
  );

  constructor() {
    this.cargarOpciones("estado-fisico-bien", ESTADOS_FISICOS_BIENES);
    this.cargarOpciones("tipo-mobiliario", TIPOS_MOBILIARIO);
    this.cargarOpciones("material-mobiliario", MATERIALES_MOBILIARIO);
    this.cargarOpciones(
      "tipo-equipo-tecnologico",
      TIPOS_EQUIPO_TECNOLOGICO,
    );
  }

  public obtenerTipoSeleccionado(): TipoBien | "" {
    const valor = this.obtenerSelect("select-tipo-bien").value;
    return valor === "mobiliario" || valor === "tecnologico" ? valor : "";
  }

  public obtenerDatosMobiliario(): DatosMobiliario {
    return {
      ...this.obtenerDatosComunes(),
      tipoMobiliario: this.obtenerTexto("tipo-mobiliario"),
      material: this.obtenerTexto("material-mobiliario"),
    };
  }

  public obtenerDatosEquipoTecnologico(): DatosEquipoTecnologico {
    return {
      ...this.obtenerDatosComunes(),
      tipoEquipo: this.obtenerTexto("tipo-equipo-tecnologico"),
      marca: this.obtenerTexto("marca-equipo-tecnologico"),
      modelo: this.obtenerTexto("modelo-equipo-tecnologico"),
      numeroSerie: this.obtenerTexto("serie-equipo-tecnologico"),
    };
  }

  public alternarCamposVisibles(tipo: TipoBien | ""): void {
    const mostrarMobiliario = tipo === "mobiliario";
    const mostrarTecnologico = tipo === "tecnologico";

    this.alternarGrupoCampos(
      this.exigirElemento(this.camposMobiliario, "campos-mobiliario"),
      mostrarMobiliario,
    );
    this.alternarGrupoCampos(
      this.exigirElemento(this.camposTecnologico, "campos-tecnologico"),
      mostrarTecnologico,
    );
  }

  public limpiarFormulario(): void {
    this.exigirFormulario().reset();
    this.alternarCamposVisibles("");
  }

  public mostrarFormulario(): void {
    const contenedor = this.exigirElemento(
      this.contenedorFormulario,
      "contenedor-formulario-bien",
    );
    contenedor.hidden = false;
    contenedor.classList.remove("hidden");
    this.obtenerBoton("btn-agregar-bien").setAttribute(
      "aria-expanded",
      "true",
    );
    this.obtenerSelect("select-tipo-bien").focus();
  }

  public ocultarFormulario(): void {
    const contenedor = this.exigirElemento(
      this.contenedorFormulario,
      "contenedor-formulario-bien",
    );
    contenedor.hidden = true;
    contenedor.classList.add("hidden");
    this.obtenerBoton("btn-agregar-bien").setAttribute(
      "aria-expanded",
      "false",
    );
  }

  public enlazarEventoGuardar(handler: (event: SubmitEvent) => void): void {
    this.exigirFormulario().addEventListener("submit", handler);
  }

  public enlazarEventoCancelar(handler: () => void): void {
    this.obtenerBoton("btn-cancelar-bien").addEventListener("click", handler);
  }

  public enlazarEventoAgregar(handler: () => void): void {
    this.obtenerBoton("btn-agregar-bien").addEventListener("click", handler);
  }

  public enlazarCambioTipo(
    handler: (tipo: TipoBien | "") => void,
  ): void {
    this.obtenerSelect("select-tipo-bien").addEventListener("change", () => {
      handler(this.obtenerTipoSeleccionado());
    });
  }

  private obtenerDatosComunes(): DatosBienBase {
    const estadoSeleccionado = this.obtenerSelect("estado-fisico-bien").value;
    const estadoFisico = ESTADOS_FISICOS_BIENES.find(
      (estado) => estado === estadoSeleccionado,
    );
    if (estadoFisico === undefined) {
      throw new Error("Seleccione un estado físico válido para el bien.");
    }

    return {
      codigo: this.obtenerTexto("codigo-bien"),
      descripcion: this.obtenerTexto("descripcion-bien"),
      ubicacion: this.obtenerTexto("ubicacion-bien"),
      estadoFisico,
      funcionarioAsignado: this.obtenerTexto("funcionario-asignado-bien"),
    };
  }

  private obtenerTexto(id: string): string {
    const elemento = document.getElementById(id);
    if (
      !(elemento instanceof HTMLInputElement) &&
      !(elemento instanceof HTMLSelectElement) &&
      !(elemento instanceof HTMLTextAreaElement)
    ) {
      throw new Error(`No se encontró el campo "${id}".`);
    }

    const valor = elemento.value.trim();
    if (valor.length === 0) {
      throw new Error(`Seleccione o complete el campo "${id}".`);
    }
    return valor;
  }

  private cargarOpciones(id: string, opciones: readonly string[]): void {
    const select = this.obtenerSelect(id);
    const opcionInicial = document.createElement("option");
    opcionInicial.value = "";
    opcionInicial.textContent = "Seleccione";
    select.replaceChildren(opcionInicial);

    for (const valor of opciones) {
      const opcion = document.createElement("option");
      opcion.value = valor;
      opcion.textContent = valor;
      select.append(opcion);
    }
  }

  private obtenerSelect(id: string): HTMLSelectElement {
    const elemento = document.getElementById(id);
    if (!(elemento instanceof HTMLSelectElement)) {
      throw new Error(`No se encontró la lista desplegable "${id}".`);
    }
    return elemento;
  }

  private obtenerBoton(id: string): HTMLButtonElement {
    const elemento = document.getElementById(id);
    if (!(elemento instanceof HTMLButtonElement)) {
      throw new Error(`No se encontró el botón "${id}".`);
    }
    return elemento;
  }

  private exigirFormulario(): HTMLFormElement {
    if (!(this.formulario instanceof HTMLFormElement)) {
      throw new Error('No se encontró el formulario "form-bien".');
    }
    return this.formulario;
  }

  private exigirElemento(
    elemento: HTMLElement | null,
    id: string,
  ): HTMLElement {
    if (elemento === null) {
      throw new Error(`No se encontró el elemento "${id}".`);
    }
    return elemento;
  }

  private alternarGrupoCampos(
    contenedor: HTMLElement,
    visible: boolean,
  ): void {
    contenedor.hidden = !visible;
    contenedor.classList.toggle("hidden", !visible);

    for (const campo of contenedor.querySelectorAll<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >("input, select, textarea")) {
      campo.disabled = !visible;
      campo.required = visible;
    }
  }
}
