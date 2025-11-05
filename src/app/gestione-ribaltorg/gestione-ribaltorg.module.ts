import { NgModule } from "@angular/core";
import { BaborgCommonModule } from "../baborg-common.module";
import { GestioneRibaltorgComponent } from "./gestione-ribaltorg.component";
import { UploadCsvComponent } from "./upload-csv/upload-csv.component";
import { RibaltorgComponent } from "./ribaltorg/ribaltorg.component";
import { GestioneRibaltorgRoutingModule } from "./gestione-ribaltorg-routings.module";
import { StatoAttivazioneRibaltoniComponent } from "./ribaltorg/stato-attivazione-ribaltoni/stato-attivazione-ribaltoni.component";
import { StoricoLancioRibaltoniComponent } from "./ribaltorg/storico-lancio-ribaltoni/storico-lancio-ribaltoni.component";
import { StoricoAttivazioneRibaltoniComponent } from "./ribaltorg/storico-attivazione-ribaltoni/storico-attivazione-ribaltoni.component";
import { DialogLancioRibaltoniComponent } from "./ribaltorg/dialog-lancio-ribaltoni/dialog-lancio-ribaltoni.component";
import { PopupImportCsvComponent } from "./popup-import-csv/popup-import-csv.component";
import { CommonModule } from "@angular/common";
import { UploadCsvTableComponent } from "./upload-csv/upload-csv-table/upload-csv-table.component";

@NgModule({
  imports: [BaborgCommonModule, GestioneRibaltorgRoutingModule, PopupImportCsvComponent, CommonModule],
  declarations: [
    GestioneRibaltorgComponent,
    UploadCsvComponent,
    RibaltorgComponent,
    StatoAttivazioneRibaltoniComponent,
    StoricoLancioRibaltoniComponent,
    StoricoAttivazioneRibaltoniComponent,
    DialogLancioRibaltoniComponent,
    UploadCsvTableComponent,
  ],
  providers: [],
  exports: [DialogLancioRibaltoniComponent, UploadCsvTableComponent, UploadCsvComponent],
})
export class GestioneRibaltorgModule {}
