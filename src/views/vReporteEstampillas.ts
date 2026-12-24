import type { IReporteEstampillasView } from "../interfaces/iReporteEstampillas.js";
import type {
  ExistenciasEstampillas,
  NuevaVentaEstampilla,
  ResumenEstampillas,
  TasaBcv,
  VentaEstampilla,
} from "../models/control-estampillas/tiposEstampillas.js";
import { TIPOS_ESTAMPILLA } from "../models/control-estampillas/tiposEstampillas.js";
import { ReporteModuloExcel } from "../services/reporteModuloExcel.js";

type PestanaEstampillas = "ventas" | "resumen" | "detallado";
type FormularioEstampillas = "existencias" | "venta";

const FORMATO_MONEDA = new Intl.NumberFormat("es-VE", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const FORMATO_TASA = new Intl.NumberFormat("es-VE", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 4,
});

export class VReporteEstampillas implements IReporteEstampillasView {
  private tasaBcv: TasaBcv | null = null;
  private readonly reporteExcel = new ReporteModuloExcel({
    nombreModulo: "Control de Estampillas",
    prefijo: "estampillas",
    contenedorId: "controles-reporte-estampillas",
    tablaId: "tabla-reporte-estampillas",
    columnas: [
      { clave: "id", titulo: "ID de venta" },
      { clave: "fecha", titulo: "Fecha" },
      { clave: "tipo", titulo: "Tipo" },
      { clave: "cantidad", titulo: "Cantidad" },
      { clave: "precioUsd", titulo: "Precio unitario (USD)" },
      { clave: "totalUsd", titulo: "Total (USD)" },
      { clave: "tasaBcv", titulo: "Tasa BCV aplicada" },
      { clave: "totalBolivares", titulo: "Total (Bs)" },
      { clave: "fechaTasa", titulo: "Actualización de la tasa" },
      { clave: "cedula", titulo: "Cédula" },
      { clave: "cliente", titulo: "Cliente" },
      { clave: "telefono", titulo: "Teléfono" },
      { clave: "direccion", titulo: "Dirección" },
    ],
  });

  constructor() {
    this.enlazarPestanas();
    this.enlazarFormularios();
    this.enlazarEventosPrecio();
  }

  public renderizarExistencias(existencias: ExistenciasEstampillas): void {
    this.exigirElemento("existencias-tipo1").textContent = String(
      existencias.tipo1,
    );
    this.exigirElemento("existencias-tipo2").textContent = String(
      existencias.tipo2,
    );
    this.exigirElemento("existencias-total").textContent = String(
      existencias.tipo1 + existencias.tipo2,
    );
  }

  public renderizarResumen(resumen: ResumenEstampillas): void {
    this.exigirElemento("total-estampillas-vendidas").textContent = String(
      resumen.totalVendidas,
    );
    this.exigirElemento("total-ingresos-estampillas").textContent =
      this.formatearUsd(resumen.totalIngresos);
    this.exigirElemento("total-ingresos-estampillas-bs").textContent =
      this.formatearBolivares(resumen.totalIngresosBolivares);
    this.exigirElemento("vendidas-tipo1").textContent = String(
      resumen.vendidasTipo1,
    );
    this.exigirElemento("vendidas-tipo2").textContent = String(
      resumen.vendidasTipo2,
    );
  }

  public renderizarVentas(ventas: readonly VentaEstampilla[]): void {
    this.renderizarTabla(
      "tabla-ventas-estampillas",
      ventas,
      (venta) => [
        this.formatearFecha(venta.fecha),
        TIPOS_ESTAMPILLA[venta.tipoEstampilla],
        String(venta.cantidad),
        this.formatearUsd(venta.total),
        venta.totalBolivares === undefined
          ? "—"
          : this.formatearBolivares(venta.totalBolivares),
        venta.tasaBcv === undefined ? "—" : this.formatearTasa(venta.tasaBcv),
        `${venta.cliente.nombre} (${venta.cliente.cedula})`,
      ],
      7,
      "Aún no se han registrado ventas.",
    );
    this.renderizarTabla(
      "tabla-reporte-detallado-estampillas",
      ventas,
      (venta) => [
        this.formatearFecha(venta.fecha),
        TIPOS_ESTAMPILLA[venta.tipoEstampilla],
        String(venta.cantidad),
        this.formatearUsd(venta.precioUnitario),
        this.formatearUsd(venta.total),
        venta.tasaBcv === undefined ? "—" : this.formatearTasa(venta.tasaBcv),
        venta.totalBolivares === undefined
          ? "—"
          : this.formatearBolivares(venta.totalBolivares),
        venta.fechaTasaBcv === undefined
          ? "—"
          : this.formatearFecha(venta.fechaTasaBcv),
        venta.cliente.cedula,
        venta.cliente.nombre,
        venta.cliente.telefono,
        venta.cliente.direccion,
      ],
      12,
      "Aún no hay ventas para mostrar en el reporte.",
    );
    this.reporteExcel.establecerFilas(
      ventas.map((venta) => {
        const valores = {
          id: venta.id,
          fecha: this.formatearFecha(venta.fecha),
          tipo: TIPOS_ESTAMPILLA[venta.tipoEstampilla],
          cantidad: venta.cantidad,
          precioUsd: this.formatearUsd(venta.precioUnitario),
          totalUsd: this.formatearUsd(venta.total),
          tasaBcv:
            venta.tasaBcv === undefined ? "—" : this.formatearTasa(venta.tasaBcv),
          totalBolivares:
            venta.totalBolivares === undefined
              ? "—"
              : this.formatearBolivares(venta.totalBolivares),
          fechaTasa:
            venta.fechaTasaBcv === undefined
              ? "—"
              : this.formatearFecha(venta.fechaTasaBcv),
          cedula: venta.cliente.cedula,
          cliente: venta.cliente.nombre,
          telefono: venta.cliente.telefono,
          direccion: venta.cliente.direccion,
        };
        return {
          fecha: new Date(venta.fecha).toISOString().slice(0, 10),
          valores,
          textoBusqueda: Object.values(valores).join(" "),
        };
      }),
    );
  }

  public renderizarTasaBcv(tasa: TasaBcv | null, error?: string): void {
    this.tasaBcv = tasa;
    this.exigirElemento("tasa-bcv-actual").textContent =
      tasa === null
        ? "No disponible"
        : `Bs. ${this.formatearTasa(tasa.tasa)} por USD`;
    this.exigirElemento("fecha-tasa-bcv").textContent =
      tasa === null
        ? ""
        : `Última actualización BCV: ${this.formatearFecha(tasa.fechaActualizacion)}`;
    const estado = this.exigirElemento("estado-tasa-bcv");
    estado.textContent =
      error === undefined
        ? tasa === null
          ? "La tasa BCV no está disponible."
          : "Tasa oficial consultada a través de DolarAPI."
        : `No se pudo actualizar la tasa: ${error}`;
    estado.classList.toggle(
      "text-rose-700",
      error !== undefined || tasa === null,
    );
    estado.classList.toggle(
      "text-slate-500",
      error === undefined && tasa !== null,
    );
    this.actualizarEstimadoBolivares();
  }

  public enlazarActualizacionTasa(handler: () => Promise<void>): void {
    const boton = this.exigirBoton("btn-actualizar-tasa-bcv");
    boton.addEventListener("click", () => {
      boton.disabled = true;
      boton.textContent = "Actualizando...";
      void handler()
        .catch((error: unknown) => {
          const mensaje = error instanceof Error ? error.message : String(error);
          this.renderizarTasaBcv(null, mensaje);
        })
        .finally(() => {
          boton.disabled = false;
          boton.textContent = "Actualizar tasa";
        });
    });
  }

  public mostrarPestana(pestana: PestanaEstampillas): void {
    const pestañas: readonly [PestanaEstampillas, string, string][] = [
      ["ventas", "seccion-ventas-estampillas", "boton-pestana-ventas-estampillas"],
      ["resumen", "seccion-resumen-estampillas", "boton-pestana-resumen-estampillas"],
      [
        "detallado",
        "seccion-reporte-detallado-estampillas",
        "boton-pestana-detallado-estampillas",
      ],
    ];

    for (const [nombre, idSeccion, idBoton] of pestañas) {
      const visible = nombre === pestana;
      const seccion = this.exigirElemento(idSeccion);
      const boton = this.exigirBoton(idBoton);
      seccion.hidden = !visible;
      seccion.classList.toggle("hidden", !visible);
      boton.setAttribute("aria-selected", String(visible));
      boton.className = visible
        ? "rounded-md border border-blue-100 bg-blue-50 px-3 py-1.5 text-sm font-medium text-blue-800"
        : "rounded-md px-3 py-1.5 text-sm font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800";
    }
    if (pestana !== "ventas") {
      this.actualizarVisibilidadFormulario("existencias", false);
      this.actualizarVisibilidadFormulario("venta", false);
    }
  }

  public enlazarRegistroExistencias(
    handler: (existencias: ExistenciasEstampillas) => Promise<void>,
  ): void {
    const formulario = this.exigirFormulario("form-existencias-estampilla");
    formulario.addEventListener("submit", (event) => {
      event.preventDefault();
      try {
        const datos = new FormData(formulario);
        const tipo1 = this.obtenerCantidad(datos, "tipo1");
        const tipo2 = this.obtenerCantidad(datos, "tipo2");
        if (tipo1 + tipo2 === 0) {
          throw new Error(
            "Ingrese existencias para al menos un tipo de estampilla.",
          );
        }

        void handler({ tipo1, tipo2 })
          .then(() => {
            formulario.reset();
            this.actualizarVisibilidadFormulario("existencias", false);
          })
          .catch((error: unknown) =>
            this.mostrarError("No se pudieron registrar las existencias", error),
          );
      } catch (error: unknown) {
        this.mostrarError("Revise las cantidades ingresadas", error);
      }
    });
  }

  public enlazarRegistroVenta(
    handler: (venta: NuevaVentaEstampilla) => Promise<void>,
  ): void {
    const formulario = this.exigirFormulario("form-venta-estampilla");
    formulario.addEventListener("submit", (event) => {
      event.preventDefault();
      try {
        const datos = new FormData(formulario);
        const tipo = this.obtenerTexto(datos, "tipoEstampilla");
        if (tipo !== "tipo1" && tipo !== "tipo2") {
          throw new Error("Seleccione un tipo de estampilla.");
        }
        const cantidadTexto = this.obtenerTexto(datos, "cantidad");
        const cantidad = Number(cantidadTexto);
        const precioTexto = this.obtenerTexto(datos, "precioUnitario");
        const precioUnitario = Number(precioTexto);
        if (!Number.isSafeInteger(cantidad) || cantidad <= 0) {
          throw new Error("Ingrese una cantidad entera mayor que cero.");
        }
        if (
          !Number.isFinite(precioUnitario) ||
          precioUnitario <= 0 ||
          Math.abs(precioUnitario * 100 - Math.round(precioUnitario * 100)) >
            0.000001
        ) {
          throw new Error(
            "Ingrese un precio mayor que cero con hasta dos decimales.",
          );
        }
        const cliente = {
          cedula: this.obtenerTexto(datos, "cedula"),
          nombre: this.obtenerTexto(datos, "nombre"),
          telefono: this.obtenerTexto(datos, "telefono"),
          direccion: this.obtenerTexto(datos, "direccion"),
        };

        const botonGuardar = formulario.querySelector<HTMLButtonElement>(
          'button[type="submit"]',
        );
        if (botonGuardar === null) {
          throw new Error("No se encontró el botón para guardar la venta.");
        }
        if (botonGuardar.disabled) return;
        const textoBoton = botonGuardar.textContent;
        botonGuardar.disabled = true;
        botonGuardar.textContent = "Guardando...";
        void handler({ tipoEstampilla: tipo, cantidad, precioUnitario, cliente })
          .then(() => {
            formulario.reset();
            this.actualizarEstimadoBolivares();
            this.actualizarVisibilidadFormulario("venta", false);
          })
          .catch((error: unknown) =>
            this.mostrarError("No se pudo registrar la venta", error),
          )
          .finally(() => {
            botonGuardar.disabled = false;
            botonGuardar.textContent = textoBoton;
          });
      } catch (error: unknown) {
        this.mostrarError("Revise los datos ingresados", error);
      }
    });
  }

  private enlazarEventosPrecio(): void {
    const formulario = this.exigirFormulario("form-venta-estampilla");
    const cantidad = formulario.querySelector<HTMLInputElement>(
      'input[name="cantidad"]',
    );
    const precio = formulario.querySelector<HTMLInputElement>(
      'input[name="precioUnitario"]',
    );
    if (cantidad === null || precio === null) {
      throw new Error("No se encontraron los campos de cantidad y precio.");
    }
    cantidad.addEventListener("input", () => this.actualizarEstimadoBolivares());
    precio.addEventListener("input", () => this.actualizarEstimadoBolivares());
  }

  private actualizarEstimadoBolivares(): void {
    const total = this.exigirElemento("total-bs-estimado");
    if (this.tasaBcv === null) {
      total.textContent = "Tasa no disponible";
      return;
    }
    const formulario = this.exigirFormulario("form-venta-estampilla");
    const cantidad = formulario.querySelector<HTMLInputElement>(
      'input[name="cantidad"]',
    );
    const precio = formulario.querySelector<HTMLInputElement>(
      'input[name="precioUnitario"]',
    );
    if (cantidad === null || precio === null) {
      throw new Error("No se encontraron los campos de cantidad y precio.");
    }
    const cantidadNumero = Number(cantidad.value);
    const precioNumero = Number(precio.value);
    if (
      !Number.isSafeInteger(cantidadNumero) ||
      cantidadNumero <= 0 ||
      !Number.isFinite(precioNumero) ||
      precioNumero <= 0
    ) {
      total.textContent = "Ingrese cantidad y precio para ver el estimado.";
      return;
    }
    const totalUsd = Math.round(cantidadNumero * precioNumero * 100) / 100;
    const totalBs =
      Math.round(
        (totalUsd * this.tasaBcv.tasa + Number.EPSILON) * 100,
      ) / 100;
    total.textContent = this.formatearBolivares(totalBs);
  }

  private formatearUsd(valor: number): string {
    return `US$ ${FORMATO_MONEDA.format(valor)}`;
  }

  private formatearBolivares(valor: number): string {
    return `Bs. ${FORMATO_MONEDA.format(valor)}`;
  }

  private formatearTasa(valor: number): string {
    return FORMATO_TASA.format(valor);
  }

  private enlazarPestanas(): void {
    const pestanas: readonly [string, PestanaEstampillas][] = [
      ["boton-pestana-ventas-estampillas", "ventas"],
      ["boton-pestana-resumen-estampillas", "resumen"],
      ["boton-pestana-detallado-estampillas", "detallado"],
    ];
    for (const [id, pestana] of pestanas) {
      this.exigirBoton(id).addEventListener("click", () =>
        this.mostrarPestana(pestana),
      );
    }
  }

  private enlazarFormularios(): void {
    this.exigirBoton("btn-abrir-formulario-existencias").addEventListener(
      "click",
      () => this.alternarFormulario("existencias"),
    );
    this.exigirBoton("btn-abrir-formulario-venta").addEventListener(
      "click",
      () => this.alternarFormulario("venta"),
    );
    this.exigirBoton("btn-cancelar-formulario-existencias").addEventListener(
      "click",
      () => this.cancelarFormulario("existencias"),
    );
    this.exigirBoton("btn-cancelar-formulario-venta").addEventListener(
      "click",
      () => this.cancelarFormulario("venta"),
    );
  }

  private alternarFormulario(formulario: FormularioEstampillas): void {
    const contenedorId =
      formulario === "existencias"
        ? "contenedor-formulario-existencias"
        : "contenedor-formulario-venta";
    const contenedor = this.exigirElemento(contenedorId);
    const mostrar = contenedor.hidden;

    if (mostrar) {
      const otroFormulario: FormularioEstampillas =
        formulario === "existencias" ? "venta" : "existencias";
      this.actualizarVisibilidadFormulario(otroFormulario, false);
    }
    this.actualizarVisibilidadFormulario(formulario, mostrar);
  }

  private cancelarFormulario(formulario: FormularioEstampillas): void {
    const id =
      formulario === "existencias"
        ? "form-existencias-estampilla"
        : "form-venta-estampilla";
    this.exigirFormulario(id).reset();
    if (formulario === "venta") this.actualizarEstimadoBolivares();
    this.actualizarVisibilidadFormulario(formulario, false);
  }

  private actualizarVisibilidadFormulario(
    formulario: FormularioEstampillas,
    visible: boolean,
  ): void {
    const contenedorId =
      formulario === "existencias"
        ? "contenedor-formulario-existencias"
        : "contenedor-formulario-venta";
    const botonId =
      formulario === "existencias"
        ? "btn-abrir-formulario-existencias"
        : "btn-abrir-formulario-venta";
    const contenedor = this.exigirElemento(contenedorId);
    contenedor.hidden = !visible;
    contenedor.classList.toggle("hidden", !visible);
    this.exigirBoton(botonId).setAttribute("aria-expanded", String(visible));
  }

  private renderizarTabla(
    id: string,
    ventas: readonly VentaEstampilla[],
    obtenerValores: (venta: VentaEstampilla) => string[],
    columnas: number,
    mensajeVacio: string,
  ): void {
    const cuerpo = this.exigirElemento(id);
    const filas = document.createDocumentFragment();
    if (ventas.length === 0) {
      const fila = document.createElement("tr");
      const celda = document.createElement("td");
      celda.colSpan = columnas;
      celda.className = "px-4 py-8 text-center text-sm text-slate-500";
      celda.textContent = mensajeVacio;
      fila.append(celda);
      filas.append(fila);
    }

    for (const venta of ventas) {
      const fila = document.createElement("tr");
      fila.className = "border-b border-slate-100 last:border-0";
      for (const valor of obtenerValores(venta)) {
        const celda = document.createElement("td");
        celda.className = "px-4 py-3 text-sm text-slate-700";
        celda.textContent = valor;
        fila.append(celda);
      }
      filas.append(fila);
    }
    cuerpo.replaceChildren(filas);
  }

  private obtenerCantidad(datos: FormData, campo: string): number {
    const valor = this.obtenerTexto(datos, campo);
    const cantidad = Number(valor);
    if (!Number.isSafeInteger(cantidad) || cantidad < 0) {
      throw new Error("Las existencias deben ser cantidades enteras no negativas.");
    }
    return cantidad;
  }

  private obtenerTexto(datos: FormData, campo: string): string {
    const valor = datos.get(campo);
    if (typeof valor !== "string" || valor.trim().length === 0) {
      throw new Error(`Complete el campo "${campo}".`);
    }
    return valor.trim();
  }

  private formatearFecha(valor: string): string {
    const fecha = new Date(valor);
    if (Number.isNaN(fecha.getTime())) {
      throw new Error("Una venta tiene una fecha inválida.");
    }
    return new Intl.DateTimeFormat("es-VE", {
      dateStyle: "short",
      timeStyle: "short",
    }).format(fecha);
  }

  private mostrarError(contexto: string, error: unknown): void {
    const mensaje = error instanceof Error ? error.message : String(error);
    console.error(`${contexto}: ${mensaje}`);
    window.alert(`${contexto}: ${mensaje}`);
  }

  private exigirElemento(id: string): HTMLElement {
    const elemento = document.getElementById(id);
    if (!(elemento instanceof HTMLElement)) {
      throw new Error(`No se encontró el elemento "${id}".`);
    }
    return elemento;
  }

  private exigirBoton(id: string): HTMLButtonElement {
    const elemento = document.getElementById(id);
    if (!(elemento instanceof HTMLButtonElement)) {
      throw new Error(`No se encontró el botón "${id}".`);
    }
    return elemento;
  }

  private exigirFormulario(id: string): HTMLFormElement {
    const elemento = document.getElementById(id);
    if (!(elemento instanceof HTMLFormElement)) {
      throw new Error(`No se encontró el formulario "${id}".`);
    }
    return elemento;
  }
}
