import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { TitolarioBuildComponent } from "./titolario-build.component";
import { BaborgCommonModule } from "src/app/baborg-common.module";
import { PrimeNgModule } from "src/app/primeng.module";
import { TitolarioBuildRoutingModule } from "./titolario-build-routings.module";
import { TitoliTreeComponent } from "../titoli-tree/titoli-tree.component";
import { TitoliTreeModule } from "../titoli-tree/titoli-tree.module";
import { DettaglioTitoloModule } from "../dettaglio-titolo/dettaglio-titolo.module";

@NgModule({
  declarations: [TitolarioBuildComponent],
  imports: [
    TitoliTreeModule,
    CommonModule,
    DettaglioTitoloModule,
    PrimeNgModule,
    BaborgCommonModule,
    TitolarioBuildRoutingModule,
  ],
  exports: [TitolarioBuildComponent],
})
export class TitolarioBuildModule {}
