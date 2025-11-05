
import { ChangeDetectorRef, Component, Input, ViewChild } from "@angular/core";
import { CommonComponentsModule } from "@bds/common-components";
import { SelectModule } from "primeng/select";
import { BaborgCommonModule } from "src/app/baborg-common.module";
import { LancioRibaltoneAutomaticoComponent } from "../lancia-ribaltone/lancio-ribaltone-automatico/lancio-ribaltone-automatico.component";
import { LancioRibaltoneManualeComponent } from "../lancia-ribaltone/lancio-ribaltone-manuale/lancio-ribaltone-manuale.component";
import { TabsModule } from "primeng/tabs";
import { SplitterModule } from "primeng/splitter";
import { StoricoRibaltoniComponent } from "../lancia-ribaltone/storico-ribaltoni/storico-ribaltoni.component";
import { Azienda, AziendaService, ConfigurazioneService } from "@bds/internauta-model";
import { ManageCsvService } from "src/app/services/manage-csv.service";
import { BackendUtilityService } from "@bds/common-tools";
import { ActivatedRoute, Router } from "@angular/router";
import { UtenteUtilities, JwtLoginService } from "@bds/jwt-login";
import { MessageService } from "primeng/api";
import { FileUpload } from "primeng/fileupload";
import { Subscription } from "rxjs";
import { ApplicazioniService } from "src/app/services/applicazioni.service";
import { TabellaCsvImportatiComponent } from "./tabella-csv-importati/tabella-csv-importati.component";
import { DialogImportCsvComponent } from "./dialog-import-csv/dialog-import-csv.component";
import { DialogExportCsvComponent } from "./dialog-export-csv/dialog-export-csv.component";

@Component({
  selector: "app-importazione-csv",
  imports: [
    BaborgCommonModule,
    DialogExportCsvComponent,
    TabsModule,
    TabellaCsvImportatiComponent,
    SplitterModule,
    DialogImportCsvComponent
],
  templateUrl: "./importazione-csv.component.html",
  styleUrl: "./importazione-csv.component.scss",
})
export class ImportazioneCsvComponent {
  public refreshTable: boolean = false;
  public _usaNuovoRibaltone: boolean = null;
  displayImporta: boolean = false;
  displayEsporta: boolean = false;

  private _selectedAzienda: Azienda;
  public subscriptions = [];

  @Input() set usaNuovoRibaltone(value: boolean) {
    this._usaNuovoRibaltone = value;
  }

  get usaNuovoRibaltone() {
    return this._usaNuovoRibaltone;
  }

  @Input() set selectedAzienda(value: Azienda) {
    this._selectedAzienda = value;
  }

  get selectedAzienda(): Azienda {
    return this._selectedAzienda;
  }
  constructor(private changeDetector: ChangeDetectorRef, private configurazioneService: ConfigurazioneService) {}

  ngOnInit() {
    if (this.usaNuovoRibaltone === null) {
      //controllo il parametro
      this.subscriptions.push(
        this.configurazioneService
          .getParametriAziende("ribaltoneUsaNuovoImportatoreCSV", null, [this.selectedAzienda.id])
          .subscribe((parametri: any) => {
            for (const parametro of parametri) {
              if (parametro.valore == "true") {
                this.usaNuovoRibaltone = JSON.parse(parametro.valore);
              }
            }
          })
      );
    }
  }
  public showDialogImportaDaCsv() {
    if (this.selectedAzienda) {
      this.displayImporta = true;
    } else {
      /*  this.messageService.add({
        severity: "warn",
        summary: "Seleziona l'azienda",
        detail: "Per poter importare i dati devi prima selezionare l'azienda nella quale vuoi importare i dati.",
      }); */
    }
  }

  public showDialogEsportaInCsv() {
    if (this.selectedAzienda) {
      this.displayEsporta = true;
    } else {
      /*  this.messageService.add({
        severity: "warn",
        summary: "Seleziona l'azienda",
        detail: "Per poter importare i dati devi prima selezionare l'azienda nella quale vuoi importare i dati.",
      }); */
    }
  }

  showImpotaChange(event) {
    this.displayEsporta = event;
  }

  showEsportaChange(event) {
    this.displayEsporta = event;
  }
}
