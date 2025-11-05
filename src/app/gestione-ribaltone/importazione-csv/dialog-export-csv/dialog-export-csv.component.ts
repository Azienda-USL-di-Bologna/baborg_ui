import { HttpClient } from "@angular/common/http";
import { Component, EventEmitter, Input, Output } from "@angular/core";
import { BackendUtilityService } from "@bds/common-tools";
import { Azienda, BaseUrlType, ConfigurazioneService, getInternautaUrl } from "@bds/internauta-model";
import { MessageService } from "primeng/api";
import { FileUploadModule } from "primeng/fileupload";
import { BaborgCommonModule } from "src/app/baborg-common.module";
import { ManageCsvService, TipiNuovoImportatore, TipiVecchioImportatore } from "src/app/services/manage-csv.service";
import { Utils } from "src/app/utils/utils";

@Component({
  selector: "app-dialog-export-csv",
  imports: [BaborgCommonModule, FileUploadModule],
  templateUrl: "./dialog-export-csv.component.html",
  styleUrl: "./dialog-export-csv.component.scss",
  standalone: true,
})
export class DialogExportCsvComponent {
  public _azienda = null;
  private _tipi: any[] = null;
  public ribaltoneUsaNuovoImportatoreCSV: boolean = false;
  public subscriptions = [];
  public separatore: string = ";";
  public refreshTable: boolean = false;
  progress: number = 0;

  private _selectedTipo: any = null;
  public uploadedFile: File;

  @Output() displayChange = new EventEmitter<boolean>();

  public _display: boolean = false;

  @Input() set tipi(value: any[]) {
    this._tipi = value;
  }

  get tipi() {
    return this._tipi;
  }

  @Input() set display(value: boolean) {
    this._display = value;
  }

  get display() {
    return this._display;
  }

  @Input() set selectedTipo(value: any) {
    this._selectedTipo = value;
  }

  get selectedTipo() {
    return this._selectedTipo;
  }

  @Input() set azienda(value: Azienda) {
    if (value) {
      this._azienda = value;
      this.loadTipi();
    }
  }

  get azienda() {
    return this._azienda;
  }
  constructor(
    private backendUtilityService: BackendUtilityService,
    private manageCsvService: ManageCsvService,
    private configurazioneService: ConfigurazioneService,
    protected http: HttpClient,
    private messageService: MessageService
  ) {}
  ngOnInit() {}

  onDonwloadCSVFileDialog(idAzienda: number, tipo: string, codice: string) {
    this.subscriptions.push(
      this.manageCsvService.csvDownloadFileNewRibaltone(idAzienda, tipo).subscribe(async (response) => {
        //new date qui è accettabile
        let data;
        await this.backendUtilityService.newDate(getInternautaUrl(BaseUrlType.Tools)).then((dataInt) => {
          data = dataInt;
        });
        const mes = data.getMonth() + 1;
        const mese = (mes > 9 ? "" : "0") + mes;
        const giorno = (data.getDate() > 9 ? "" : "0") + data.getDate();
        Utils.downLoadFile(
          response,
          "application/vnd.ms-excel",
          data.getFullYear().toString() +
            mese.toString() +
            giorno.toString() +
            "_" +
            data.getHours().toString() +
            "-" +
            data.getMinutes().toString() +
            "-" +
            data.getSeconds().toString() +
            "_" +
            tipo +
            "_" +
            codice +
            ".csv",
          false
        );
      })
    );
    this.onCloseDialog();
  }

  public loadTipi() {
    //come default metto i tipi vecchi e in seguito faccio il controllo del parametro
    this.tipi = Object.entries(TipiVecchioImportatore).map(([key, value]) => ({
      label: value,
      value: key,
    }));

    //controllo il parametro
    this.subscriptions.push(
      this.configurazioneService
        .getParametriAziende("ribaltoneUsaNuovoImportatoreCSV", null, [this.azienda.id])
        .subscribe((parametri: any) => {
          for (const parametro of parametri) {
            if (parametro.valore == "true") {
              this.ribaltoneUsaNuovoImportatoreCSV = JSON.parse(parametro.valore);

              //a seconda del valore del parametro cambio la lista di tipi import
              if (this.ribaltoneUsaNuovoImportatoreCSV) {
                this.tipi = Object.entries(TipiNuovoImportatore).map(([key, value]) => ({
                  label: value,
                  value: key,
                }));
              }
            }
          }
        })
    );
  }

  //funzione per usare toastMessage più velocemente nel codice
  public toastFeedback(severity: "error" | "success" | "warn" | "info", summary: string, detail: string) {
    this.messageService.add({
      key: "toastFeedbackPopup",
      severity: severity,
      summary: summary,
      detail: detail,
    });
  }

  setProgressBarWidth(progress: number) {
    const progressBar = document.querySelector("div.p-progressbar-value.p-progressbar-value-animate");
    // console.log("update progressBar width", progressBar);
    progressBar.setAttribute("style", `width: ${progress}%; display: block;`);
  }
  ngOnDestroy() {
    if (this.subscriptions && this.subscriptions.length > 0) {
      this.subscriptions.forEach((s) => s.unsubscribe());
      this.subscriptions = [];
    }
  }

  public onCloseDialog() {
    this.selectedTipo = null;
    this.display = false;
    this.displayChange.emit(false);
  }
}
