import { NgModule } from "@angular/core";
import { BaborgCommonModule } from "../baborg-common.module";
import { GestionePermessiDelegatiComponent } from "./gestione-permessi-delegati/gestione-permessi-delegati.component";
import { GestionePermessiRoutingModule } from "./gestione-permessi-routings.module";
import { GestionePermessiComponent } from "./gestione-permessi.component";
import { TablePermessiUtenteComponent } from "./table-permessi-utente/table-permessi-utente.component";
import { UtenteStrutturaService } from "../services/utentestruttura-service";
import { GestioneRibaltorgModule } from "../gestione-ribaltorg/gestione-ribaltorg.module";

@NgModule({
  imports: [GestionePermessiRoutingModule, BaborgCommonModule, GestioneRibaltorgModule],
  declarations: [GestionePermessiComponent, TablePermessiUtenteComponent, GestionePermessiDelegatiComponent],
  providers: [UtenteStrutturaService],
})
export class GestionePermessiModule {}
