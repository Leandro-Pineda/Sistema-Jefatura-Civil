import { ActividadInstitucional } from "./mActividadInstitucional.js";
import { AtencionCiudadano } from "./mAtencionPublica.js";
import { RegistroGestion } from "./mAtencionBase.js";

export class ProcesadorReporte {
  private registros: RegistroGestion[] = [];

  public agregarRegistro(registro: RegistroGestion): void {
    this.registros.push(registro);
  }

  public obtenerRegistros(): RegistroGestion[] {
    return this.registros;
  }

  public contarAtencionesCiudadanos(): number {
    let cantidad = 0;

    for (const registro of this.registros) {
      if (registro instanceof AtencionCiudadano) {
        cantidad++;
      }
    }

    return cantidad;
  }

  public contarActividadesInstitucionales(): number {
    let cantidad = 0;

    for (const registro of this.registros) {
      if (registro instanceof ActividadInstitucional) {
        cantidad++;
      }
    }

    return cantidad;
  }

  public acumularPersonasAtendidas(): number {
    let total = 0;

    for (const registro of this.registros) {
      if (registro instanceof AtencionCiudadano) {
        total++;
      } else if (registro instanceof ActividadInstitucional) {
        total += registro.getCantidadAsistentes();
      }
    }

    return total;
  }

  public contarPorTipo(): Record<string, number> {
    const conteo: Record<string, number> = {};

    for (const registro of this.registros) {
      let tipo: string | null = null;

      if (registro instanceof AtencionCiudadano) {
        tipo = registro.getTipoTramite();
      } else if (registro instanceof ActividadInstitucional) {
        tipo = registro.getTipoActividad();
      }

      if (tipo !== null) {
        if (Object.hasOwn(conteo, tipo)) {
          conteo[tipo]++;
        } else {
          conteo[tipo] = 1;
        }
      }
    }

    return conteo;
  }

  public generarResumen(): object {
    return {
      atencionesCiudadanos: this.contarAtencionesCiudadanos(),
      actividadesInstitucionales: this.contarActividadesInstitucionales(),
      personasAtendidas: this.acumularPersonasAtendidas(),
      porTipo: this.contarPorTipo(),
    };
  }
}