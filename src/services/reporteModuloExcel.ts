export type ValorReporte = string | number;

export interface ColumnaReporte {
  clave: string;
  titulo: string;
}

export interface FilaReporteModulo {
  fecha: string;
  valores: Readonly<Record<string, ValorReporte>>;
  textoBusqueda: string;
}

interface HojaExcel {
  [celda: string]: unknown;
  "!merges"?: Array<{ s: { r: number; c: number }; e: { r: number; c: number } }>;
  "!cols"?: Array<{ wch: number }>;
  "!rows"?: Array<{ hpt: number }>;
  "!autofilter"?: { ref: string };
}

interface EstiloCeldaExcel {
  fill: { patternType: "solid"; fgColor: { rgb: string } };
  font: { bold: boolean; color: { rgb: string }; sz: number };
  alignment: {
    horizontal: "left" | "center";
    vertical: "center";
    wrapText: boolean;
  };
}

interface LibroExcel {
  SheetNames: string[];
  Sheets: Record<string, HojaExcel>;
}

interface SheetJsApi {
  style_version?: string;
  utils: {
    aoa_to_sheet(data: ValorReporte[][]): HojaExcel;
    book_new(): LibroExcel;
    book_append_sheet(libro: LibroExcel, hoja: HojaExcel, nombre: string): void;
  };
  writeFile(libro: LibroExcel, nombre: string): void;
}

export interface OpcionesExcelInstitucional {
  titulo: string;
  subtitulo: string;
  metadatos: string;
  encabezados: readonly string[];
  filas: readonly (readonly ValorReporte[])[];
  nombreArchivo: string;
  nombreHoja: string;
}

export interface HojaDatosExcelInstitucional {
  nombreHoja: string;
  subtitulo: string;
  encabezados: readonly string[];
  filas: readonly (readonly ValorReporte[])[];
}

export interface OpcionesLibroExcelInstitucional {
  titulo: string;
  metadatos: string;
  hojas: readonly HojaDatosExcelInstitucional[];
  nombreArchivo: string;
}

declare global {
  interface Window {
    XLSX?: SheetJsApi;
  }
}

export function descargarExcelInstitucional(
  opciones: OpcionesExcelInstitucional,
): void {
  descargarLibroExcelInstitucional({
    titulo: opciones.titulo,
    metadatos: opciones.metadatos,
    nombreArchivo: opciones.nombreArchivo,
    hojas: [
      {
        nombreHoja: opciones.nombreHoja,
        subtitulo: opciones.subtitulo,
        encabezados: opciones.encabezados,
        filas: opciones.filas,
      },
    ],
  });
}

export function descargarLibroExcelInstitucional(
  opciones: OpcionesLibroExcelInstitucional,
): void {
  const xlsx = window.XLSX;
  if (xlsx === undefined) {
    throw new Error("No se pudo cargar la biblioteca SheetJS.");
  }
  if (xlsx.style_version === undefined) {
    throw new Error("No se pudo cargar la biblioteca SheetJS con soporte de estilos.");
  }
  if (opciones.hojas.length === 0) {
    throw new Error("El libro debe incluir al menos una hoja.");
  }
  const libro = xlsx.utils.book_new();
  for (const datosHoja of opciones.hojas) {
    if (datosHoja.encabezados.length === 0) {
      throw new Error(`La hoja "${datosHoja.nombreHoja}" no tiene encabezados.`);
    }
    const filas: ValorReporte[][] = [
      [opciones.titulo],
      [datosHoja.subtitulo],
      [opciones.metadatos],
      [],
      [...datosHoja.encabezados],
      ...datosHoja.filas.map((fila) => [...fila]),
    ];
    const hoja = xlsx.utils.aoa_to_sheet(filas);
    const ultimaColumna = datosHoja.encabezados.length - 1;
    hoja["!merges"] = [0, 1, 2].map((fila) => ({
      s: { r: fila, c: 0 },
      e: { r: fila, c: ultimaColumna },
    }));
    hoja["!cols"] = datosHoja.encabezados.map((encabezado, indice) => {
      const anchoDatos = datosHoja.filas.reduce(
        (ancho, fila) =>
          Math.max(ancho, String(fila[indice] ?? "").length),
        encabezado.length,
      );
      return { wch: Math.max(14, Math.min(50, anchoDatos + 3)) };
    });
    hoja["!rows"] = [
      { hpt: 30 },
      { hpt: 24 },
      { hpt: 21 },
      { hpt: 10 },
      { hpt: 28 },
    ];
    establecerEstiloCelda(hoja, "A1", {
      fill: { patternType: "solid", fgColor: { rgb: "172554" } },
      font: { bold: true, color: { rgb: "FFFFFF" }, sz: 16 },
      alignment: { horizontal: "left", vertical: "center", wrapText: true },
    });
    establecerEstiloCelda(hoja, "A2", {
      fill: { patternType: "solid", fgColor: { rgb: "1E40AF" } },
      font: { bold: true, color: { rgb: "FFFFFF" }, sz: 12 },
      alignment: { horizontal: "left", vertical: "center", wrapText: true },
    });
    establecerEstiloCelda(hoja, "A3", {
      fill: { patternType: "solid", fgColor: { rgb: "EFF6FF" } },
      font: { bold: false, color: { rgb: "1E3A8A" }, sz: 10 },
      alignment: { horizontal: "left", vertical: "center", wrapText: true },
    });
    datosHoja.encabezados.forEach((_, indice) => {
      establecerEstiloCelda(hoja, `${obtenerLetraColumnaExcel(indice)}5`, {
        fill: { patternType: "solid", fgColor: { rgb: "1E40AF" } },
        font: { bold: true, color: { rgb: "FFFFFF" }, sz: 11 },
        alignment: { horizontal: "center", vertical: "center", wrapText: true },
      });
    });
    const ultimaFila = Math.max(5, 5 + datosHoja.filas.length);
    hoja["!autofilter"] = {
      ref: `A5:${obtenerLetraColumnaExcel(ultimaColumna)}${ultimaFila}`,
    };
    xlsx.utils.book_append_sheet(libro, hoja, datosHoja.nombreHoja);
  }
  xlsx.writeFile(libro, opciones.nombreArchivo);
}

function establecerEstiloCelda(
  hoja: HojaExcel,
  direccion: string,
  estilo: EstiloCeldaExcel,
): void {
  const celda = hoja[direccion];
  if (typeof celda !== "object" || celda === null || Array.isArray(celda)) {
    throw new Error(`No se pudo aplicar formato a la celda ${direccion}.`);
  }
  Object.assign(celda, { s: estilo });
}

function obtenerLetraColumnaExcel(indice: number): string {
  let columna = "";
  let numero = indice + 1;
  while (numero > 0) {
    const resto = (numero - 1) % 26;
    columna = String.fromCharCode(65 + resto) + columna;
    numero = Math.floor((numero - 1) / 26);
  }
  return columna;
}

export interface ConfiguracionReporteModulo {
  nombreModulo: string;
  prefijo: string;
  contenedorId: string;
  tablaId: string;
  columnas: readonly ColumnaReporte[];
}

export class ReporteModuloExcel {
  private readonly columnasSeleccionadas = new Set<string>();
  private readonly desde: HTMLInputElement;
  private readonly hasta: HTMLInputElement;
  private readonly busqueda: HTMLInputElement;
  private readonly encabezado: HTMLTableSectionElement;
  private readonly cuerpo: HTMLTableSectionElement;
  private filas: readonly FilaReporteModulo[] = [];

  constructor(private readonly configuracion: ConfiguracionReporteModulo) {
    const contenedor = this.exigirElemento(
      configuracion.contenedorId,
      HTMLDivElement,
    );
    const tabla = this.exigirElemento(configuracion.tablaId, HTMLTableElement);
    const encabezado = tabla.tHead;
    const cuerpo = tabla.tBodies.item(0);
    if (encabezado === null || cuerpo === null) {
      throw new Error(`La tabla "${configuracion.tablaId}" no tiene encabezado y cuerpo.`);
    }
    this.encabezado = encabezado;
    this.cuerpo = cuerpo;
    for (const columna of configuracion.columnas) {
      this.columnasSeleccionadas.add(columna.clave);
    }

    contenedor.replaceChildren();
    contenedor.className = "border-b border-slate-200 p-5 sm:px-6";
    const filtros = document.createElement("div");
    filtros.className = "grid gap-3 sm:grid-cols-2 lg:grid-cols-4";
    this.desde = this.crearCampoFecha(filtros, "Fecha desde", `${configuracion.prefijo}-desde`);
    this.hasta = this.crearCampoFecha(filtros, "Fecha hasta", `${configuracion.prefijo}-hasta`);
    this.busqueda = document.createElement("input");
    this.busqueda.id = `${configuracion.prefijo}-busqueda`;
    this.busqueda.type = "search";
    this.busqueda.placeholder = "Texto o categoría";
    this.busqueda.setAttribute("aria-label", "Filtrar por texto o categoría");
    this.busqueda.className =
      "mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm";
    const etiquetaBusqueda = this.crearEtiqueta("Texto o categoría", this.busqueda);
    filtros.append(etiquetaBusqueda);

    const selectorColumnas = document.createElement("div");
    selectorColumnas.className = "relative mt-4 inline-block";
    const botonColumnas = document.createElement("button");
    botonColumnas.type = "button";
    botonColumnas.className =
      "inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:border-blue-300 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:ring-offset-2";
    botonColumnas.setAttribute("aria-expanded", "false");
    botonColumnas.setAttribute("aria-controls", `${configuracion.prefijo}-columnas`);
    const textoBotonColumnas = document.createElement("span");
    textoBotonColumnas.textContent = "Columnas visibles";
    const cantidadColumnas = document.createElement("span");
    cantidadColumnas.className =
      "rounded-full bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-800";
    const indicadorColumnas = document.createElement("span");
    indicadorColumnas.setAttribute("aria-hidden", "true");
    indicadorColumnas.textContent = "\u25BE";
    botonColumnas.append(
      textoBotonColumnas,
      cantidadColumnas,
      indicadorColumnas,
    );

    const listaColumnas = document.createElement("fieldset");
    listaColumnas.id = `${configuracion.prefijo}-columnas`;
    listaColumnas.hidden = true;
    listaColumnas.className =
      "absolute left-0 top-full z-20 mt-2 max-h-72 w-72 max-w-[calc(100vw-3rem)] overflow-y-auto rounded-lg border border-slate-200 bg-white p-3 shadow-lg";
    const leyenda = document.createElement("legend");
    leyenda.className = "mb-2 text-sm font-semibold text-slate-800";
    leyenda.textContent = "Columnas visibles";
    listaColumnas.append(leyenda);
    for (const columna of configuracion.columnas) {
      const etiqueta = document.createElement("label");
      etiqueta.className =
        "flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm text-slate-700 transition hover:bg-slate-50";
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = true;
      checkbox.dataset.columna = columna.clave;
      checkbox.className =
        "rounded border-slate-300 text-blue-800 focus:ring-blue-700";
      checkbox.addEventListener("change", () => {
        if (checkbox.checked) {
          this.columnasSeleccionadas.add(columna.clave);
        } else {
          this.columnasSeleccionadas.delete(columna.clave);
        }
        actualizarCantidadColumnas();
        this.renderizar();
      });
      etiqueta.append(checkbox, document.createTextNode(columna.titulo));
      listaColumnas.append(etiqueta);
    }
    const actualizarCantidadColumnas = () => {
      cantidadColumnas.textContent = `${this.columnasSeleccionadas.size}/${configuracion.columnas.length}`;
      botonColumnas.setAttribute(
        "aria-label",
        `Columnas visibles: ${this.columnasSeleccionadas.size} de ${configuracion.columnas.length} seleccionadas`,
      );
    };
    const cerrarListaColumnas = () => {
      listaColumnas.hidden = true;
      botonColumnas.setAttribute("aria-expanded", "false");
    };
    botonColumnas.addEventListener("click", () => {
      listaColumnas.hidden = !listaColumnas.hidden;
      botonColumnas.setAttribute(
        "aria-expanded",
        String(!listaColumnas.hidden),
      );
    });
    selectorColumnas.addEventListener("keydown", (evento) => {
      if (evento.key === "Escape" && !listaColumnas.hidden) {
        cerrarListaColumnas();
        botonColumnas.focus();
      }
    });
    document.addEventListener("click", (evento) => {
      if (
        evento.target instanceof Node &&
        !selectorColumnas.contains(evento.target)
      ) {
        cerrarListaColumnas();
      }
    });
    actualizarCantidadColumnas();
    selectorColumnas.append(botonColumnas, listaColumnas);

    const acciones = document.createElement("div");
    acciones.className = "mt-4 flex flex-wrap items-center justify-between gap-3";
    const estado = document.createElement("p");
    estado.className = "text-sm text-slate-500";
    estado.setAttribute("aria-live", "polite");
    estado.id = `${configuracion.prefijo}-estado`;
    const descargar = document.createElement("button");
    descargar.type = "button";
    descargar.textContent = "Descargar Excel";
    descargar.className =
      "rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800";
    descargar.addEventListener("click", () => {
      try {
        this.descargarExcel();
      } catch (error: unknown) {
        const mensaje = error instanceof Error ? error.message : String(error);
        console.error(`No se pudo exportar el reporte de ${configuracion.nombreModulo}: ${mensaje}`);
        window.alert(`No se pudo descargar el Excel: ${mensaje}`);
      }
    });
    acciones.append(estado, descargar);
    contenedor.append(filtros, selectorColumnas, acciones);
    this.desde.addEventListener("input", () => this.renderizar());
    this.hasta.addEventListener("input", () => this.renderizar());
    this.busqueda.addEventListener("input", () => this.renderizar());
    this.renderizar();
  }

  public establecerFilas(filas: readonly FilaReporteModulo[]): void {
    this.filas = filas;
    this.renderizar();
  }

  private crearCampoFecha(
    padre: HTMLElement,
    titulo: string,
    id: string,
  ): HTMLInputElement {
    const input = document.createElement("input");
    input.id = id;
    input.type = "date";
    input.className =
      "mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm";
    input.setAttribute("aria-label", titulo);
    padre.append(this.crearEtiqueta(titulo, input));
    return input;
  }

  private crearEtiqueta(titulo: string, campo: HTMLElement): HTMLLabelElement {
    const etiqueta = document.createElement("label");
    etiqueta.className = "block text-sm font-medium text-slate-700";
    etiqueta.append(document.createTextNode(titulo), campo);
    return etiqueta;
  }

  private renderizar(): void {
    const columnas = this.configuracion.columnas.filter((columna) =>
      this.columnasSeleccionadas.has(columna.clave),
    );
    const fechaDesde = this.desde.value;
    const fechaHasta = this.hasta.value;
    if (fechaDesde && fechaHasta && fechaDesde > fechaHasta) {
      this.desde.setCustomValidity("La fecha inicial no puede superar la fecha final.");
      this.desde.reportValidity();
      return;
    }
    this.desde.setCustomValidity("");
    const termino = this.busqueda.value.trim().toLocaleLowerCase("es");
    const filtradas = this.filas.filter((fila) => {
      if (fechaDesde && (!fila.fecha || fila.fecha < fechaDesde)) return false;
      if (fechaHasta && (!fila.fecha || fila.fecha > fechaHasta)) return false;
      return termino.length === 0 ||
        fila.textoBusqueda.toLocaleLowerCase("es").includes(termino);
    });

    const filaEncabezado = document.createElement("tr");
    filaEncabezado.className = "bg-slate-50";
    for (const columna of columnas) {
      const celda = document.createElement("th");
      celda.scope = "col";
      celda.className =
        "whitespace-nowrap px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500";
      celda.textContent = columna.titulo;
      filaEncabezado.append(celda);
    }
    this.encabezado.replaceChildren(filaEncabezado);

    const filas = document.createDocumentFragment();
    for (const registro of filtradas) {
      const fila = document.createElement("tr");
      fila.className = "border-b border-slate-100 last:border-0";
      for (const columna of columnas) {
        const celda = document.createElement("td");
        celda.className = "whitespace-nowrap px-4 py-3 text-sm text-slate-700";
        celda.textContent = String(registro.valores[columna.clave] ?? "");
        fila.append(celda);
      }
      filas.append(fila);
    }
    if (filtradas.length === 0) {
      const fila = document.createElement("tr");
      const celda = document.createElement("td");
      celda.colSpan = Math.max(1, columnas.length);
      celda.className = "px-4 py-8 text-center text-sm text-slate-500";
      celda.textContent = "No hay registros que coincidan con los filtros.";
      fila.append(celda);
      filas.append(fila);
    }
    this.cuerpo.replaceChildren(filas);
    const estado = document.getElementById(`${this.configuracion.prefijo}-estado`);
    if (estado !== null) {
      estado.textContent = `${filtradas.length} de ${this.filas.length} registros`;
    }
  }

  private descargarExcel(): void {
    const columnas = this.configuracion.columnas.filter((columna) =>
      this.columnasSeleccionadas.has(columna.clave),
    );
    if (columnas.length === 0) {
      throw new Error("Seleccione al menos una columna para exportar.");
    }
    const desde = this.desde.value;
    const hasta = this.hasta.value;
    if (desde && hasta && desde > hasta) {
      throw new Error("La fecha inicial no puede superar la fecha final.");
    }
    const termino = this.busqueda.value.trim().toLocaleLowerCase("es");
    const filas = this.filas.filter((fila) => {
      if (desde && (!fila.fecha || fila.fecha < desde)) return false;
      if (hasta && (!fila.fecha || fila.fecha > hasta)) return false;
      return termino.length === 0 ||
        fila.textoBusqueda.toLocaleLowerCase("es").includes(termino);
    });
    const generado = new Intl.DateTimeFormat("es-VE", {
      dateStyle: "short",
      timeStyle: "short",
    }).format(new Date());
    const periodo = desde || hasta
      ? `Período: ${desde || "inicio"} a ${hasta || "actualidad"}`
      : "Período: todos los registros";
    const texto = this.busqueda.value.trim();
    descargarExcelInstitucional({
      titulo: "JEFATURA CIVIL",
      subtitulo: `REPORTE DETALLADO - ${this.configuracion.nombreModulo.toLocaleUpperCase("es")}`,
      metadatos: `${periodo} | Filtro: ${texto || "ninguno"} | Registros: ${filas.length} | Generado: ${generado}`,
      encabezados: columnas.map((columna) => columna.titulo),
      filas: filas.map((fila) =>
        columnas.map((columna) => fila.valores[columna.clave] ?? ""),
      ),
      nombreArchivo: `reporte-${this.configuracion.prefijo}.xlsx`,
      nombreHoja: "Reporte detallado",
    });
  }

  private exigirElemento<T extends HTMLElement>(
    id: string,
    tipo: { new (): T },
  ): T {
    const elemento = document.getElementById(id);
    if (!(elemento instanceof tipo)) {
      throw new Error(`No se encontró el elemento "${id}".`);
    }
    return elemento;
  }
}
