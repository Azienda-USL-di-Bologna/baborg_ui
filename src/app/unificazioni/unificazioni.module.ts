import { NgModule } from "@angular/core";
import { BaborgCommonModule } from "../baborg-common.module";
import { StruttureUnificateComponent } from "./strutture-unificate/strutture-unificate.component";
import { UnificazioniRoutingModule } from "./unificazioni-routings.module";
import { UnificazioniComponent } from "./unificazioni.component";
import { StrutturaUnificataService } from "../services/strutturaunificata-service";

@NgModule({
  imports: [BaborgCommonModule, UnificazioniRoutingModule],
  declarations: [UnificazioniComponent, StruttureUnificateComponent],
  providers: [StrutturaUnificataService],
})
export class UnificazioniModule {}
