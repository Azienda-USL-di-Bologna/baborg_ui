import { ChangeDetectorRef, Component, OnInit, ViewChild } from "@angular/core";
import {
  Azienda,
  AziendaService,
  BaseUrlType,
  CODICI_RUOLO,
  ConfigurazioneService,
  getInternautaUrl,
  ImportazioniOrganigramma,
  MODULI_RUOLO,
} from "@bds/internauta-model";
import { BackendUtilityService } from "@bds/common-tools";
import { FiltersAndSorts, FilterDefinition, FILTER_TYPES } from "@bds/next-sdr";
import { ActivatedRoute, Router } from "@angular/router";
import { JwtLoginService, UtenteUtilities } from "@bds/jwt-login";
import { Subscription } from "rxjs";
import { MessageService } from "primeng/api";
import { FileUpload } from "primeng/fileupload";
import { HttpEvent, HttpEventType } from "@angular/common/http";
import { ManageCsvService } from "src/app/services/manage-csv.service";
import { Utils } from "src/app/utils/utils";
import { ApplicazioniService } from "src/app/services/applicazioni.service";
import { PopupImportCsvComponent } from "../popup-import-csv/popup-import-csv.component";
import { TipiNuovoImportatore, TipiVecchioImportatore } from "src/app/services/manage-csv.service";

@Component({
  selector: "app-upload-csv",
  templateUrl: "./upload-csv.component.html",
  styleUrls: ["./upload-csv.component.scss"],
  standalone: false,
})
export class UploadCsvComponent implements OnInit {
  public _aziendaSelezionata: Azienda;
  public _aziendaInput: Azienda;
  // public multiAzienda: boolean = false;

  private subscriptions: Subscription[] = [];
  private loggedUtenteUtilities: UtenteUtilities;
  public ribaltoneUsaNuovoImportatoreCSV: boolean = false;

  public tipi;
  public selectedTipo;
  public selectedTipoEsporta;

  displayImporta: boolean = false;
  displayEsporta: boolean = false;

  uploadedFile: File;
  @ViewChild("fubauto") fileUploadInput: FileUpload;
  progress: number = 0;

  private tableHeaderAnagrafica: String[] = ["email", "codice_fiscale", "nome", "cognome", "codice_matricola", "codice_ente"];

  private tableHeaderAppartenenti: String[] = [
    "data_dimissione",
    "data_assunzione",
    "username",
    "tipo_appartenenza",
    "datafi",
    "datain",
    "id_casella",
    "codice_fiscale",
    "nome",
    "cognome",
    "codice_matricola",
    "codice_ente",
  ];

  private tableHeaderResponsabili: String[] = ["codice_ente", "codice_matricola", "id_casella", "datain", "datafi", "tipo"];

  private tableHeaderStruttura: String[] = ["id_casella", "id_padre", "descrizione", "datain", "datafi", "tipo_legame", "cdazie"];

  private tableHeaderTrasformazioni: String[] = [
    "progressivo_riga",
    "id_casella_partenza",
    "id_casella_arrivo",
    "data_trasformazione",
    "motivo",
    "datain_partenza",
    "dataora_oper",
    "cdazie",
  ];

  public refreshTable: boolean = false;

  constructor(
    private configurazioneService: ConfigurazioneService,
    private manageCsvService: ManageCsvService,
    private backendUtilityService: BackendUtilityService,
    private route: ActivatedRoute,
    private aziendaService: AziendaService,
    private loginService: JwtLoginService,
    private router: Router,
    private messageService: MessageService,
    private applicazioniService: ApplicazioniService,
    private changeDetector: ChangeDetectorRef
  ) {
    this.subscriptions.push(
      this.loginService.loggedUser$.subscribe((utenteUtilities: UtenteUtilities) => {
        this.loggedUtenteUtilities = utenteUtilities;
        /* if (this.loggedUtenteUtilities.hasRole(CODICI_RUOLO.CI) ||
        (this.loggedUtenteUtilities.hasRole(CODICI_RUOLO.CA) && this.loggedUtenteUtilities.getUtente().ruoliUtentiPersona[CODICI_RUOLO.CA][MODULI_RUOLO.GENERALE].length > 1)) {
         this.multiAzienda = true;
      } */
        if (
          !this.loggedUtenteUtilities.hasRole(CODICI_RUOLO.SD) &&
          this.loggedUtenteUtilities.getUtente().ruoliUtentiPersona[CODICI_RUOLO.CA][MODULI_RUOLO.GENERALE].length === 1
        ) {
          this.loadAzienda(this.loggedUtenteUtilities.getUtente().ruoliUtentiPersona[CODICI_RUOLO.CA][MODULI_RUOLO.GENERALE]);
        }
      })
    );
  }

  ngOnInit() {
    this.applicazioniService.appNameSelection("Baborg - Caricamento CSV");
    const idAzienda = this.route.snapshot.queryParams["idAzienda"];
    if (idAzienda) {
      const filter: FiltersAndSorts = new FiltersAndSorts();
      filter.addFilter(new FilterDefinition("id", FILTER_TYPES.not_string.equals, idAzienda));
      this.aziendaService.getData(null, filter).subscribe((data) => {
        this._aziendaInput = data.results[0];
      });
    }
    //come default metto i tipi vecchi e in seguito faccio il controllo del parametro
    this.tipi = Object.entries(TipiVecchioImportatore).map(([key, value]) => ({
      label: value,
      value: key,
    }));

    //controllo il parametro
    this.subscriptions.push(
      this.configurazioneService
        .getParametriAziende("ribaltoneUsaNuovoImportatoreCSV", null, [this._aziendaSelezionata.id])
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

  public loadAzienda(codiceAzienda: string) {
    const filter: FiltersAndSorts = new FiltersAndSorts();
    filter.addFilter(new FilterDefinition("codice", FILTER_TYPES.string.equals, codiceAzienda));
    this.aziendaService.getData(null, filter).subscribe((data) => {
      this._aziendaInput = data.results[0];
    });
  }

  public aziendaSelezionataRecived(event: Azienda) {
    this._aziendaSelezionata = event;
    this.changeDetector.detectChanges();
    // console.log("Azienda selezionata è: " + this._aziendaSelezionata.codice);
  }

  onGoToRibaltone() {
    this.router.navigate(["../", "lancio"], { relativeTo: this.route });
  }
  showDialogEsportaInCsv() {
    if (this._aziendaSelezionata) {
      this.displayEsporta = true;
    } else {
      this.messageService.add({
        severity: "warn",
        summary: "Seleziona l'azienda",
        detail: "Per poter esportare i dati devi prima selezionare l'azienda della quale vuoi esportare i dati.",
      });
    }
  }

  showDialogImportaDaCsv() {
    if (this._aziendaSelezionata) {
      this.displayImporta = true;
      this.changeDetector.detectChanges();
    } else {
      this.messageService.add({
        severity: "warn",
        summary: "Seleziona l'azienda",
        detail: "Per poter importare i dati devi prima selezionare l'azienda nella quale vuoi importare i dati.",
      });
    }
  }

  onUpload(formData: FormData) {
    this.manageCsvService.uploadCsv(formData).subscribe((event: HttpEvent<any>) => {
      switch (event.type) {
        case HttpEventType.Sent:
          this.progress = 5;
          this.setProgressBarWidth(this.progress);
          // console.log("Request has been made! progress is:", this.progress);
          break;
        case HttpEventType.ResponseHeader:
          this.progress = this.progress + 5;
          this.setProgressBarWidth(this.progress);
          // console.log("Response header has been received!  progress is: ", this.progress);
          if (!event.ok && !(event.status === 200)) {
            this.messageService.add({
              severity: "error",
              summary: `Error code ${event.status}`,
              detail: "Backend Error, I dati passati per l'importazione sono assenti o non corretti.",
            });
          }
          break;
        case HttpEventType.UploadProgress:
          this.progress = this.progress + Math.round((event.loaded / event.total) * 100 - 20);
          this.setProgressBarWidth(this.progress);
          // console.log(`Uploaded! progress is: ${this.progress}%`);
          break;
        case HttpEventType.Response:
          // console.log("backend response event is: ", event);
          const res: ImportazioniOrganigramma = event.body;
          this.progress = this.progress + 10;
          this.setProgressBarWidth(this.progress);
          // console.log("Response from the backend, progress is: ", this.progress);
          this.refreshTable = true;
          setTimeout(() => {
            this.progress = 0;
            this.setProgressBarWidth(this.progress);
            this.onCloseFileUploadDialog();
            // console.log("Response from the backend, progress is: ", this.progress);

            const endString = (res.version as string).substr(0, res.dataInserimentoRiga.toString().length - 13);
            const endTime = new Date(endString).getTime();
            const startTime = new Date(
              res.dataInserimentoRiga.toString().substring(0, res.dataInserimentoRiga.toString().length - 13)
            ).getTime();
            const executionTime = endTime - startTime;
            const showTime = this.msToTime(executionTime);
            console.log(res.version, res.dataInserimentoRiga.toString(), endTime, startTime, executionTime, showTime);
            if (res.esito === "Ok") {
              this.messageService.add({
                severity: "success",
                summary: `Esito ${res.esito}`,
                detail: `Il file ${res.nomeFile} è stato caricato. Durata ${showTime}`,
              });
            } else if (res.esito === "Errore Bloccante") {
              this.messageService.add({
                severity: "error",
                summary: `Esito ${res.esito}`,
                detail: `Il file ${res.nomeFile} non è stato caricato.
                I dati passati per l'importazione sono assenti o il csv è malformato.
                Ricontrolla il file e poi ritenta l'importazione. Durata ${showTime}`,
                life: 5000,
              });
            } else if (res.esito === "Bloccante Righe") {
              this.messageService.add({
                severity: "error",
                summary: `Esito ${res.esito}`,
                detail: `Il file ${res.nomeFile} non è stato caricato.
                  I dati passati per l'importazione incorretti.
                  Righe caricate minori delle righe sul DB. Durata ${showTime}`,
                life: 5000,
              });
            } else if (res.esito === "Anomalia") {
              this.messageService.add({
                severity: "error",
                summary: `Esito ${res.esito}`,
                detail: `Il file ${res.nomeFile} è stato caricato, ma contiene alcuni errori.
                Controlla il file degli errori per verificare gli errori. Durata ${showTime}`,
                life: 5000,
              });
            } else {
              this.messageService.add({
                severity: "error",
                summary: `Esito ${res.esito}`,
                detail: `Errore generico verifica i CSV importati e confrontali con l'esportazione delle tabelle.
                Durata ${showTime}`,
                life: 5000,
              });
            }
            this.refreshTable = false;
          }, 7000);
      }
    });
  }

  private msToTime(duration) {
    const milliseconds = duration < 1000 ? duration : Math.floor((duration % 1000) / 100),
      seconds = Math.floor((duration / 1000) % 60),
      minutes = Math.floor((duration / (1000 * 60)) % 60),
      hours = Math.floor((duration / (1000 * 60 * 60)) % 24);

    const h = hours < 10 ? "0" + hours : hours,
      m = minutes < 10 ? "0" + minutes : minutes,
      s = seconds < 10 ? "0" + seconds : seconds;

    return h + ":" + m + ":" + s + "." + milliseconds;
  }

  setProgressBarWidth(progress: number) {
    const progressBar = document.querySelector("div.p-progressbar-value.p-progressbar-value-animate");
    // console.log("update progressBar width", progressBar);
    progressBar.setAttribute("style", `width: ${progress}%; display: block;`);
  }

  isValidCsvFile(file: File) {
    // console.log("Inside isValidCsvFile: ", file.name.endsWith(".csv"));
    return file.name.endsWith(".csv");
  }

  getHeaderArray(csvRecordsArray: any, delimiter?: string) {
    const csvDelimiter = delimiter || ";";
    const header = csvRecordsArray[0].split(csvDelimiter);
    const headerArray = [];
    for (let i = 0; i < header.length; i++) {
      headerArray.push(header[i].replace(/"/g, "").toLowerCase().trim());
    }
    return headerArray;
  }

  beforeUploadCheckHeader(event) {
    // check if field AZIENDA is selected
    if (this._aziendaSelezionata) {
      // check if field TIPO is selected
      if (this.selectedTipo) {
        for (const file of event.files) {
          this.uploadedFile = file;
        }
        // check if uploaded FILE is CSV
        if (this.isValidCsvFile(this.uploadedFile)) {
          const formData = new FormData();
          // populate form data with
          formData.append("codiceAzienda", this._aziendaSelezionata.codice);
          formData.append("idAzienda", this._aziendaSelezionata.id.toString());
          formData.append("tipo", this.selectedTipo.value);
          formData.append("file", this.uploadedFile);
          formData.append("fileName", this.uploadedFile.name);

          const reader = new FileReader();
          reader.readAsText(this.uploadedFile);

          reader.onload = () => {
            const csvData = reader.result;
            const csvRecordsArray = (<string>csvData).split(/\r\n|\n/);
            const csvHeaderRow = this.getHeaderArray(csvRecordsArray);

            if (this.selectedTipo.value === "APPARTENENTI") {
              // check if the csv HEADER of the file is inserted correctly
              if (this.checkIfTwoArraysMatch(csvHeaderRow, this.tableHeaderAppartenenti)) {
                // console.log("before onUpload APPARTENENTI");
                this.onUpload(formData);
              } else {
                // if csv HEADER is not correctly inserted, show warn message and clear FILE INPUT
                this.messageService.add({
                  severity: "warn",
                  summary: "Importa solo CSV",
                  detail: "Sembrerebbe che l'header inserito non corrisponda al Tipo selezionato.",
                });
                this.fileUploadInput.clear();
              }
            }
            if (this.selectedTipo.value === "RESPONSABILI") {
              // check if the csv HEADER of the file is inserted correctly
              if (this.checkIfTwoArraysMatch(csvHeaderRow, this.tableHeaderResponsabili)) {
                // console.log("before onUpload RESPONSABILI");
                this.onUpload(formData);
              } else {
                // if csv HEADER is not correctly inserted, show warn message and clear FILE INPUT
                this.messageService.add({
                  severity: "warn",
                  summary: "Importa solo CSV",
                  detail: "Sembrerebbe che l'header inserito non corrisponda al Tipo selezionato.",
                });
                this.fileUploadInput.clear();
              }
            }
            if (this.selectedTipo.value === "STRUTTURE") {
              // check if the csv HEADER of the file is inserted correctly
              if (this.checkIfTwoArraysMatch(csvHeaderRow, this.tableHeaderStruttura)) {
                // console.log("before before onUpload STRUTTURA");
                this.onUpload(formData);
              } else {
                // if csv HEADER is not correctly inserted, show warn message and clear FILE INPUT
                this.messageService.add({
                  severity: "warn",
                  summary: "Importa solo CSV",
                  detail: "Sembrerebbe che l'header inserito non corrisponda al Tipo selezionato.",
                });
                this.fileUploadInput.clear();
              }
            }
            if (this.selectedTipo.value === "TRASFORMAZIONI") {
              // check if the csv HEADER of the file is inserted correctly
              if (this.checkIfTwoArraysMatch(csvHeaderRow, this.tableHeaderTrasformazioni)) {
                // console.log("before formData");
                this.onUpload(formData);
              } else {
                // if csv HEADER is not correctly inserted, show warn message and clear FILE INPUT
                this.messageService.add({
                  severity: "warn",
                  summary: "Importa solo CSV",
                  detail: "Sembrerebbe che l'header inserito non corrisponda al Tipo selezionato.",
                });
                this.fileUploadInput.clear();
              }
            }
            if (this.selectedTipo.value === "ANAGRAFICHE") {
              // check if the csv HEADER of the file is inserted correctly
              if (this.checkIfTwoArraysMatch(csvHeaderRow, this.tableHeaderAnagrafica)) {
                // console.log("before formData");
                this.onUpload(formData);
              } else {
                // if csv HEADER is not correctly inserted, show warn message and clear FILE INPUT
                this.messageService.add({
                  severity: "warn",
                  summary: "Importa solo CSV",
                  detail: "Sembrerebbe che l'header inserito non corrisponda al Tipo selezionato.",
                });
                this.fileUploadInput.clear();
              }
            }
          };

          reader.onerror = () => {
            this.messageService.add({
              severity: "warn",
              summary: "Errore nella letura CSV",
              detail: "Non è stato possibile leggere il file CSV, riprova.",
            });
            this.fileUploadInput.clear();
          };
        } else {
          // if field uploaded FILE is not CSV, show warn message and clear FILE INPUT
          this.messageService.add({
            severity: "warn",
            summary: "Importa solo CSV",
            detail: "Per poter importare i dati devi inserire un file CSV.",
          });
          this.fileUploadInput.clear();
        }
      } else {
        // if field TIPO is not selected, show warn message and clear FILE INPUT
        this.messageService.add({
          severity: "warn",
          summary: "Seleziona Tipo",
          detail: "Per poter importare i dati devi prima selezionare il Tipo.",
        });
        this.fileUploadInput.clear();
      }
    } else {
      // if field AZIENDA is not selected, show warn message and clear FILE INPUT
      this.messageService.add({
        severity: "warn",
        summary: "Seleziona l'azienda",
        detail: "Per poter importare i dati devi prima selezionare l'azienda nella quale vuoi importare i dati.",
      });
      this.fileUploadInput.clear();
    }
  }

  checkIfTwoArraysMatch(arr1, arr2) {
    if (arr1.length !== arr2.length) return false;
    // for (let i = 0; i < arr1.length; i++) {
    //   if (!arr2.includes((arr1[i].trim().toLowerCase()))) return false;
    // }
    return true;
  }

  onDonwloadCSVFileDialog(idAzienda: number, tipo: string, codice: string) {
    this.manageCsvService.csvDownloadFileOldRibaltone(idAzienda, tipo).subscribe(async (response) => {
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
    });
    this.displayEsporta = false;
    this.selectedTipo = null;
  }

  onCloseFileUploadDialog() {
    this.displayImporta = false;
    this.selectedTipo = null;
    this.fileUploadInput.clear();
  }
  onCloseFileDownloadDialog() {
    this.displayEsporta = false;
    this.selectedTipo = null;

    this.selectedTipoEsporta = null;
  }
}

// enum Tipo {
//   APPARTENENTI = "APPARTENENTI",
//   RESPONSABILI = "RESPONSABILI",
//   STRUTTURA = "STRUTTURA",
//   TRASFORMAZIONI = "TRASFORMAZIONI"
// }
