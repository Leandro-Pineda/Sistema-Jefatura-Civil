import type { IReporteBienesView } from "../interfaces/iReporteBienes.js";
import type { BienBase } from "../models/control-bienes/mBienBase.js";
import { EquipoTecnologico } from "../models/control-bienes/mEquipoTecnologico.js";
import { Mobiliario } from "../models/control-bienes/mMobiliario.js";
import {
  ESTADOS_FISICOS_BIENES,
  type DatosMonitoreoBien,
  type MonitoreoBien,
  type ResumenBienes,
} from "../models/control-bienes/tiposBienes.js";
import {
  descargarExcelInstitucional,
  ReporteModuloExcel,
} from "../services/reporteModuloExcel.js";

export class VReporteBienes implements IReporteBienesView {
  private readonly reporteExcel = new ReporteModuloExcel({
    nombreModulo: "Control de Bienes",
    prefijo: "bienes",
    contenedorId: "controles-reporte-bienes",
    tablaId: "tabla-reporte-bienes",
    columnas: [
      { clave: "fecha", titulo: "Fecha de registro" },
      { clave: "codigo", titulo: "Código" },
      { clave: "descripcion", titulo: "Descripción" },
      { clave: "categoria", titulo: "Categoría" },
      { clave: "detalle", titulo: "Detalle específico" },
      { clave: "tipoMobiliario", titulo: "Tipo de mobiliario" },
      { clave: "material", titulo: "Material" },
      { clave: "tipoEquipo", titulo: "Tipo de equipo" },
      { clave: "marca", titulo: "Marca" },
      { clave: "modelo", titulo: "Modelo" },
      { clave: "serie", titulo: "Número de serie" },
      { clave: "ubicacion", titulo: "Ubicación" },
      { clave: "estado", titulo: "Estado físico" },
      { clave: "funcionario", titulo: "Funcionario asignado" },
      { clave: "ultimoMonitoreo", titulo: "Último monitoreo" },
    ],
  });

  private readonly totalBienes = document.getElementById("total-bienes");
  private readonly totalMobiliario = document.getElementById("total-mobiliario");
  private readonly totalTecnologico = document.getElementById("total-tecnologico");
  private readonly tablaBienes = document.getElementById("tabla-bienes-body");
  private readonly tablaResumen = document.getElementById(
    "tabla-resumen-bienes-body",
  );
  private readonly tablaDetallado = document.getElementById(
    "tabla-reporte-detallado-bienes-body",
  );
  private readonly seccionInventario = document.getElementById(
    "seccion-inventario",
  );
  private readonly seccionResumen = document.getElementById(
    "seccion-resumen-bienes",
  );
  private readonly seccionDetallado = document.getElementById(
    "seccion-reporte-detallado-bienes",
  );
  private readonly pestanaInventario = document.getElementById(
    "boton-pestana-inventario",
  );
  private readonly pestanaResumen = document.getElementById(
    "boton-pestana-resumen-bienes",
  );
  private readonly pestanaDetallado = document.getElementById(
    "boton-pestana-detallado-bienes",
  );
  private readonly seccionMonitoreo = document.getElementById(
    "seccion-monitoreo-bienes",
  );
  private readonly pestanaMonitoreo = document.getElementById(
    "boton-pestana-monitoreo-bienes",
  );
  private readonly formularioMonitoreo = document.getElementById(
    "form-monitoreo-bien",
  );
  private readonly selectorBienMonitoreo = document.getElementById(
    "bien-monitoreo",
  );
  private readonly tablaMonitoreos = document.getElementById(
    "tabla-monitoreos-bienes-body",
  );
  private readonly bienPorId = new Map<string, BienBase>();
  private readonly ultimoMonitoreoPorBien = new Map<string, MonitoreoBien>();

  constructor() {
    this.mostrarPestana("inventario");
    const botonDescargar = document.getElementById(
      "btn-descargar-monitoreos",
    );
    if (!(botonDescargar instanceof HTMLButtonElement)) {
      throw new Error('No se encontró el botón "btn-descargar-monitoreos".');
    }
    botonDescargar.addEventListener("click", () => {
      try {
        this.descargarMonitoreos();
      } catch (error: unknown) {
        const mensaje = error instanceof Error ? error.message : String(error);
        console.error(`No se pudo exportar el historial de monitoreos: ${mensaje}`);
        window.alert(`No se pudo descargar el Excel: ${mensaje}`);
      }
    });
  }

  public renderizarContadores(resumen: ResumenBienes): void {
    this.exigirElemento(this.totalBienes, "total-bienes").textContent =
      String(resumen.totalBienes);
    this.exigirElemento(this.totalMobiliario, "total-mobiliario").textContent =
      String(resumen.totalMobiliario);
    this.exigirElemento(
      this.totalTecnologico,
      "total-tecnologico",
    ).textContent = String(resumen.totalTecnologico);
  }

  public renderizarResumenPorTipo(resumen: ResumenBienes): void {
    const cuerpo = this.exigirElemento(
      this.tablaResumen,
      "tabla-resumen-bienes-body",
    );
    const cantidades = [
      ["Mobiliario", resumen.totalMobiliario],
      ["Equipos tecnológicos", resumen.totalTecnologico],
    ] as const;
    const filas = document.createDocumentFragment();

    if (resumen.totalBienes === 0) {
      const filaVacia = document.createElement("tr");
      const celdaVacia = document.createElement("td");
      celdaVacia.colSpan = 2;
      celdaVacia.className = "px-4 py-8 text-center text-sm text-slate-500";
      celdaVacia.textContent = "Aún no hay bienes para resumir.";
      filaVacia.append(celdaVacia);
      filas.append(filaVacia);
    } else {
      for (const [categoria, cantidad] of cantidades) {
        const fila = document.createElement("tr");
        const celdaCategoria = document.createElement("td");
        const celdaCantidad = document.createElement("td");
        celdaCategoria.className = "px-4 py-3 text-sm text-slate-700";
        celdaCantidad.className =
          "px-4 py-3 text-right text-sm font-medium text-slate-700";
        celdaCategoria.textContent = categoria;
        celdaCantidad.textContent = String(cantidad);
        fila.append(celdaCategoria, celdaCantidad);
        filas.append(fila);
      }
    }

    cuerpo.replaceChildren(filas);
  }

  public renderizarFilas(
    bienes: readonly BienBase[],
    monitoreos: readonly MonitoreoBien[],
  ): void {
    const cuerpo = this.exigirElemento(this.tablaBienes, "tabla-bienes-body");
    const cuerpoDetallado = this.exigirElemento(
      this.tablaDetallado,
      "tabla-reporte-detallado-bienes-body",
    );
    const filas = document.createDocumentFragment();
    this.ultimoMonitoreoPorBien.clear();
    for (const monitoreo of monitoreos) {
      if (!this.ultimoMonitoreoPorBien.has(monitoreo.bienId)) {
        this.ultimoMonitoreoPorBien.set(monitoreo.bienId, monitoreo);
      }
    }

    if (bienes.length === 0) {
      const filaVacia = document.createElement("tr");
      const celdaVacia = document.createElement("td");
      celdaVacia.colSpan = 8;
      celdaVacia.className = "px-4 py-8 text-center text-sm text-slate-500";
      celdaVacia.textContent = "No hay bienes registrados.";
      filaVacia.append(celdaVacia);
      filas.append(filaVacia);
    }

    for (const bien of bienes) {
      const id = bien.getRegistroId();
      const ultimoMonitoreo =
        id === null ? undefined : this.ultimoMonitoreoPorBien.get(id);
      const ubicacion = ultimoMonitoreo?.ubicacion ?? bien.getUbicacion();
      const estado = ultimoMonitoreo?.estadoFisico ?? bien.getEstadoFisico();
      const funcionario =
        ultimoMonitoreo?.funcionarioAsignado ?? bien.getFuncionarioAsignado();
      const fila = document.createElement("tr");
      const valores = [
        bien.getCodigo(),
        bien.getDescripcion(),
        bien.getCategoria() === "mobiliario" ? "Mobiliario" : "Tecnológico",
        bien.getDetalleEspecifico(),
        ubicacion,
        estado,
        funcionario,
        ultimoMonitoreo?.fecha ?? "Sin monitoreo",
      ];

      for (const valor of valores) {
        const celda = document.createElement("td");
        celda.className = "px-4 py-3 text-sm text-slate-700";
        celda.textContent = valor;
        fila.append(celda);
      }
      fila.className = "border-b border-slate-100 last:border-0";
      filas.append(fila);
    }

    const filasDetalladas = filas.cloneNode(true);
    cuerpo.replaceChildren(filas);
    cuerpoDetallado.replaceChildren(filasDetalladas);
    this.reporteExcel.establecerFilas(
      bienes.map((bien) => {
        const id = bien.getRegistroId();
        const ultimoMonitoreo =
          id === null ? undefined : this.ultimoMonitoreoPorBien.get(id);
        const ubicacion = ultimoMonitoreo?.ubicacion ?? bien.getUbicacion();
        const estado = ultimoMonitoreo?.estadoFisico ?? bien.getEstadoFisico();
        const funcionario =
          ultimoMonitoreo?.funcionarioAsignado ?? bien.getFuncionarioAsignado();
        const categoria =
          bien.getCategoria() === "mobiliario" ? "Mobiliario" : "Tecnológico";
        const valores = {
          fecha: bien.getFechaRegistro(),
          codigo: bien.getCodigo(),
          descripcion: bien.getDescripcion(),
          categoria,
          detalle: bien.getDetalleEspecifico(),
          ubicacion,
          estado,
          funcionario,
          ultimoMonitoreo: ultimoMonitoreo?.fecha ?? "Sin monitoreo",
          tipoMobiliario: bien instanceof Mobiliario ? bien.getTipoMobiliario() : "",
          material: bien instanceof Mobiliario ? bien.getMaterial() : "",
          tipoEquipo: bien instanceof EquipoTecnologico ? bien.getTipoEquipo() : "",
          marca: bien instanceof EquipoTecnologico ? bien.getMarca() : "",
          modelo: bien instanceof EquipoTecnologico ? bien.getModelo() : "",
          serie: bien instanceof EquipoTecnologico ? bien.getNumeroSerie() : "",
        };
        return {
          fecha: bien.getFechaRegistro(),
          valores,
          textoBusqueda: Object.values(valores).join(" "),
        };
      }),
    );
  }

  public renderizarMonitoreos(monitoreos: readonly MonitoreoBien[]): void {
    const cuerpo = this.exigirElemento(
      this.tablaMonitoreos,
      "tabla-monitoreos-bienes-body",
    );
    const filas = document.createDocumentFragment();
    if (monitoreos.length === 0) {
      const fila = document.createElement("tr");
      const celda = document.createElement("td");
      celda.colSpan = 9;
      celda.className = "px-4 py-8 text-center text-sm text-slate-500";
      celda.textContent = "Aún no hay monitoreos registrados.";
      fila.append(celda);
      filas.append(fila);
    }

    for (const monitoreo of monitoreos) {
      const fila = document.createElement("tr");
      fila.className = "border-b border-slate-100 last:border-0";
      for (const valor of [
        monitoreo.fecha,
        monitoreo.codigo,
        monitoreo.descripcion,
        monitoreo.categoria,
        monitoreo.ubicacion,
        monitoreo.estadoFisico,
        monitoreo.funcionarioAsignado,
        monitoreo.observacion || "—",
        monitoreo.revisadoPor,
      ]) {
        const celda = document.createElement("td");
        celda.className = "whitespace-nowrap px-4 py-3 text-sm text-slate-700";
        celda.textContent = valor;
        fila.append(celda);
      }
      filas.append(fila);
    }
    cuerpo.replaceChildren(filas);
  }

  public cargarBienesParaMonitoreo(
    bienes: readonly BienBase[],
    monitoreos: readonly MonitoreoBien[],
  ): void {
    const selector = this.exigirSelect(
      this.selectorBienMonitoreo,
      "bien-monitoreo",
    );
    const seleccionado = selector.value;
    this.bienPorId.clear();
    const opcionInicial = document.createElement("option");
    opcionInicial.value = "";
    opcionInicial.textContent = "Seleccione un bien";
    selector.replaceChildren(opcionInicial);
    for (const bien of bienes) {
      const id = bien.getRegistroId();
      if (id === null) continue;
      this.bienPorId.set(id, bien);
      const opcion = document.createElement("option");
      opcion.value = id;
      opcion.textContent = `${bien.getCodigo()} — ${bien.getDescripcion()}`;
      selector.append(opcion);
    }
    this.ultimoMonitoreoPorBien.clear();
    for (const monitoreo of monitoreos) {
      if (!this.ultimoMonitoreoPorBien.has(monitoreo.bienId)) {
        this.ultimoMonitoreoPorBien.set(monitoreo.bienId, monitoreo);
      }
    }
    selector.value = this.bienPorId.has(seleccionado) ? seleccionado : "";
    this.actualizarCamposMonitoreo();
    selector.onchange = () => this.actualizarCamposMonitoreo();
  }

  public obtenerDatosMonitoreo(): DatosMonitoreoBien {
    const bienId = this.exigirSelect(
      this.selectorBienMonitoreo,
      "bien-monitoreo",
    ).value;
    const estadoSeleccionado = this.exigirSelectId(
      "estado-monitoreo-bien",
    ).value;
    const estadoFisico = ESTADOS_FISICOS_BIENES.find(
      (estado) => estado === estadoSeleccionado,
    );
    if (!this.bienPorId.has(bienId)) {
      throw new Error("Seleccione un bien para monitorear.");
    }
    if (estadoFisico === undefined) {
      throw new Error("Seleccione un estado físico válido.");
    }
    return {
      bienId,
      ubicacion: this.obtenerValorCampo("ubicacion-monitoreo-bien"),
      estadoFisico,
      funcionarioAsignado: this.obtenerValorCampo(
        "funcionario-monitoreo-bien",
      ),
      observacion: this.obtenerValorCampoOpcional("observacion-monitoreo-bien"),
    };
  }

  public enlazarEventoGuardarMonitoreo(
    handler: (event: SubmitEvent) => void,
  ): void {
    this.exigirFormularioMonitoreo().addEventListener("submit", handler);
  }

  public mostrarEstadoMonitoreo(mensaje: string, esError: boolean): void {
    const estado = this.exigirElemento(
      document.getElementById("mensaje-monitoreo-bien"),
      "mensaje-monitoreo-bien",
    );
    estado.textContent = mensaje;
    estado.classList.toggle("hidden", mensaje.length === 0);
    estado.classList.toggle("border-rose-200", esError);
    estado.classList.toggle("bg-rose-50", esError);
    estado.classList.toggle("text-rose-800", esError);
    estado.classList.toggle("border-emerald-200", !esError);
    estado.classList.toggle("bg-emerald-50", !esError);
    estado.classList.toggle("text-emerald-900", !esError);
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

  private mostrarPestana(
    pestana: "inventario" | "resumen" | "detallado" | "monitoreo",
  ): void {
    const mostrarInventario = pestana === "inventario";
    const seccionInventario = this.exigirElemento(
      this.seccionInventario,
      "seccion-inventario",
    );
    const seccionResumen = this.exigirElemento(
      this.seccionResumen,
      "seccion-resumen-bienes",
    );
    const seccionDetallado = this.exigirElemento(
      this.seccionDetallado,
      "seccion-reporte-detallado-bienes",
    );
    const seccionMonitoreo = this.exigirElemento(
      this.seccionMonitoreo,
      "seccion-monitoreo-bienes",
    );
    const pestanaInventario = this.exigirBoton(
      this.pestanaInventario,
      "boton-pestana-inventario",
    );
    const pestanaResumen = this.exigirBoton(
      this.pestanaResumen,
      "boton-pestana-resumen-bienes",
    );
    const pestanaDetallado = this.exigirBoton(
      this.pestanaDetallado,
      "boton-pestana-detallado-bienes",
    );
    const pestanaMonitoreo = this.exigirBoton(
      this.pestanaMonitoreo,
      "boton-pestana-monitoreo-bienes",
    );

    this.actualizarVisibilidad(seccionInventario, pestana === "inventario");
    this.actualizarVisibilidad(seccionResumen, pestana === "resumen");
    this.actualizarVisibilidad(seccionDetallado, pestana === "detallado");
    this.actualizarVisibilidad(seccionMonitoreo, pestana === "monitoreo");
    this.actualizarEstadoPestana(pestanaInventario, pestana === "inventario");
    this.actualizarEstadoPestana(pestanaResumen, pestana === "resumen");
    this.actualizarEstadoPestana(pestanaDetallado, pestana === "detallado");
    this.actualizarEstadoPestana(pestanaMonitoreo, pestana === "monitoreo");

    pestanaInventario.onclick = () => this.mostrarPestana("inventario");
    pestanaResumen.onclick = () => this.mostrarPestana("resumen");
    pestanaDetallado.onclick = () => this.mostrarPestana("detallado");
    pestanaMonitoreo.onclick = () => this.mostrarPestana("monitoreo");
  }

  private actualizarCamposMonitoreo(): void {
    const bienId = this.exigirSelect(
      this.selectorBienMonitoreo,
      "bien-monitoreo",
    ).value;
    const bien = this.bienPorId.get(bienId);
    if (bien === undefined) return;
    const ultimo = this.ultimoMonitoreoPorBien.get(bienId);
    this.exigirInput("ubicacion-monitoreo-bien").value =
      ultimo?.ubicacion ?? bien.getUbicacion();
    this.exigirSelectId("estado-monitoreo-bien").value =
      ultimo?.estadoFisico ?? bien.getEstadoFisico();
    this.exigirInput("funcionario-monitoreo-bien").value =
      ultimo?.funcionarioAsignado ?? bien.getFuncionarioAsignado();
  }

  private descargarMonitoreos(): void {
    const filas = this.leerMonitoreosParaExportar();
    if (filas.length === 0) {
      throw new Error("No hay monitoreos registrados para descargar.");
    }
    descargarExcelInstitucional({
      titulo: "JEFATURA CIVIL",
      subtitulo: "HISTORIAL DE MONITOREO DE BIENES",
      metadatos: `Registros: ${filas.length} | Generado: ${new Intl.DateTimeFormat("es-VE", {
        dateStyle: "short",
        timeStyle: "short",
      }).format(new Date())}`,
      encabezados: [
        "Fecha",
        "Código",
        "Descripción",
        "Categoría",
        "Ubicación",
        "Estado físico",
        "Funcionario asignado",
        "Observación",
        "Revisado por",
      ],
      filas,
      nombreArchivo: "monitoreo-bienes.xlsx",
      nombreHoja: "Monitoreos",
    });
  }

  private leerMonitoreosParaExportar(): string[][] {
    const filas: string[][] = [];
    const cuerpo = this.exigirElemento(
      this.tablaMonitoreos,
      "tabla-monitoreos-bienes-body",
    );
    for (const fila of cuerpo.querySelectorAll("tr")) {
      const celdas = Array.from(fila.querySelectorAll("td"));
      if (celdas.length !== 9) continue;
      filas.push(celdas.map((celda) => celda.textContent ?? ""));
    }
    return filas;
  }

  private exigirFormularioMonitoreo(): HTMLFormElement {
    if (!(this.formularioMonitoreo instanceof HTMLFormElement)) {
      throw new Error('No se encontró el formulario "form-monitoreo-bien".');
    }
    return this.formularioMonitoreo;
  }

  private exigirInput(id: string): HTMLInputElement {
    const elemento = document.getElementById(id);
    if (!(elemento instanceof HTMLInputElement)) {
      throw new Error(`No se encontró el campo "${id}".`);
    }
    return elemento;
  }

  private exigirSelect(
    elemento: HTMLElement | null,
    id: string,
  ): HTMLSelectElement {
    if (!(elemento instanceof HTMLSelectElement)) {
      throw new Error(`No se encontró la lista desplegable "${id}".`);
    }
    return elemento;
  }

  private exigirSelectId(id: string): HTMLSelectElement {
    const elemento = document.getElementById(id);
    if (!(elemento instanceof HTMLSelectElement)) {
      throw new Error(`No se encontró la lista desplegable "${id}".`);
    }
    return elemento;
  }

  private obtenerValorCampo(id: string): string {
    const valor = this.exigirInput(id).value.trim();
    if (!valor) throw new Error("Complete todos los campos requeridos.");
    return valor;
  }

  private obtenerValorCampoOpcional(id: string): string {
    const elemento = document.getElementById(id);
    if (!(elemento instanceof HTMLTextAreaElement)) {
      throw new Error(`No se encontró el campo "${id}".`);
    }
    return elemento.value.trim();
  }

  private actualizarVisibilidad(elemento: HTMLElement, visible: boolean): void {
    elemento.hidden = !visible;
    elemento.classList.toggle("hidden", !visible);
  }

  private actualizarEstadoPestana(
    boton: HTMLButtonElement,
    seleccionado: boolean,
  ): void {
    boton.setAttribute("aria-selected", String(seleccionado));
    boton.className = seleccionado
      ? "rounded-md border border-blue-100 bg-blue-50 px-3 py-1.5 text-sm font-medium text-blue-800"
      : "rounded-md px-3 py-1.5 text-sm font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800";
  }

  private exigirBoton(
    elemento: HTMLElement | null,
    id: string,
  ): HTMLButtonElement {
    if (!(elemento instanceof HTMLButtonElement)) {
      throw new Error(`No se encontró el botón "${id}".`);
    }
    return elemento;
  }
}
