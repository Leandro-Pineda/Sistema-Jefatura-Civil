import type { IEmpleadoBaseView } from "../interfaces/iEmpleadoBase.js";
import {
  CARGOS_DISPONIBLES,
  CONDICIONES_LABORALES_BASE,
  DETALLES_CARGO,
  ESTATUS_EMPLEADO_BASE,
  GENEROS_BASE,
  TALLAS_CAMISA_BASE,
  type CargoEmpleado,
  type DatosEmpleadoBase,
  type GeneroEmpleado,
  type HijoEmpleado,
} from "../models/empleados/tiposEmpleados.js";

export class VEmpleadoBase implements IEmpleadoBaseView {
  private readonly formulario = document.getElementById("form-empleado");
  private readonly contenedorFormulario = document.getElementById(
    "contenedor-formulario-empleado",
  );
  private readonly grupoDetalleCargo = document.getElementById(
    "grupo-detalle-cargo",
  );
  private readonly etiquetaDetalleCargo = document.getElementById(
    "etiqueta-detalle-cargo",
  );
  private readonly detalleCargo = document.getElementById(
    "detalle-cargo-empleado",
  );
  private readonly grupoHijos = document.getElementById("grupo-hijos");
  private readonly listaHijos = document.getElementById("lista-hijos");

  constructor() {
    this.cargarOpciones("select-cargo-empleado", CARGOS_DISPONIBLES);
    this.cargarOpciones(
      "select-condicion-laboral",
      CONDICIONES_LABORALES_BASE,
    );
    this.cargarOpciones("select-estatus-empleado", ESTATUS_EMPLEADO_BASE);
    this.cargarOpciones("select-talla-camisa", TALLAS_CAMISA_BASE);
    this.cargarOpciones("select-genero-empleado", GENEROS_BASE);
    this.alternarCampoCargo("");
    this.alternarCamposHijos(false);
  }

  public obtenerCargoSeleccionado(): CargoEmpleado | "" {
    const valor = this.obtenerSelect("select-cargo-empleado").value;
    return CARGOS_DISPONIBLES.find((cargo) => cargo === valor) ?? "";
  }

  public obtenerDatosEmpleadoBase(): DatosEmpleadoBase {
    const tieneHijos = this.obtenerCheckbox("check-tiene-hijos").checked;
    const hijos = tieneHijos ? this.obtenerHijos() : [];
    if (tieneHijos && hijos.length === 0) {
      throw new Error("Indique los datos de al menos un hijo.");
    }

    return {
      cedula: this.obtenerTexto("cedula-empleado"),
      nombreCompleto: this.obtenerTexto("nombre-completo-empleado"),
      edad: this.obtenerNumero("edad-empleado", 0),
      genero: this.obtenerGenero("select-genero-empleado"),
      telefono: this.obtenerTexto("telefono-empleado"),
      direccion: this.obtenerTexto("direccion-empleado"),
      condicionLaboral: this.obtenerTexto("select-condicion-laboral"),
      estatus: this.obtenerTexto("select-estatus-empleado"),
      tallaCamisa: this.obtenerTexto("select-talla-camisa"),
      tallaPantalon: this.obtenerTexto("talla-pantalon-empleado"),
      tallaCalzado: this.obtenerTexto("talla-calzado-empleado"),
      tieneHijos,
      hijos,
    };
  }

  public obtenerDetalleCargo(): string {
    return this.obtenerTexto("detalle-cargo-empleado");
  }

  public renderizarCamposHijos(cantidad: number): void {
    const contenedor = this.exigirElemento(this.listaHijos, "lista-hijos");
    const valoresAnteriores = this.leerCamposHijos();
    const campos = document.createDocumentFragment();
    const cantidadValida =
      Number.isInteger(cantidad) && cantidad > 0 ? cantidad : 0;

    for (let indice = 0; indice < cantidadValida; indice++) {
      const anterior = valoresAnteriores[indice];
      const grupo = document.createElement("fieldset");
      grupo.dataset.hijoIndex = String(indice);
      grupo.className = "rounded-lg border border-slate-200 bg-white p-4";

      const leyenda = document.createElement("legend");
      leyenda.className = "px-1 text-sm font-medium text-slate-700";
      leyenda.textContent = `Hijo ${indice + 1}`;
      grupo.append(leyenda);

      const rejilla = document.createElement("div");
      rejilla.className = "grid gap-4 sm:grid-cols-3";
      rejilla.append(
        this.crearCampoHijo(
          "Nombre",
          "nombre",
          "text",
          anterior?.nombre ?? "",
          indice,
        ),
        this.crearCampoHijo(
          "Edad",
          "edad",
          "number",
          anterior?.edad ?? "",
          indice,
        ),
        this.crearCampoGeneroHijo(anterior?.genero ?? "", indice),
      );
      grupo.append(rejilla);
      campos.append(grupo);
    }

    contenedor.replaceChildren(campos);
  }

  public alternarCampoCargo(cargo: CargoEmpleado | ""): void {
    const grupo = this.exigirElemento(
      this.grupoDetalleCargo,
      "grupo-detalle-cargo",
    );
    const campo = this.exigirInput(
      this.detalleCargo,
      "detalle-cargo-empleado",
    );
    const datosCargo = cargo === "" ? undefined : DETALLES_CARGO[cargo];

    this.alternarGrupo(grupo, datosCargo !== undefined);
    this.exigirElemento(
      this.etiquetaDetalleCargo,
      "etiqueta-detalle-cargo",
    ).textContent = datosCargo?.etiqueta ?? "Detalle del cargo";
    campo.placeholder = datosCargo?.placeholder ?? "";
  }

  public alternarCamposHijos(tieneHijos: boolean): void {
    this.alternarGrupo(
      this.exigirElemento(this.grupoHijos, "grupo-hijos"),
      tieneHijos,
    );
  }

  public limpiarFormulario(): void {
    this.exigirFormulario().reset();
    this.exigirElemento(this.listaHijos, "lista-hijos").replaceChildren();
    this.alternarCampoCargo("");
    this.alternarCamposHijos(false);
  }

  public mostrarFormulario(): void {
    const contenedor = this.exigirElemento(
      this.contenedorFormulario,
      "contenedor-formulario-empleado",
    );
    contenedor.hidden = false;
    contenedor.classList.remove("hidden");
    this.obtenerBoton("btn-agregar-empleado").setAttribute(
      "aria-expanded",
      "true",
    );
    this.obtenerSelect("select-cargo-empleado").focus();
  }

  public ocultarFormulario(): void {
    const contenedor = this.exigirElemento(
      this.contenedorFormulario,
      "contenedor-formulario-empleado",
    );
    contenedor.hidden = true;
    contenedor.classList.add("hidden");
    this.obtenerBoton("btn-agregar-empleado").setAttribute(
      "aria-expanded",
      "false",
    );
  }

  public enlazarEventoGuardar(handler: (event: SubmitEvent) => void): void {
    this.exigirFormulario().addEventListener("submit", handler);
  }

  public enlazarEventoCancelar(handler: () => void): void {
    this.obtenerBoton("btn-cancelar-empleado").addEventListener(
      "click",
      handler,
    );
  }

  public enlazarEventoAgregar(handler: () => void): void {
    this.obtenerBoton("btn-agregar-empleado").addEventListener(
      "click",
      handler,
    );
  }

  public enlazarCambioCargo(
    handler: (cargo: CargoEmpleado | "") => void,
  ): void {
    this.obtenerSelect("select-cargo-empleado").addEventListener(
      "change",
      () => handler(this.obtenerCargoSeleccionado()),
    );
  }

  public enlazarCambioHijos(handler: (tieneHijos: boolean) => void): void {
    this.obtenerCheckbox("check-tiene-hijos").addEventListener(
      "change",
      (event) => {
        const checkbox = event.currentTarget;
        if (!(checkbox instanceof HTMLInputElement)) {
          throw new Error("No se pudo leer la opción de hijos del empleado.");
        }
        handler(checkbox.checked);
      },
    );
  }

  public enlazarCambioCantidadHijos(
    handler: (cantidad: number) => void,
  ): void {
    this.obtenerInput("cantidad-hijos-empleado").addEventListener(
      "input",
      (event) => {
        const campo = event.currentTarget;
        if (!(campo instanceof HTMLInputElement)) {
          throw new Error("No se pudo leer la cantidad de hijos.");
        }
        const cantidad = Number(campo.value);
        handler(Number.isInteger(cantidad) && cantidad > 0 ? cantidad : 0);
      },
    );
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
      throw new Error(`Complete el campo "${id}".`);
    }
    return valor;
  }

  private obtenerNumero(id: string, minimo: number): number {
    const campo = this.obtenerInput(id);
    const valor = Number(campo.value);
    if (!Number.isInteger(valor) || valor < minimo) {
      throw new Error(`Ingrese un número válido en el campo "${id}".`);
    }
    return valor;
  }

  private obtenerGenero(id: string): GeneroEmpleado {
    const valor = this.obtenerTexto(id);
    const genero = GENEROS_BASE.find((opcion) => opcion === valor);
    if (genero === undefined) {
      throw new Error(`Seleccione un género válido en "${id}".`);
    }
    return genero;
  }

  private obtenerHijos(): HijoEmpleado[] {
    return this.leerCamposHijos().map((valores, index) => {
      const edad = Number(valores.edad);
      const genero = GENEROS_BASE.find(
        (opcion) => opcion === valores.genero,
      );
      if (valores.nombre.trim().length === 0) {
        throw new Error(`Ingrese el nombre del hijo ${index + 1}.`);
      }
      if (!Number.isInteger(edad) || edad < 0) {
        throw new Error(`Ingrese una edad válida para el hijo ${index + 1}.`);
      }
      if (genero === undefined) {
        throw new Error(`Seleccione el género del hijo ${index + 1}.`);
      }

      return {
        nombre: valores.nombre.trim(),
        edad,
        genero,
      };
    });
  }

  private leerCamposHijos(): Array<{
    nombre: string;
    edad: string;
    genero: string;
  }> {
    const contenedor = this.exigirElemento(this.listaHijos, "lista-hijos");
    const grupos = contenedor.querySelectorAll<HTMLElement>(
      "[data-hijo-index]",
    );

    return Array.from(grupos, (grupo, index) => ({
      nombre: this.exigirInput(
        grupo.querySelector<HTMLInputElement>('[data-campo-hijo="nombre"]'),
        `nombre-hijo-${index + 1}`,
      ).value,
      edad: this.exigirInput(
        grupo.querySelector<HTMLInputElement>('[data-campo-hijo="edad"]'),
        `edad-hijo-${index + 1}`,
      ).value,
      genero: this.obtenerSelectDesde(
        grupo.querySelector<HTMLSelectElement>(
          '[data-campo-hijo="genero"]',
        ),
        `genero-hijo-${index + 1}`,
      ).value,
    }));
  }

  private crearCampoHijo(
    etiquetaTexto: string,
    tipoCampo: "nombre" | "edad",
    tipoInput: "text" | "number",
    valor: string,
    indice: number,
  ): HTMLLabelElement {
    const etiqueta = document.createElement("label");
    etiqueta.className = "text-sm font-medium text-slate-700";
    etiqueta.append(document.createTextNode(etiquetaTexto));

    const campo = document.createElement("input");
    campo.type = tipoInput;
    campo.id = `${tipoCampo}-hijo-${indice + 1}`;
    campo.dataset.campoHijo = tipoCampo;
    campo.required = true;
    if (tipoCampo === "edad") {
      campo.min = "0";
      campo.step = "1";
    }
    campo.value = valor;
    campo.className =
      "mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2";
    etiqueta.append(campo);
    return etiqueta;
  }

  private crearCampoGeneroHijo(
    valor: string,
    indice: number,
  ): HTMLLabelElement {
    const etiqueta = document.createElement("label");
    etiqueta.className = "text-sm font-medium text-slate-700";
    etiqueta.append(document.createTextNode("Género"));

    const select = document.createElement("select");
    select.id = `genero-hijo-${indice + 1}`;
    select.dataset.campoHijo = "genero";
    select.required = true;
    select.className =
      "mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2";

    const opcionInicial = document.createElement("option");
    opcionInicial.value = "";
    opcionInicial.textContent = "Seleccione";
    select.append(opcionInicial);
    for (const genero of GENEROS_BASE) {
      const opcion = document.createElement("option");
      opcion.value = genero;
      opcion.textContent = genero;
      select.append(opcion);
    }
    select.value = valor;
    etiqueta.append(select);
    return etiqueta;
  }

  private obtenerSelect(id: string): HTMLSelectElement {
    const elemento = document.getElementById(id);
    if (!(elemento instanceof HTMLSelectElement)) {
      throw new Error(`No se encontró la lista desplegable "${id}".`);
    }
    return elemento;
  }

  private obtenerSelectDesde(
    elemento: Element | null,
    id: string,
  ): HTMLSelectElement {
    if (!(elemento instanceof HTMLSelectElement)) {
      throw new Error(`No se encontró la lista desplegable "${id}".`);
    }
    return elemento;
  }

  private obtenerInput(id: string): HTMLInputElement {
    return this.exigirInput(document.getElementById(id), id);
  }

  private obtenerCheckbox(id: string): HTMLInputElement {
    const elemento = document.getElementById(id);
    if (
      !(elemento instanceof HTMLInputElement) ||
      elemento.type !== "checkbox"
    ) {
      throw new Error(`No se encontró la casilla "${id}".`);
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

  private exigirInput(
    elemento: HTMLElement | null,
    id: string,
  ): HTMLInputElement {
    if (!(elemento instanceof HTMLInputElement)) {
      throw new Error(`No se encontró el campo numérico "${id}".`);
    }
    return elemento;
  }

  private exigirFormulario(): HTMLFormElement {
    if (!(this.formulario instanceof HTMLFormElement)) {
      throw new Error('No se encontró el formulario "form-empleado".');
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

  private alternarGrupo(contenedor: HTMLElement, visible: boolean): void {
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
