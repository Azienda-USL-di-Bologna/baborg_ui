import { NgModule } from "@angular/core";
import { AlberoOrganigrammaComponent } from "./albero-organigramma/albero-organigramma.component";
import { BaborgCommonModule } from "../baborg-common.module";
import { AssociaPecStruttureRoutingModule } from "./associa-pec-strutture-routings.module";
import { AssociaPecStruttureComponent } from "./associa-pec-strutture.component";
import { TabellaAssociaPecStruttureWrapperComponent } from "../associa-pec-strutture/tabella-associazioni-pec-strutture-wrapper/tabella-associa-pec-strutture-wrapper.component";
import { AlberoStruttureComponent } from "../albero-strutture/albero-strutture.component";
import { TabellaAssociaPecStruttureComponent } from "../associa-pec-strutture/tabella-associazioni-pec-strutture-wrapper/tabella-associa-pec-strutture/tabella-associa-pec-strutture.component";
import { PecStruttureComponent } from "./tabella-associazioni-pec-strutture-wrapper/tabella-associa-pec-strutture/pec-strutture/pec-strutture.component";
import { PecAziendaService } from "../services/pec-azienda.service";
import { StrutturaUnificataService } from "../services/strutturaunificata-service";

@NgModule({
  imports: [BaborgCommonModule, AssociaPecStruttureRoutingModule],
  declarations: [
    AssociaPecStruttureComponent,
    AlberoOrganigrammaComponent,
    TabellaAssociaPecStruttureWrapperComponent,
    AlberoStruttureComponent,
    TabellaAssociaPecStruttureComponent,
    PecStruttureComponent,
  ],
  providers: [PecAziendaService, StrutturaUnificataService],
})
export class AssociaPecStruttureModule {}
