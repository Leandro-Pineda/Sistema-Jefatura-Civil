import { BienBase } from "./mBienBase.js";
import { EquipoTecnologico } from "./mEquipoTecnologico.js";
import { Mobiliario } from "./mMobiliario.js";
import type { ResumenBienes } from "./tiposBienes.js";

export class ReporteBienes {
  private readonly bienes: BienBase[] = [];

  public agregarBien(bien: BienBase): void {
    this.bienes.push(bien);
  }

  public obtenerBienes(): BienBase[] {
    return [...this.bienes];
  }

  public generarResumen(): ResumenBienes {
    let totalMobiliario = 0;
    let totalTecnologico = 0;

    for (const bien of this.bienes) {
      if (bien instanceof Mobiliario) {
        totalMobiliario++;
      } else if (bien instanceof EquipoTecnologico) {
        totalTecnologico++;
      }
    }

    return {
      totalBienes: this.bienes.length,
      totalMobiliario,
      totalTecnologico,
    };
  }
}
