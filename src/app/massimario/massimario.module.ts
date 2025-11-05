import { NgModule } from "@angular/core";
import { TabellaMassimarioComponent } from "./tabella-massimario/tabella-massimario.component";
import { BaborgCommonModule } from "../baborg-common.module";
import { MassimarioRoutingModule } from "./massimario-routings.module";
import { MassimarioComponent } from "./massimario.component";
import { MassimarioService, TitoloService } from "@bds/internauta-model";

@NgModule({
  imports: [BaborgCommonModule, MassimarioRoutingModule],
  declarations: [MassimarioComponent, TabellaMassimarioComponent],
  providers: [MassimarioService, TitoloService],
})
export class MassimarioModule {}
