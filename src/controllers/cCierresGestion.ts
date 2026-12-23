import {
  ejecutarCierreTrimestral,
  obtenerCierresGestion,
  obtenerEstadoEstampillas,
  obtenerRegistrosCierre,
  obtenerRegistros,
  obtenerReporteAnual,
} from "../services/api.js";
import {
  descargarExcelInstitucional,
  descargarLibroExcelInstitucional,
  type HojaDatosExcelInstitucional,
  type ValorReporte,
} from "../services/reporteModuloExcel.js";

type DatosTotales = Record<string, unknown>;

interface CierreGestion {
  anio: number;
  trimestre: number;
  nombrePeriodo: string;
  fechaCierre: string;
  cerradoPor: string;
  totales: DatosTotales;
}

interface RegistrosCierreHistorico {
  anio: number;
  trimestre: number;
  nombrePeriodo: string;
  atenciones: Record<string, unknown>[];
  bienes: Record<string, unknown>[];
  empleados: Record<string, unknown>[];
  asistencias: Record<string, unknown>[];
  estampillas: Record<string, unknown>[];
}

interface RegistroVistaHistorica {
  fecha: string;
  fechaExcel: string;
  valores: Readonly<Record<string, string>>;
}

interface IndicadorAnual {
  etiqueta: string;
  ruta: readonly [string, string];
}

const TRIMESTRES = [
  "I Trimestre: Ene-Mar",
  "II Trimestre: Abr-Jun",
  "III Trimestre: Jul-Sep",
  "IV Trimestre: Oct-Dic",
] as const;

const INDICADORES: readonly IndicadorAnual[] = [
  { etiqueta: "Atenciones al ciudadano", ruta: ["atenciones", "ciudadanos"] },
  {
    etiqueta: "Actividades institucionales",
    ruta: ["atenciones", "actividadesInstitucionales"],
  },
  { etiqueta: "Personas atendidas", ruta: ["atenciones", "personasAtendidas"] },
  { etiqueta: "Bienes registrados", ruta: ["bienes", "total"] },
  { etiqueta: "Mobiliario", ruta: ["bienes", "mobiliario"] },
  { etiqueta: "Equipos tecnológicos", ruta: ["bienes", "tecnologico"] },
  { etiqueta: "Empleados", ruta: ["empleados", "total"] },
  { etiqueta: "Empleados con hijos", ruta: ["empleados", "conHijos"] },
  { etiqueta: "Hijos del personal", ruta: ["empleados", "totalHijos"] },
  { etiqueta: "Días con asistencia registrada", ruta: ["empleados", "diasConAsistencia"] },
  { etiqueta: "Asistencias", ruta: ["empleados", "asistencias"] },
  { etiqueta: "Inasistencias", ruta: ["empleados", "inasistencias"] },
  { etiqueta: "Exclusiones justificadas (permiso, reposo o vacaciones)", ruta: ["empleados", "excluidos"] },
  { etiqueta: "Ventas de estampillas", ruta: ["estampillas", "ventas"] },
  { etiqueta: "Unidades de estampillas vendidas", ruta: ["estampillas", "unidadesVendidas"] },
  { etiqueta: "Ingresos por estampillas (Bs.)", ruta: ["estampillas", "ingresos"] },
  { etiqueta: "Estampillas tipo 1 vendidas", ruta: ["estampillas", "tipo1"] },
  { etiqueta: "Estampillas tipo 2 vendidas", ruta: ["estampillas", "tipo2"] },
];

function esObjeto(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function leerCierre(value: unknown): CierreGestion {
  if (
    !esObjeto(value) ||
    typeof value.anio !== "number" ||
    typeof value.trimestre !== "number" ||
    typeof value.nombrePeriodo !== "string" ||
    typeof value.fechaCierre !== "string" ||
    typeof value.cerradoPor !== "string" ||
    !esObjeto(value.totales)
  ) {
    throw new Error("La API devolvió un cierre de gestión con formato inválido.");
  }
  return {
    anio: value.anio,
    trimestre: value.trimestre,
    nombrePeriodo: value.nombrePeriodo,
    fechaCierre: value.fechaCierre,
    cerradoPor: value.cerradoPor,
    totales: value.totales,
  };
}

function obtenerNumero(totales: DatosTotales, ruta: readonly [string, string]): number {
  const modulo = totales[ruta[0]];
  if (!esObjeto(modulo)) return 0;
  const valor = modulo[ruta[1]];
  return typeof valor === "number" && Number.isFinite(valor) ? valor : 0;
}

function aplanarTotales(
  valor: DatosTotales,
  prefijo = "",
): Array<[string, string | number]> {
  const entradas: Array<[string, string | number]> = [];
  for (const [clave, contenido] of Object.entries(valor)) {
    const nombre = prefijo.length > 0 ? `${prefijo} - ${clave}` : clave;
    if (typeof contenido === "number" || typeof contenido === "string") {
      entradas.push([nombre, contenido]);
    } else if (esObjeto(contenido)) {
      entradas.push(...aplanarTotales(contenido, nombre));
    }
  }
  return entradas;
}

function leerListaRegistros(value: unknown, nombre: string): Record<string, unknown>[] {
  if (!Array.isArray(value)) {
    throw new Error(`La API devolvió la lista de ${nombre} con formato inválido.`);
  }
  return value.map((registro) => {
    if (!esObjeto(registro)) {
      throw new Error(`La API devolvió un registro de ${nombre} con formato inválido.`);
    }
    return registro;
  });
}

function leerRegistrosCierreHistorico(value: unknown): RegistrosCierreHistorico {
  if (
    !esObjeto(value) ||
    typeof value.anio !== "number" ||
    typeof value.trimestre !== "number" ||
    typeof value.nombrePeriodo !== "string"
  ) {
    throw new Error("La API devolvió los registros históricos con formato inválido.");
  }
  return {
    anio: value.anio,
    trimestre: value.trimestre,
    nombrePeriodo: value.nombrePeriodo,
    atenciones: leerListaRegistros(value.atenciones, "atenciones"),
    bienes: leerListaRegistros(value.bienes, "bienes"),
    empleados: leerListaRegistros(value.empleados, "empleados"),
    asistencias: leerListaRegistros(value.asistencias, "asistencias"),
    estampillas: leerListaRegistros(value.estampillas, "estampillas"),
  };
}

const ETIQUETAS_CAMPOS: Readonly<Record<string, string>> = {
  tipoRegistro: "Tipo de registro",
  tipoBien: "Tipo de bien",
  tipoEstampilla: "Tipo de estampilla",
  cedula: "Cédula",
  nombre: "Nombre",
  nombreCompleto: "Nombre completo",
  fecha: "Fecha",
  cantidadAsistentes: "Asistentes",
  estadoFisico: "Estado físico",
  funcionarioAsignado: "Funcionario asignado",
  tipoMobiliario: "Tipo de mobiliario",
  tipoEquipo: "Tipo de equipo",
  numeroSerie: "Número de serie",
  precioUnitario: "Precio unitario",
  tallaCamisa: "Talla de camisa",
  tallaPantalon: "Talla de pantalón",
  tallaCalzado: "Talla de calzado",
  condicionLaboral: "Condición laboral",
  tieneHijos: "Tiene hijos",
  resolucionNombramiento: "Resolución de nombramiento",
  areaAsignada: "Área asignada",
  especialidadDigital: "Especialidad digital",
  zonaLimpieza: "Zona de limpieza",
  rutaAsignada: "Ruta asignada",
  oficioTecnico: "Oficio técnico",
  turnoGuardia: "Turno de guardia",
  tareaAsignada: "Tarea asignada",
  totalAsistencias: "Asistencias",
  totalInasistencias: "Inasistencias",
  totalExcluidos: "Personal excluido",
  registradoPor: "Registrado por",
  estatus: "Estatus",
  presente: "Presente",
};

function etiquetaCampo(clave: string): string {
  const conocida = ETIQUETAS_CAMPOS[clave];
  if (conocida !== undefined) return conocida;
  return clave
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/^./, (letra) => letra.toLocaleUpperCase("es"));
}

function formatearValorRegistro(valor: unknown): string {
  if (valor === null || valor === undefined) return "";
  if (typeof valor === "string" || typeof valor === "number") return String(valor);
  if (typeof valor === "boolean") return valor ? "Sí" : "No";
  if (Array.isArray(valor)) {
    return valor.map(formatearValorRegistro).filter(Boolean).join("; ");
  }
  if (esObjeto(valor)) {
    return Object.entries(valor)
      .map(([clave, contenido]) => `${etiquetaCampo(clave)}: ${formatearValorRegistro(contenido)}`)
      .filter((entrada) => !entrada.endsWith(": "))
      .join(" | ");
  }
  return "";
}

function normalizarRegistroHistorico(
  registro: Record<string, unknown>,
): RegistroVistaHistorica {
  const fechaValor =
    typeof registro.fecha === "string"
      ? registro.fecha
      : typeof registro.createdAt === "string"
        ? registro.createdAt
        : "";
  const fechaExcel = fechaValor;
  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(fechaValor)
    ? fechaValor
    : Number.isNaN(Date.parse(fechaValor))
      ? fechaValor || "Sin fecha"
      : new Intl.DateTimeFormat("es-VE", {
          dateStyle: "short",
          timeStyle: "short",
        }).format(new Date(fechaValor));
  const valores: Record<string, string> = {};
  for (const [clave, valor] of Object.entries(registro)) {
    if (
      ["_id", "__v", "createdAt", "updatedAt", "cerrado", "fecha"].includes(clave)
    ) {
      continue;
    }
    valores[etiquetaCampo(clave)] = formatearValorRegistro(valor);
  }
  return { fecha, fechaExcel, valores };
}

export class CCierresGestion {
  private readonly formulario = this.exigirElemento("form-cierre-trimestral", HTMLFormElement);
  private readonly anioCierre = this.exigirElemento("anio-cierre", HTMLSelectElement);
  private readonly trimestre = this.exigirElemento(
    "trimestre-cierre",
    HTMLSelectElement,
  );
  private readonly responsable = this.exigirElemento(
    "responsable-cierre",
    HTMLInputElement,
  );
  private readonly anioAnual = this.exigirElemento("anio-reporte-anual", HTMLSelectElement);
  private cierres: CierreGestion[] = [];
  private trimestresAnuales: Array<CierreGestion | null> = [];
  private registrosHistoricos: RegistrosCierreHistorico | null = null;

  public iniciar(): void {
    this.inicializarAnios();
    this.enlazarPestanas();
    this.trimestre.replaceChildren(
      ...TRIMESTRES.map((nombre, indice) => {
        const opcion = document.createElement("option");
        opcion.value = String(indice + 1);
        opcion.textContent = nombre;
        return opcion;
      }),
    );
    this.formulario.addEventListener("submit", (event) => {
      event.preventDefault();
      void this.cerrarTrimestre().catch((error: unknown) =>
        this.mostrarError(error),
      );
    });
    this.anioAnual.addEventListener("change", () => {
      void this.cargarReporteAnual().catch((error: unknown) =>
        this.mostrarError(error),
      );
    });
    this.exigirElemento("boton-descargar-anual", HTMLButtonElement).addEventListener(
      "click",
      () => {
        try {
          this.descargarInformeAnual();
        } catch (error: unknown) {
          this.mostrarError(error);
        }
      },
    );
    this.exigirElemento(
      "boton-cerrar-detalle-historico",
      HTMLButtonElement,
    ).addEventListener("click", () => this.cerrarDetalleHistorico());
    this.exigirElemento(
      "boton-descargar-registros-historicos",
      HTMLButtonElement,
    ).addEventListener("click", () => {
      try {
        this.descargarRegistrosHistoricos();
      } catch (error: unknown) {
        this.mostrarError(error);
      }
    });
    void this.actualizarTodo().catch((error: unknown) => this.mostrarError(error));
  }

  private enlazarPestanas(): void {
    const pestanas = [
      ["boton-pestana-panel-general", "seccion-panel-general"],
      ["boton-pestana-cierres", "seccion-cierres"],
      ["boton-pestana-usuarios", "seccion-administracion-usuarios"],
    ] as const;
    for (const [botonId, seccionId] of pestanas) {
      this.exigirElemento(botonId, HTMLButtonElement).addEventListener(
        "click",
        () => {
          for (const [otroBotonId, otraSeccionId] of pestanas) {
            const visible = otraSeccionId === seccionId;
            const seccion = this.exigirElemento(otraSeccionId, HTMLElement);
            const boton = this.exigirElemento(otroBotonId, HTMLButtonElement);
            seccion.hidden = !visible;
            seccion.classList.toggle("hidden", !visible);
            boton.setAttribute("aria-selected", String(visible));
            boton.className = visible
              ? "rounded-md border border-blue-100 bg-blue-50 px-3 py-2 text-sm font-medium text-blue-800"
              : "rounded-md px-3 py-2 text-sm font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800";
          }
        },
      );
    }
  }

  private inicializarAnios(): void {
    const actual = new Date().getFullYear();
    const anios = Array.from({ length: 11 }, (_, indice) => actual - 5 + indice);
    for (const selector of [this.anioCierre, this.anioAnual]) {
      selector.replaceChildren(
        ...anios.map((anio) => {
          const opcion = document.createElement("option");
          opcion.value = String(anio);
          opcion.textContent = String(anio);
          return opcion;
        }),
      );
      selector.value = String(actual);
    }
  }

  private async actualizarTodo(): Promise<void> {
    await Promise.all([
      this.cargarContadoresActivos(),
      this.cargarHistorial(),
      this.cargarReporteAnual(),
    ]);
  }

  private async cargarContadoresActivos(): Promise<void> {
    const [atenciones, bienes, empleados, estadoEstampillas] = await Promise.all([
      obtenerRegistros("atenciones"),
      obtenerRegistros("bienes"),
      obtenerRegistros("empleados"),
      obtenerEstadoEstampillas(),
    ]);
    if (!esObjeto(estadoEstampillas) || !Array.isArray(estadoEstampillas.ventas)) {
      throw new Error("La API devolvió el historial de estampillas con formato inválido.");
    }
    const tarjetas: Array<[string, number]> = [
      ["Atenciones activas", atenciones.length],
      ["Bienes activos", bienes.length],
      ["Empleados activos", empleados.length],
      ["Ventas de estampillas activas", estadoEstampillas.ventas.length],
    ];
    const contenedor = this.exigirElemento("contadores-activos-cierre", HTMLDivElement);
    contenedor.replaceChildren(
      ...tarjetas.map(([etiqueta, total]) => {
        const tarjeta = document.createElement("article");
        tarjeta.className = "rounded-lg bg-blue-50 p-4";
        const nombre = document.createElement("p");
        nombre.className = "text-sm font-medium text-blue-900";
        nombre.textContent = etiqueta;
        const valor = document.createElement("p");
        valor.className = "mt-2 text-2xl font-semibold text-blue-950";
        valor.textContent = String(total);
        tarjeta.append(nombre, valor);
        return tarjeta;
      }),
    );
  }

  private async cargarHistorial(): Promise<void> {
    const respuesta = await obtenerCierresGestion();
    this.cierres = respuesta.map(leerCierre);
    this.agregarAniosDelHistorial();
    const cuerpo = this.exigirElemento("tabla-historial-cierres", HTMLTableSectionElement);
    const filas = document.createDocumentFragment();
    for (const cierre of this.cierres) {
      const fila = document.createElement("tr");
      fila.className = "border-b border-slate-100";
      const fecha = new Date(cierre.fechaCierre);
      const datos: Array<string | HTMLElement> = [
        cierre.nombrePeriodo,
        new Intl.DateTimeFormat("es-VE", { dateStyle: "short" }).format(fecha),
        cierre.cerradoPor,
        String(obtenerNumero(cierre.totales, ["atenciones", "registros"])),
      ];
      for (const dato of datos) {
        const celda = document.createElement("td");
        celda.className = "px-4 py-3 text-sm text-slate-700";
        if (typeof dato === "string") celda.textContent = dato;
        else celda.append(dato);
        fila.append(celda);
      }
      const celdaAcciones = document.createElement("td");
      celdaAcciones.className = "px-4 py-3 text-sm";
      const acciones = document.createElement("div");
      acciones.className = "flex flex-col items-start gap-2";
      const consultar = document.createElement("button");
      consultar.type = "button";
      consultar.className = "font-semibold text-blue-800 hover:text-blue-950";
      consultar.textContent = "Consultar registros";
      consultar.addEventListener("click", () => {
        void this.consultarCierreHistorico(cierre).catch((error: unknown) =>
          this.mostrarError(error),
        );
      });
      const descargarActa = document.createElement("button");
      descargarActa.type = "button";
      descargarActa.className = "text-slate-600 underline decoration-slate-300 underline-offset-2 hover:text-blue-800";
      descargarActa.textContent = "Descargar acta Excel";
      descargarActa.addEventListener("click", () => {
        try {
          this.descargarCierre(cierre);
        } catch (error: unknown) {
          this.mostrarError(error);
        }
      });
      acciones.append(consultar, descargarActa);
      celdaAcciones.append(acciones);
      fila.append(celdaAcciones);
      filas.append(fila);
    }
    if (this.cierres.length === 0) {
      const fila = document.createElement("tr");
      const celda = document.createElement("td");
      celda.colSpan = 5;
      celda.className = "px-4 py-8 text-center text-sm text-slate-500";
      celda.textContent = "No hay cierres guardados.";
      fila.append(celda);
      filas.append(fila);
    }
    cuerpo.replaceChildren(filas);
  }

  private async consultarCierreHistorico(cierre: CierreGestion): Promise<void> {
    const seccion = this.exigirElemento("detalle-cierre-historico", HTMLElement);
    const contenido = this.exigirElemento(
      "contenido-detalle-cierre-historico",
      HTMLDivElement,
    );
    const botonDescarga = this.exigirElemento(
      "boton-descargar-registros-historicos",
      HTMLButtonElement,
    );
    this.registrosHistoricos = null;
    botonDescarga.disabled = true;
    contenido.replaceChildren();
    this.exigirElemento(
      "subtitulo-detalle-cierre-historico",
      HTMLParagraphElement,
    ).textContent = cierre.nombrePeriodo;
    this.exigirElemento(
      "estado-detalle-cierre-historico",
      HTMLParagraphElement,
    ).textContent = "Cargando los registros archivados...";
    seccion.hidden = false;
    seccion.classList.remove("hidden");

    const historico = leerRegistrosCierreHistorico(
      await obtenerRegistrosCierre(cierre.anio, cierre.trimestre),
    );
    if (
      historico.anio !== cierre.anio ||
      historico.trimestre !== cierre.trimestre
    ) {
      throw new Error("Los registros recuperados no corresponden al cierre seleccionado.");
    }
    this.registrosHistoricos = historico;
    botonDescarga.disabled = false;
    const total =
      historico.atenciones.length +
      historico.bienes.length +
      historico.empleados.length +
      historico.asistencias.length +
      historico.estampillas.length;
    this.exigirElemento(
      "estado-detalle-cierre-historico",
      HTMLParagraphElement,
    ).textContent = `${total} registros archivados. Consulta de solo lectura.`;
    this.renderizarRegistrosHistoricos(historico);
    seccion.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  private renderizarRegistrosHistoricos(
    historico: RegistrosCierreHistorico,
  ): void {
    const contenido = this.exigirElemento(
      "contenido-detalle-cierre-historico",
      HTMLDivElement,
    );
    const modulos = [
      ["Atención al Ciudadano", historico.atenciones],
      ["Control de Bienes", historico.bienes],
      ["Empleados", historico.empleados],
      ["Asistencia del personal", historico.asistencias],
      ["Control de Estampillas", historico.estampillas],
    ] as const;
    const secciones = modulos.map(([nombre, registros]) => {
      const seccion = document.createElement("section");
      seccion.className = "overflow-hidden rounded-lg border border-slate-200";
      const encabezado = document.createElement("div");
      encabezado.className = "border-b border-slate-200 bg-slate-50 px-4 py-3";
      const titulo = document.createElement("h4");
      titulo.className = "font-semibold text-slate-800";
      titulo.textContent = nombre;
      const cantidad = document.createElement("p");
      cantidad.className = "mt-1 text-xs text-slate-500";
      cantidad.textContent = `${registros.length} registros`;
      encabezado.append(titulo, cantidad);
      seccion.append(encabezado);

      const filasNormalizadas = registros.map(normalizarRegistroHistorico);
      const columnas = Array.from(
        new Set(filasNormalizadas.flatMap((registro) => Object.keys(registro.valores))),
      );
      const contenedorTabla = document.createElement("div");
      contenedorTabla.className = "max-h-[28rem] overflow-auto";
      const tabla = document.createElement("table");
      tabla.className = "min-w-full divide-y divide-slate-200 text-left";
      const thead = document.createElement("thead");
      thead.className = "sticky top-0 bg-white";
      const filaTitulos = document.createElement("tr");
      for (const etiqueta of ["Fecha de registro", ...columnas]) {
        const celda = document.createElement("th");
        celda.scope = "col";
        celda.className =
          "whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500";
        celda.textContent = etiqueta;
        filaTitulos.append(celda);
      }
      thead.append(filaTitulos);

      const cuerpo = document.createElement("tbody");
      cuerpo.className = "divide-y divide-slate-100";
      if (filasNormalizadas.length === 0) {
        const filaVacia = document.createElement("tr");
        const mensaje = document.createElement("td");
        mensaje.colSpan = Math.max(1, columnas.length + 1);
        mensaje.className = "px-4 py-8 text-center text-sm text-slate-500";
        mensaje.textContent = "No hay registros cerrados de este módulo en el período.";
        filaVacia.append(mensaje);
        cuerpo.append(filaVacia);
      } else {
        for (const registro of filasNormalizadas) {
          const fila = document.createElement("tr");
          const fecha = document.createElement("td");
          fecha.className = "whitespace-nowrap px-4 py-3 text-sm text-slate-600";
          fecha.textContent = registro.fecha;
          fila.append(fecha);
          for (const columna of columnas) {
            const celda = document.createElement("td");
            celda.className = "px-4 py-3 text-sm text-slate-700";
            celda.textContent = registro.valores[columna] ?? "";
            fila.append(celda);
          }
          cuerpo.append(fila);
        }
      }
      tabla.append(thead, cuerpo);
      contenedorTabla.append(tabla);
      seccion.append(contenedorTabla);
      return seccion;
    });
    contenido.replaceChildren(...secciones);
  }

  private descargarRegistrosHistoricos(): void {
    const historico = this.registrosHistoricos;
    if (historico === null) {
      throw new Error("Primero consulte un trimestre del historial.");
    }
    const modulos = [
      {
        nombreHoja: "Atención al Ciudadano",
        nombre: "ATENCIÓN AL CIUDADANO",
        registros: historico.atenciones,
      },
      {
        nombreHoja: "Control de Bienes",
        nombre: "CONTROL DE BIENES",
        registros: historico.bienes,
      },
      {
        nombreHoja: "Empleados",
        nombre: "EMPLEADOS",
        registros: historico.empleados,
      },
      {
        nombreHoja: "Asistencia",
        nombre: "ASISTENCIA DEL PERSONAL",
        registros: historico.asistencias,
      },
      {
        nombreHoja: "Estampillas",
        nombre: "CONTROL DE ESTAMPILLAS",
        registros: historico.estampillas,
      },
    ] as const;
    const hojas: HojaDatosExcelInstitucional[] = modulos.map((modulo) => {
      const registros = modulo.registros.map(normalizarRegistroHistorico);
      const columnas = Array.from(
        new Set(registros.flatMap((registro) => Object.keys(registro.valores))),
      );
      return {
        nombreHoja: modulo.nombreHoja,
        subtitulo: `REGISTROS HISTÓRICOS - ${modulo.nombre} - ${historico.nombrePeriodo.toLocaleUpperCase("es")}`,
        encabezados: ["Fecha de registro", ...columnas],
        filas: registros.map((registro) => [
          registro.fechaExcel,
          ...columnas.map((columna) => registro.valores[columna] ?? ""),
        ]),
      };
    });
    const cierre = this.cierres.find(
      (item) =>
        item.anio === historico.anio && item.trimestre === historico.trimestre,
    );
    const fechaCierre =
      cierre === undefined
        ? ""
        : new Intl.DateTimeFormat("es-VE", {
            dateStyle: "short",
            timeStyle: "short",
          }).format(new Date(cierre.fechaCierre));
    descargarLibroExcelInstitucional({
      titulo: "JEFATURA CIVIL",
      metadatos: `Consulta histórica de solo lectura | ${historico.nombrePeriodo} | Cerrado por: ${cierre?.cerradoPor ?? "No disponible"} | Fecha de cierre: ${fechaCierre}`,
      hojas,
      nombreArchivo: `registros-historicos-${historico.anio}-T${historico.trimestre}.xlsx`,
    });
  }

  private cerrarDetalleHistorico(): void {
    const seccion = this.exigirElemento("detalle-cierre-historico", HTMLElement);
    seccion.hidden = true;
    seccion.classList.add("hidden");
    this.registrosHistoricos = null;
    this.exigirElemento(
      "contenido-detalle-cierre-historico",
      HTMLDivElement,
    ).replaceChildren();
    this.exigirElemento(
      "boton-descargar-registros-historicos",
      HTMLButtonElement,
    ).disabled = true;
  }

  private agregarAniosDelHistorial(): void {
    const selectores = [this.anioCierre, this.anioAnual];
    const seleccionados = selectores.map((selector) => selector.value);
    const anios = new Set(
      selectores.flatMap((selector) =>
        Array.from(selector.options, (opcion) => Number(opcion.value)),
      ),
    );
    for (const cierre of this.cierres) anios.add(cierre.anio);
    const opciones = Array.from(anios)
      .sort((a, b) => b - a)
      .map((anio) => {
        const opcion = document.createElement("option");
        opcion.value = String(anio);
        opcion.textContent = String(anio);
        return opcion;
      });
    selectores.forEach((selector, indice) => {
      selector.replaceChildren(...opciones.map((opcion) => opcion.cloneNode(true)));
      if (anios.has(Number(seleccionados[indice]))) {
        selector.value = seleccionados[indice];
      }
    });
  }

  private async cargarReporteAnual(): Promise<void> {
    const anio = Number(this.anioAnual.value);
    const respuesta = await obtenerReporteAnual(anio);
    if (!esObjeto(respuesta) || !Array.isArray(respuesta.trimestres)) {
      throw new Error("La API devolvió el reporte anual con formato inválido.");
    }
    const trimestres = respuesta.trimestres.map((cierre) =>
      cierre === null ? null : leerCierre(cierre),
    );
    this.trimestresAnuales = trimestres;
    const cuerpo = this.exigirElemento("tabla-reporte-anual", HTMLTableSectionElement);
    const filas = document.createDocumentFragment();
    for (const indicador of INDICADORES) {
      const fila = document.createElement("tr");
      fila.className = "border-b border-slate-100";
      const nombre = document.createElement("th");
      nombre.scope = "row";
      nombre.className = "px-4 py-3 text-left text-sm font-medium text-slate-700";
      nombre.textContent = indicador.etiqueta;
      fila.append(nombre);
      let total = 0;
      for (const cierre of trimestres) {
        const valor = cierre === null ? null : obtenerNumero(cierre.totales, indicador.ruta);
        if (valor !== null) total += valor;
        const celda = document.createElement("td");
        celda.className = "whitespace-nowrap px-4 py-3 text-right text-sm text-slate-700";
        celda.textContent = valor === null
          ? "—"
          : indicador.ruta[1] === "ingresos"
            ? new Intl.NumberFormat("es-VE", { minimumFractionDigits: 2 }).format(valor)
            : String(valor);
        fila.append(celda);
      }
      const totalCelda = document.createElement("td");
      totalCelda.className = "whitespace-nowrap px-4 py-3 text-right text-sm font-semibold text-slate-900";
      totalCelda.textContent = indicador.ruta[1] === "ingresos"
        ? new Intl.NumberFormat("es-VE", { minimumFractionDigits: 2 }).format(total)
        : String(total);
      fila.append(totalCelda);
      filas.append(fila);
    }
    cuerpo.replaceChildren(filas);
    this.exigirElemento("estado-reporte-anual", HTMLParagraphElement).textContent =
      `Informe anual ${anio}: ${trimestres.filter((cierre) => cierre !== null).length} de 4 trimestres cerrados.`;
  }

  private async cerrarTrimestre(): Promise<void> {
    const anio = Number(this.anioCierre.value);
    const trimestre = Number(this.trimestre.value);
    const cerradoPor = this.responsable.value.trim();
    if (!cerradoPor) {
      throw new Error("Indique el nombre de la persona responsable del cierre.");
    }
    const nombrePeriodo = `${["I", "II", "III", "IV"][trimestre - 1]} Trimestre ${anio}`;
    if (
      !window.confirm(
        `¿Confirma ejecutar el cierre del ${nombrePeriodo}? Los registros de ese período quedarán archivados y saldrán de los contadores activos.`,
      )
    ) {
      return;
    }
    await ejecutarCierreTrimestral({ anio, trimestre, cerradoPor });
    this.formulario.reset();
    this.inicializarAnios();
    this.trimestre.value = String(trimestre);
    this.exigirElemento("estado-cierre", HTMLParagraphElement).textContent =
      `Cierre del ${nombrePeriodo} guardado correctamente.`;
    await this.actualizarTodo();
  }

  private descargarCierre(cierre: CierreGestion): void {
    const fecha = new Intl.DateTimeFormat("es-VE", {
      dateStyle: "short",
      timeStyle: "short",
    }).format(new Date(cierre.fechaCierre));
    descargarExcelInstitucional({
      titulo: "JEFATURA CIVIL",
      subtitulo: `ACTA DE CIERRE - ${cierre.nombrePeriodo.toLocaleUpperCase("es")}`,
      metadatos: `Cerrado por: ${cierre.cerradoPor} | Fecha de cierre: ${fecha}`,
      encabezados: ["Indicador", "Total"],
      filas: aplanarTotales(cierre.totales),
      nombreArchivo: `cierre-${cierre.anio}-T${cierre.trimestre}.xlsx`,
      nombreHoja: "Cierre trimestral",
    });
  }

  private descargarInformeAnual(): void {
    const encabezados = [
      "Indicador",
      ...TRIMESTRES.map((nombre) => nombre.split(":")[0]),
      "Total anual",
    ];
    const filas: Array<Array<string | number>> = [];
    for (const indicador of INDICADORES) {
      const trimestrales = this.trimestresAnuales.map((cierre) =>
        cierre === null ? 0 : obtenerNumero(cierre.totales, indicador.ruta),
      );
      filas.push([
        indicador.etiqueta,
        ...this.trimestresAnuales.map((cierre, indice) =>
          cierre === null ? "—" : trimestrales[indice],
        ),
        trimestrales.reduce((total, valor) => total + valor, 0),
      ]);
    }
    const trimestresCerrados = this.trimestresAnuales.filter(
      (cierre) => cierre !== null,
    ).length;
    const generado = new Intl.DateTimeFormat("es-VE", {
      dateStyle: "short",
      timeStyle: "short",
    }).format(new Date());
    descargarExcelInstitucional({
      titulo: "JEFATURA CIVIL",
      subtitulo: `INFORME ANUAL OFICIAL - ${this.anioAnual.value}`,
      metadatos: `${trimestresCerrados} de 4 trimestres cerrados | Generado: ${generado}`,
      encabezados,
      filas,
      nombreArchivo: `informe-anual-jefatura-civil-${this.anioAnual.value}.xlsx`,
      nombreHoja: "Informe anual",
    });
  }

  private mostrarError(error: unknown): void {
    const mensaje = error instanceof Error ? error.message : String(error);
    console.error(`Error en rendición de cuentas: ${mensaje}`);
    this.exigirElemento("estado-cierre", HTMLParagraphElement).textContent =
      `No se pudo completar la operación: ${mensaje}`;
    const estadoDetalle = this.exigirElemento(
      "estado-detalle-cierre-historico",
      HTMLParagraphElement,
    );
    if (!this.exigirElemento("detalle-cierre-historico", HTMLElement).hidden) {
      estadoDetalle.textContent = `No se pudieron cargar los registros del trimestre: ${mensaje}`;
    }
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
