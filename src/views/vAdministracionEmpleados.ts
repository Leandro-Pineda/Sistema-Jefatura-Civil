import type {
  AsistenciaDiaria,
  EmpleadoAdministracion,
  EstadoAsistenciaDiaria,
} from "../models/empleados/tiposEmpleados.js";

interface ManejadoresAdministracion {
  enviarFormularioEmpleado(formulario: HTMLFormElement): void;
  registrarPermiso(formulario: HTMLFormElement): void;
  alternarAsistencia(mostrar: boolean): void;
  cambiarFechaAsistencia(fecha: string): void;
  guardarAsistencia(formulario: HTMLFormElement): void;
  marcarTodosPresentes(presente: boolean): void;
  consultarReporte(formulario: HTMLFormElement): void;
}

export class VAdministracionEmpleados {
  private readonly lista = this.exigirElemento(
    "lista-administracion-empleados",
  );
  private readonly botonRegistrarPermiso = this.exigirBoton(
    "boton-registrar-permiso",
  );
  private readonly modalPermiso = this.exigirDialog("modal-registro-permiso");
  private readonly formularioPermiso = this.exigirFormulario(
    "formulario-registro-permiso",
  );
  private readonly selectorEmpleadoPermiso = this.exigirSelect(
    "permiso-empleado",
  );
  private readonly botonCerrarModalPermiso = this.exigirBoton(
    "boton-cerrar-modal-permiso",
  );
  private readonly botonCancelarModalPermiso = this.exigirBoton(
    "boton-cancelar-modal-permiso",
  );
  private readonly estado = this.exigirElemento(
    "estado-administracion-empleados",
  );
  private readonly botonAsistencia = this.exigirBoton(
    "boton-abrir-asistencia",
  );
  private readonly panelAsistencia = this.exigirElemento(
    "panel-asistencia-diaria",
  );
  private readonly fechaAsistencia = this.exigirInput("fecha-asistencia");
  private readonly formularioAsistencia = this.exigirFormulario(
    "formulario-asistencia-diaria",
  );
  private readonly listaAsistencia = this.exigirElemento(
    "lista-personal-asistencia",
  );
  private readonly listaExcluidos = this.exigirElemento(
    "lista-personal-excluido",
  );
  private readonly estadoAsistencia = this.exigirElemento(
    "estado-asistencia-diaria",
  );
  private readonly formularioReporte = this.exigirFormulario(
    "formulario-filtro-asistencia",
  );
  private readonly campoDesde = this.exigirInput("reporte-asistencia-desde");
  private readonly campoHasta = this.exigirInput("reporte-asistencia-hasta");
  private readonly estadoReporte = this.exigirElemento(
    "estado-reporte-asistencia",
  );
  private readonly tablaReporte = this.exigirElemento(
    "tabla-reporte-asistencia",
  );
  private readonly campoFiltroEmpleado = this.exigirInput(
    "filtro-nombre-asistencia",
  );
  private readonly tablaDetallePersonas = this.exigirElemento(
    "tabla-detalle-personas-asistencia",
  );
  private registrosReporte: readonly AsistenciaDiaria[] = [];

  public configurarFechasIniciales(): void {
    const hoy = this.fechaLocal();
    this.fechaAsistencia.value = hoy;
    this.fechaAsistencia.max = hoy;
    this.campoHasta.value = hoy;
    this.campoHasta.max = hoy;
    this.campoDesde.value = `${hoy.slice(0, 7)}-01`;
    this.campoDesde.max = hoy;
    this.actualizarConteoAsistencia();
  }

  public obtenerFechaAsistencia(): string {
    return this.fechaAsistencia.value;
  }

  public obtenerRangoReporte(): { desde: string; hasta: string } {
    return {
      desde: this.campoDesde.value,
      hasta: this.campoHasta.value,
    };
  }

  public estaVisibleAsistencia(): boolean {
    return !this.panelAsistencia.hidden;
  }

  public marcarTodosPresentes(presente: boolean): void {
    this.listaAsistencia
      .querySelectorAll<HTMLInputElement>('input[name="presentes"]')
      .forEach((casilla) => {
        casilla.checked = presente;
        this.actualizarEtiquetaAsistencia(casilla);
      });
    this.actualizarConteoAsistencia();
  }

  public enlazarEventos(manejadores: ManejadoresAdministracion): void {
    this.botonRegistrarPermiso.addEventListener("click", () =>
      this.abrirModalPermiso(),
    );
    this.botonCerrarModalPermiso.addEventListener("click", () =>
      this.cerrarModalPermiso(),
    );
    this.botonCancelarModalPermiso.addEventListener("click", () =>
      this.cerrarModalPermiso(),
    );
    this.formularioPermiso.addEventListener("submit", (event) => {
      event.preventDefault();
      manejadores.registrarPermiso(this.formularioPermiso);
    });

    this.lista.addEventListener("submit", (event) => {
      const destino = event.target;
      if (!(destino instanceof HTMLFormElement)) return;
      if (!destino.matches("form[data-accion]")) return;
      event.preventDefault();
      manejadores.enviarFormularioEmpleado(destino);
    });

    this.lista.addEventListener("click", (event) => {
      const destino = event.target;
      if (!(destino instanceof Element)) return;
      const botonPermiso = destino.closest<HTMLButtonElement>(
        "button[data-abrir-permiso]",
      );
      if (botonPermiso !== null) {
        this.abrirModalPermiso(botonPermiso.dataset.empleadoId);
        return;
      }
      const boton = destino.closest<HTMLButtonElement>(
        "button[data-toggle-vacaciones]",
      );
      if (boton === null) return;
      const idFormulario = boton.getAttribute("aria-controls");
      if (idFormulario === null) {
        throw new Error("No se encontró el formulario de vacaciones asociado.");
      }
      const formulario = document.getElementById(idFormulario);
      if (!(formulario instanceof HTMLFormElement)) {
        throw new Error("No se encontró el formulario de vacaciones.");
      }
      const mostrar = formulario.hidden;
      formulario.hidden = !mostrar;
      formulario.classList.toggle("hidden", !mostrar);
      boton.setAttribute("aria-expanded", String(mostrar));
      boton.textContent = mostrar ? "Cancelar" : boton.dataset.labelAbrir ?? "Programar vacaciones";
    });

    this.botonAsistencia.addEventListener("click", () => {
      const mostrar = this.panelAsistencia.hidden;
      this.panelAsistencia.hidden = !mostrar;
      this.panelAsistencia.classList.toggle("hidden", !mostrar);
      this.botonAsistencia.setAttribute("aria-expanded", String(mostrar));
      this.botonAsistencia.textContent = mostrar
        ? "Cerrar asistencia"
        : "Tomar asistencia diaria";
      manejadores.alternarAsistencia(mostrar);
    });

    this.fechaAsistencia.addEventListener("change", () => {
      if (this.fechaAsistencia.value.length > 0) {
        manejadores.cambiarFechaAsistencia(this.fechaAsistencia.value);
      }
    });
    this.formularioAsistencia.addEventListener("submit", (event) => {
      event.preventDefault();
      manejadores.guardarAsistencia(this.formularioAsistencia);
    });
    this.exigirBoton("boton-marcar-todos-presentes").addEventListener(
      "click",
      () => manejadores.marcarTodosPresentes(true),
    );
    this.exigirBoton("boton-desmarcar-todos-presentes").addEventListener(
      "click",
      () => manejadores.marcarTodosPresentes(false),
    );
    this.listaAsistencia.addEventListener("change", (event) => {
      const destino = event.target;
      if (
        destino instanceof HTMLInputElement &&
        destino.name === "presentes"
      ) {
        this.actualizarEtiquetaAsistencia(destino);
        this.actualizarConteoAsistencia();
      }
    });
    this.formularioReporte.addEventListener("submit", (event) => {
      event.preventDefault();
      manejadores.consultarReporte(this.formularioReporte);
    });
    this.campoFiltroEmpleado.addEventListener("input", () =>
      this.renderizarDetallePersonas(),
    );
  }

  public renderizarEmpleados(empleados: readonly EmpleadoAdministracion[]): void {
    const tarjetas = document.createDocumentFragment();
    if (empleados.length === 0) {
      const vacio = document.createElement("p");
      vacio.className =
        "rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500";
      vacio.textContent = "No hay empleados registrados.";
      tarjetas.append(vacio);
    }

    for (const empleado of empleados) {
      tarjetas.append(this.crearTarjetaEmpleado(empleado));
    }
    this.lista.replaceChildren(tarjetas);
    this.selectorEmpleadoPermiso.replaceChildren(
      new Option("Selecciona un empleado", ""),
      ...empleados.map((empleado) => {
        const opcion = new Option(
          `${empleado.nombreCompleto} · C.I. ${empleado.cedula}`,
          empleado.id,
        );
        return opcion;
      }),
    );
  }

  public cerrarModalPermiso(): void {
    if (this.modalPermiso.open) this.modalPermiso.close();
    this.formularioPermiso.reset();
  }

  public renderizarAsistencia(estado: EstadoAsistenciaDiaria): void {
    const filas = document.createDocumentFragment();
    if (estado.empleados.length === 0) {
      const vacio = document.createElement("p");
      vacio.className = "p-5 text-sm text-slate-500";
      vacio.textContent =
        "No hay empleados activos que deban marcar asistencia para esta fecha.";
      filas.append(vacio);
    } else {
      for (const empleado of estado.empleados) {
        const fila = document.createElement("label");
        fila.className =
          "flex cursor-pointer items-center gap-3 px-4 py-3 transition hover:bg-blue-50";
        const casilla = document.createElement("input");
        casilla.type = "checkbox";
        casilla.name = "presentes";
        casilla.value = empleado.id;
        casilla.checked = empleado.presente;
        casilla.disabled = estado.cerrado;
        casilla.className =
          "h-5 w-5 rounded border-slate-300 text-blue-800 focus:ring-blue-700";
        const datos = document.createElement("span");
        datos.className = "min-w-0 flex-1";
        const nombre = document.createElement("span");
        nombre.className = "block text-sm font-medium text-slate-800";
        nombre.textContent = empleado.nombreCompleto;
        const detalle = document.createElement("span");
        detalle.className = "mt-0.5 block text-xs text-slate-500";
        detalle.textContent = `C.I. ${empleado.cedula} · ${empleado.estatus}`;
        datos.append(nombre, detalle);
        const etiqueta = document.createElement("span");
        etiqueta.className = empleado.presente
          ? "rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800"
          : "rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600";
        etiqueta.textContent = empleado.presente ? "Presente" : "Pendiente";
        fila.append(casilla, datos, etiqueta);
        filas.append(fila);
      }
    }
    this.listaAsistencia.replaceChildren(filas);

    const excluidos = document.createDocumentFragment();
    if (estado.excluidos.length > 0) {
      const titulo = document.createElement("p");
      titulo.className = "text-sm font-semibold text-amber-900";
      titulo.textContent = `${estado.excluidos.length} empleado(s) excluido(s) del conteo`;
      excluidos.append(titulo);
      const lista = document.createElement("ul");
      lista.className = "mt-2 grid gap-1 text-xs text-amber-900 sm:grid-cols-2";
      for (const persona of estado.excluidos) {
        const elemento = document.createElement("li");
        elemento.textContent = `${persona.nombreCompleto} · ${persona.estatus}`;
        lista.append(elemento);
      }
      excluidos.append(lista);
      this.listaExcluidos.hidden = false;
      this.listaExcluidos.classList.remove("hidden");
    } else {
      this.listaExcluidos.hidden = true;
      this.listaExcluidos.classList.add("hidden");
    }
    this.listaExcluidos.replaceChildren(excluidos);
    this.exigirBoton("boton-marcar-todos-presentes").disabled =
      estado.cerrado;
    this.exigirBoton("boton-desmarcar-todos-presentes").disabled =
      estado.cerrado;
    const botonGuardar = this.exigirBoton("boton-guardar-asistencia");
    botonGuardar.disabled = estado.cerrado;
    botonGuardar.textContent = estado.cerrado
      ? "Trimestre cerrado"
      : "Guardar asistencia";
    this.actualizarConteoAsistencia();
    this.mostrarEstadoAsistencia(
      estado.cerrado
        ? "El trimestre está cerrado; este registro se muestra en modo de solo lectura."
        : estado.registro === null
          ? "Sin registro para esta fecha. Marca quién asistió y guarda la lista."
          : "Registro existente cargado. Puedes modificarlo y volver a guardar.",
      false,
      estado.cerrado,
    );
  }

  public mostrarEstadoAsistencia(
    mensaje: string,
    esError: boolean,
    esAviso = false,
  ): void {
    if (!esAviso) {
      this.mostrarMensaje(this.estadoAsistencia, mensaje, esError);
      return;
    }
    this.estadoAsistencia.textContent = mensaje;
    this.estadoAsistencia.classList.remove(
      "hidden",
      "border-rose-200",
      "bg-rose-50",
      "text-rose-800",
      "border-emerald-200",
      "bg-emerald-50",
      "text-emerald-900",
    );
    this.estadoAsistencia.classList.add(
      "border-amber-200",
      "bg-amber-50",
      "text-amber-900",
    );
  }

  public mostrarEstado(mensaje: string, esError: boolean): void {
    this.mostrarMensaje(this.estado, mensaje, esError);
  }

  public mostrarEstadoReporte(mensaje: string, esError: boolean): void {
    this.estadoReporte.textContent = mensaje;
    this.estadoReporte.classList.toggle("text-rose-700", esError);
    this.estadoReporte.classList.toggle("text-slate-500", !esError);
  }

  public renderizarReporte(registros: readonly AsistenciaDiaria[]): void {
    this.registrosReporte = registros;
    const totalPresentes = registros.reduce(
      (total, registro) => total + registro.totalAsistencias,
      0,
    );
    const totalAusentes = registros.reduce(
      (total, registro) => total + registro.totalInasistencias,
      0,
    );
    const totalExcluidos = registros.reduce(
      (total, registro) => total + registro.totalExcluidos,
      0,
    );
    this.exigirElemento("reporte-total-presentes").textContent =
      String(totalPresentes);
    this.exigirElemento("reporte-total-ausentes").textContent =
      String(totalAusentes);
    this.exigirElemento("reporte-total-excluidos").textContent =
      String(totalExcluidos);

    const filas = document.createDocumentFragment();
    if (registros.length === 0) {
      const fila = document.createElement("tr");
      const celda = document.createElement("td");
      celda.colSpan = 6;
      celda.className =
        "px-4 py-8 text-center text-sm text-slate-500";
      celda.textContent = "No hay asistencias registradas en este período.";
      fila.append(celda);
      filas.append(fila);
    } else {
      for (const registro of registros) {
        const fila = document.createElement("tr");
        const valores = [
          this.formatearFecha(registro.fecha),
          String(registro.totalElegibles),
          String(registro.totalAsistencias),
          String(registro.totalInasistencias),
          String(registro.totalExcluidos),
          registro.registradoPor,
        ];
        valores.forEach((valor, indice) => {
          const celda = document.createElement("td");
          celda.className =
            indice === 0 || indice === 5
              ? "whitespace-nowrap px-4 py-3 text-sm text-slate-700"
              : "px-4 py-3 text-right text-sm font-medium text-slate-700";
          celda.textContent = valor;
          fila.append(celda);
        });
        filas.append(fila);
      }
    }
    this.tablaReporte.replaceChildren(filas);
    this.renderizarDetallePersonas();
    this.mostrarEstadoReporte(
      `${registros.length} día(s) con asistencia registrada.`,
      false,
    );
  }

  private renderizarDetallePersonas(): void {
    const personas = new Map<
      string,
      {
        cedula: string;
        nombreCompleto: string;
        asistencias: number;
        inasistencias: number;
        excluidos: number;
      }
    >();
    const acumular = (
      persona: AsistenciaDiaria["empleados"][number],
      estado: "asistencia" | "inasistencia" | "excluido",
    ): void => {
      const conteo = personas.get(persona.id) ?? {
        cedula: persona.cedula,
        nombreCompleto: persona.nombreCompleto,
        asistencias: 0,
        inasistencias: 0,
        excluidos: 0,
      };
      if (estado === "asistencia") conteo.asistencias += 1;
      if (estado === "inasistencia") conteo.inasistencias += 1;
      if (estado === "excluido") conteo.excluidos += 1;
      personas.set(persona.id, conteo);
    };

    for (const registro of this.registrosReporte) {
      for (const persona of registro.empleados) {
        acumular(persona, persona.presente ? "asistencia" : "inasistencia");
      }
      for (const persona of registro.excluidos) {
        acumular(persona, "excluido");
      }
    }

    const filtro = this.campoFiltroEmpleado.value.trim().toLocaleLowerCase();
    const resultados = [...personas.values()]
      .filter((persona) =>
        `${persona.nombreCompleto} ${persona.cedula}`
          .toLocaleLowerCase()
          .includes(filtro),
      )
      .sort((a, b) => a.nombreCompleto.localeCompare(b.nombreCompleto, "es"));
    const filas = document.createDocumentFragment();
    if (resultados.length === 0) {
      const fila = document.createElement("tr");
      const celda = document.createElement("td");
      celda.colSpan = 5;
      celda.className = "px-4 py-8 text-center text-sm text-slate-500";
      celda.textContent = personas.size === 0
        ? "No hay personal con registros en este período."
        : "No hay empleados que coincidan con el filtro.";
      fila.append(celda);
      filas.append(fila);
    } else {
      for (const persona of resultados) {
        const fila = document.createElement("tr");
        const valores = [
          persona.nombreCompleto,
          persona.cedula,
          String(persona.asistencias),
          String(persona.inasistencias),
          String(persona.excluidos),
        ];
        valores.forEach((valor, indice) => {
          const celda = document.createElement("td");
          celda.className = indice < 2
            ? "px-4 py-3 text-sm text-slate-700"
            : "px-4 py-3 text-right text-sm font-medium text-slate-700";
          celda.textContent = valor;
          fila.append(celda);
        });
        filas.append(fila);
      }
    }
    this.tablaDetallePersonas.replaceChildren(filas);
  }

  private crearTarjetaEmpleado(
    empleado: EmpleadoAdministracion,
  ): HTMLElement {
    const tarjeta = document.createElement("article");
    tarjeta.className =
      "space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-blue-200";

    const cabecera = document.createElement("div");
    cabecera.className =
      "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between";
    const informacion = document.createElement("div");
    const nombre = document.createElement("h3");
    nombre.className = "text-base font-semibold text-slate-900";
    nombre.textContent = empleado.nombreCompleto;
    const detalle = document.createElement("p");
    detalle.className = "mt-0.5 text-xs text-slate-500";
    detalle.textContent = `${empleado.cargo} · C.I. ${empleado.cedula}`;
    informacion.append(nombre, detalle);

    const acciones = document.createElement("div");
    acciones.className = "flex flex-wrap items-center gap-2";
    const estatus = document.createElement("span");
    estatus.className = this.claseEstatus(empleado.estatus);
    estatus.textContent = empleado.estatus;
    const total = document.createElement("span");
    total.className =
      "rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-900";
    total.textContent = `${empleado.permisos.length} permiso(s)`;
    const botonPermiso = document.createElement("button");
    botonPermiso.type = "button";
    botonPermiso.dataset.abrirPermiso = "";
    botonPermiso.dataset.empleadoId = empleado.id;
    botonPermiso.className =
      "rounded-lg bg-blue-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-800";
    botonPermiso.textContent = "Registrar permiso";
    acciones.append(estatus, total, botonPermiso);
    cabecera.append(informacion, acciones);
    tarjeta.append(cabecera);

    tarjeta.append(this.crearHistorialPermisos(empleado));
    tarjeta.append(this.crearSeccionVacaciones(empleado));
    return tarjeta;
  }

  private crearHistorialPermisos(
    empleado: EmpleadoAdministracion,
  ): HTMLElement {
    const historial = document.createElement("details");
    historial.className = "rounded-lg bg-slate-50 px-3 py-2";
    const resumen = document.createElement("summary");
    resumen.className =
      "cursor-pointer text-xs font-semibold text-slate-700";
    resumen.textContent = `Historial de permisos (${empleado.permisos.length})`;
    historial.append(resumen);
    if (empleado.permisos.length === 0) {
      const vacio = document.createElement("p");
      vacio.className = "mt-2 text-xs text-slate-500";
      vacio.textContent = "Todavía no tiene permisos registrados.";
      historial.append(vacio);
    } else {
      const lista = document.createElement("ul");
      lista.className = "mt-2 max-h-36 space-y-2 overflow-y-auto";
      for (const permiso of [...empleado.permisos].reverse()) {
        const item = document.createElement("li");
        item.className = "rounded-md bg-white px-3 py-2 text-xs";
        const fecha = document.createElement("p");
        fecha.className = "font-semibold text-slate-800";
        fecha.textContent = this.formatearFecha(permiso.fecha);
        const observacion = document.createElement("p");
        observacion.className = "mt-1 whitespace-pre-wrap text-slate-600";
        observacion.textContent = permiso.observacion;
        item.append(fecha, observacion);
        lista.append(item);
      }
      historial.append(lista);
    }
    return historial;
  }

  private abrirModalPermiso(empleadoId?: string): void {
    this.formularioPermiso.reset();
    this.exigirInput("permiso-fecha").value = this.fechaLocal();
    this.selectorEmpleadoPermiso.value = empleadoId ?? "";
    if (empleadoId !== undefined && this.selectorEmpleadoPermiso.value === "") {
      throw new Error("No se encontró el empleado seleccionado.");
    }
    this.modalPermiso.showModal();
    this.selectorEmpleadoPermiso.focus();
  }

  private crearSeccionVacaciones(
    empleado: EmpleadoAdministracion,
  ): HTMLElement {
    const seccion = document.createElement("section");
    seccion.className =
      "rounded-xl border border-slate-200 px-4 py-3";
    const encabezado = document.createElement("div");
    encabezado.className =
      "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between";
    const descripcion = document.createElement("div");
    const titulo = document.createElement("h4");
    titulo.className = "text-sm font-semibold text-slate-800";
    titulo.textContent = "Vacaciones";
    descripcion.append(titulo);
    if (empleado.vacacionesDesde && empleado.vacacionesHasta) {
      const fechas = document.createElement("p");
      fechas.className = "mt-1 text-xs text-slate-500";
      fechas.textContent = `${this.formatearFecha(empleado.vacacionesDesde)} – ${this.formatearFecha(empleado.vacacionesHasta)}`;
      descripcion.append(fechas);
    } else {
      const sinFechas = document.createElement("p");
      sinFechas.className = "mt-1 text-xs text-slate-500";
      sinFechas.textContent = "No hay un período programado.";
      descripcion.append(sinFechas);
    }

    const formularioId = `form-vacaciones-${empleado.id}`;
    const boton = document.createElement("button");
    boton.type = "button";
    boton.dataset.toggleVacaciones = empleado.id;
    boton.dataset.labelAbrir = empleado.vacacionesDesde
      ? "Editar período"
      : "Programar vacaciones";
    boton.setAttribute("aria-expanded", "false");
    boton.setAttribute("aria-controls", formularioId);
    boton.className =
      "shrink-0 rounded-lg border border-blue-200 px-3 py-2 text-sm font-semibold text-blue-800 transition hover:bg-blue-50";
    boton.textContent = boton.dataset.labelAbrir;
    encabezado.append(descripcion, boton);

    const formulario = this.crearFormulario("vacaciones", empleado.id);
    formulario.id = formularioId;
    formulario.hidden = true;
    formulario.className =
      "hidden mt-4 rounded-lg bg-blue-50/70 p-4";
    const nota = document.createElement("p");
    nota.className = "text-xs text-slate-600";
    nota.textContent =
      "El estatus cambiará a Vacaciones durante estas fechas y luego volverá al estatus previo.";
    const campos = document.createElement("div");
    campos.className = "mt-3 grid gap-3 sm:grid-cols-2";
    campos.append(
      this.crearCampo("Desde", "desde", empleado.vacacionesDesde),
      this.crearCampo("Hasta", "hasta", empleado.vacacionesHasta),
    );
    const acciones = document.createElement("div");
    acciones.className = "mt-3 flex justify-end";
    acciones.append(this.crearBoton("Guardar período"));
    formulario.append(nota, campos, acciones);
    seccion.append(encabezado, formulario);
    return seccion;
  }

  private crearFormulario(
    accion: "vacaciones",
    empleadoId: string,
  ): HTMLFormElement {
    const formulario = document.createElement("form");
    formulario.dataset.accion = accion;
    formulario.dataset.empleadoId = empleadoId;
    return formulario;
  }

  private crearCampo(
    texto: string,
    nombre: string,
    valor: string,
  ): HTMLLabelElement {
    const etiqueta = document.createElement("label");
    etiqueta.className = "block text-xs font-semibold text-slate-600";
    etiqueta.append(document.createTextNode(texto));
    const campo = document.createElement("input");
    campo.type = "date";
    campo.name = nombre;
    campo.required = true;
    campo.value = valor;
    campo.className =
      "mt-1 block min-w-0 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-100";
    etiqueta.append(campo);
    return etiqueta;
  }

  private crearBoton(texto: string): HTMLButtonElement {
    const boton = document.createElement("button");
    boton.type = "submit";
    boton.className =
      "rounded-lg bg-blue-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";
    boton.textContent = texto;
    return boton;
  }

  private actualizarConteoAsistencia(): void {
    const casillas = this.listaAsistencia.querySelectorAll<HTMLInputElement>(
      'input[name="presentes"]',
    );
    const presentes = Array.from(casillas).filter(
      (casilla) => casilla.checked,
    ).length;
    this.exigirElemento("total-asistencia-presentes").textContent =
      String(presentes);
    this.exigirElemento("total-asistencia-ausentes").textContent =
      String(casillas.length - presentes);
  }

  private actualizarEtiquetaAsistencia(casilla: HTMLInputElement): void {
    const fila = casilla.closest("label");
    const etiqueta = fila?.lastElementChild;
    if (!(etiqueta instanceof HTMLElement)) return;
    etiqueta.className = casilla.checked
      ? "rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800"
      : "rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600";
    etiqueta.textContent = casilla.checked ? "Presente" : "Pendiente";
  }

  private mostrarMensaje(
    elemento: HTMLElement,
    mensaje: string,
    esError: boolean,
  ): void {
    elemento.textContent = mensaje;
    elemento.classList.remove("hidden");
    elemento.classList.toggle("border-rose-200", esError);
    elemento.classList.toggle("bg-rose-50", esError);
    elemento.classList.toggle("text-rose-800", esError);
    elemento.classList.toggle("border-emerald-200", !esError);
    elemento.classList.toggle("bg-emerald-50", !esError);
    elemento.classList.toggle("text-emerald-900", !esError);
    elemento.classList.remove(
      "border-amber-200",
      "bg-amber-50",
      "text-amber-900",
    );
  }

  private claseEstatus(estatus: string): string {
    const color =
      estatus === "Activo"
        ? "bg-emerald-100 text-emerald-800"
        : estatus === "Vacaciones"
          ? "bg-violet-100 text-violet-800"
          : estatus === "Reposo"
            ? "bg-amber-100 text-amber-800"
            : "bg-slate-100 text-slate-700";
    return `shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${color}`;
  }

  private fechaLocal(): string {
    const hoy = new Date();
    const mes = String(hoy.getMonth() + 1).padStart(2, "0");
    const dia = String(hoy.getDate()).padStart(2, "0");
    return `${hoy.getFullYear()}-${mes}-${dia}`;
  }

  private formatearFecha(fecha: string): string {
    const partes = fecha.split("-").map(Number);
    if (partes.length !== 3 || partes.some((parte) => !Number.isInteger(parte))) {
      return fecha;
    }
    const [anio, mes, dia] = partes;
    return new Intl.DateTimeFormat("es-VE", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(Date.UTC(anio, mes - 1, dia)));
  }

  private exigirElemento(id: string): HTMLElement {
    const elemento = document.getElementById(id);
    if (elemento === null) {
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

  private exigirInput(id: string): HTMLInputElement {
    const elemento = document.getElementById(id);
    if (!(elemento instanceof HTMLInputElement)) {
      throw new Error(`No se encontró el campo "${id}".`);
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

  private exigirSelect(id: string): HTMLSelectElement {
    const elemento = document.getElementById(id);
    if (!(elemento instanceof HTMLSelectElement)) {
      throw new Error(`No se encontró el selector "${id}".`);
    }
    return elemento;
  }

  private exigirDialog(id: string): HTMLDialogElement {
    const elemento = document.getElementById(id);
    if (!(elemento instanceof HTMLDialogElement)) {
      throw new Error(`No se encontró la ventana "${id}".`);
    }
    return elemento;
  }
}
