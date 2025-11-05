import { NgModule } from "@angular/core";
import { TabellaElencoPecComponent } from "../elenco-pec/tabella-elenco-pec/tabella-elenco-pec.component";
import { PecProviderService } from "../services/pec-provider.service";
import { BaborgCommonModule } from "../baborg-common.module";
import { ElencoPecRoutingModule } from "./elenco-pec-routings.module";
import { ElencoPecComponent } from "./elenco-pec.component";
import { UtenteStrutturaService } from "../services/utentestruttura-service";

@NgModule({
  imports: [BaborgCommonModule, ElencoPecRoutingModule],
  declarations: [ElencoPecComponent, TabellaElencoPecComponent],
  providers: [PecProviderService, UtenteStrutturaService],
})
export class ElencoPecModule {}
