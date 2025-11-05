import { NgModule } from "@angular/core";
import { BaborgCommonModule } from "../baborg-common.module";
import { DettaglioUfficioComponent } from "./dettaglio-ufficio/dettaglio-ufficio.component";
import { StruttureUfficioComponent } from "./dettaglio-ufficio/strutture-ufficio/strutture-ufficio.component";
import { UtentiUfficioComponent } from "./dettaglio-ufficio/utenti-ufficio/utenti-ufficio.component";
import { ListaUfficiComponent } from "./lista-uffici/lista-uffici.component";
import { UfficiRoutingModule } from "./uffici-routings.module";
import { UfficiComponent } from "./uffici.component";
import { UfficiService } from "./uffici.service";

@NgModule({
  imports: [UfficiRoutingModule, BaborgCommonModule],
  declarations: [
    UfficiComponent,
    ListaUfficiComponent,
    DettaglioUfficioComponent,
    UtentiUfficioComponent,
    StruttureUfficioComponent,
  ],
  providers: [UfficiService],
})
export class UfficiModule {}
