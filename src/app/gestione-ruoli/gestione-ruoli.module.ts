import { NgModule } from "@angular/core";
import { BaborgCommonModule } from "../baborg-common.module";
import { GestioneRuoliService } from "./gestione-ruoli.service";
import { GestioneRuoliComponent } from "./gestione-ruoli.component";
import { GestioneRuoliRoutingModule } from "./gestione-ruoli.-routing.module";

@NgModule({
  imports: [BaborgCommonModule, GestioneRuoliRoutingModule],
  declarations: [GestioneRuoliComponent],
  providers: [GestioneRuoliService],
})
export class GestioneRuoliModule {}
