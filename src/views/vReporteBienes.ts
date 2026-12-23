import type { IReporteBienesView } from "../interfaces/iReporteBienes.js";
import type { BienBase } from "../models/control-bienes/mBienBase.js";
import { EquipoTecnologico } from "../models/control-bienes/mEquipoTecnologico.js";
import { Mobiliario } from "../models/control-bienes/mMobiliario.js";
import type { ResumenBienes } from "../models/control-bienes/tiposBienes.js";
import { ReporteModuloExcel } from "../services/reporteModuloExcel.js";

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

  constructor() {
    this.mostrarPestana("inventario");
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

  public renderizarFilas(bienes: readonly BienBase[]): void {
    const cuerpo = this.exigirElemento(this.tablaBienes, "tabla-bienes-body");
    const cuerpoDetallado = this.exigirElemento(
      this.tablaDetallado,
      "tabla-reporte-detallado-bienes-body",
    );
    const filas = document.createDocumentFragment();

    if (bienes.length === 0) {
      const filaVacia = document.createElement("tr");
      const celdaVacia = document.createElement("td");
      celdaVacia.colSpan = 7;
      celdaVacia.className = "px-4 py-8 text-center text-sm text-slate-500";
      celdaVacia.textContent = "No hay bienes registrados.";
      filaVacia.append(celdaVacia);
      filas.append(filaVacia);
    }

    for (const bien of bienes) {
      const fila = document.createElement("tr");
      const valores = [
        bien.getCodigo(),
        bien.getDescripcion(),
        bien.getCategoria() === "mobiliario" ? "Mobiliario" : "Tecnológico",
        bien.getDetalleEspecifico(),
        bien.getUbicacion(),
        bien.getEstadoFisico(),
        bien.getFuncionarioAsignado(),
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
        const categoria =
          bien.getCategoria() === "mobiliario" ? "Mobiliario" : "Tecnológico";
        const valores = {
          fecha: bien.getFechaRegistro(),
          codigo: bien.getCodigo(),
          descripcion: bien.getDescripcion(),
          categoria,
          detalle: bien.getDetalleEspecifico(),
          ubicacion: bien.getUbicacion(),
          estado: bien.getEstadoFisico(),
          funcionario: bien.getFuncionarioAsignado(),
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
    pestana: "inventario" | "resumen" | "detallado",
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

    this.actualizarVisibilidad(seccionInventario, pestana === "inventario");
    this.actualizarVisibilidad(seccionResumen, pestana === "resumen");
    this.actualizarVisibilidad(seccionDetallado, pestana === "detallado");
    this.actualizarEstadoPestana(pestanaInventario, pestana === "inventario");
    this.actualizarEstadoPestana(pestanaResumen, pestana === "resumen");
    this.actualizarEstadoPestana(pestanaDetallado, pestana === "detallado");

    pestanaInventario.onclick = () => this.mostrarPestana("inventario");
    pestanaResumen.onclick = () => this.mostrarPestana("resumen");
    pestanaDetallado.onclick = () => this.mostrarPestana("detallado");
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
