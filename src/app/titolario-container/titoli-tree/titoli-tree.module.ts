import { CommonModule } from "@angular/common";
import { TitoliTreeComponent } from "./titoli-tree.component";
import { PrimeNgModule } from "src/app/primeng.module";
import { BaborgCommonModule } from "src/app/baborg-common.module";
import { NgModule } from "@angular/core";
import { TreeDragDropService } from "primeng/api";
import { TreeModule } from "primeng/tree";

@NgModule({
  declarations: [TitoliTreeComponent],
  imports: [TreeModule, CommonModule, PrimeNgModule, BaborgCommonModule],
  providers: [TreeDragDropService],
  exports: [TitoliTreeComponent],
})
export class TitoliTreeModule {}
