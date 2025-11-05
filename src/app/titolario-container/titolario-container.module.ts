import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { TitolarioContainerComponent } from "./titolario-container.component";
import { PrimeNgModule } from "../primeng.module";
import { BaborgCommonModule } from "../baborg-common.module";
import { TitolarioContainerRoutingModule } from "./titolario-container-routings.module";
import { TitoliTreeComponent } from "./titoli-tree/titoli-tree.component";

@NgModule({
  declarations: [TitolarioContainerComponent],
  imports: [CommonModule, PrimeNgModule, BaborgCommonModule, TitolarioContainerRoutingModule],
})
export class TitolarioContainerModule {}
