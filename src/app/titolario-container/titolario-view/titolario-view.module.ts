import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { TitolarioViewComponent } from "./titolario-view.component";
import { BaborgCommonModule } from "src/app/baborg-common.module";
import { PrimeNgModule } from "src/app/primeng.module";
import { TitolarioViewRoutingModule } from "./titolario-view-routings.module";
import { TitoliTreeModule } from "../titoli-tree/titoli-tree.module";
import { DettaglioTitoloModule } from "../dettaglio-titolo/dettaglio-titolo.module";

@NgModule({
  declarations: [TitolarioViewComponent],
  imports: [DettaglioTitoloModule, TitoliTreeModule, CommonModule, PrimeNgModule, BaborgCommonModule, TitolarioViewRoutingModule],
  exports: [TitolarioViewComponent],
})
export class TitolarioViewModule {}
