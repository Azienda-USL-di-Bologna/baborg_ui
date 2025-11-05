import { HttpClient, HttpEvent, HttpEventType } from "@angular/common/http";
import { ChangeDetectorRef, Component, EventEmitter, Input, Output, ViewChild } from "@angular/core";
import { Azienda, ConfigurazioneService, ImportazioniOrganigramma, Utente } from "@bds/internauta-model";
import { MessageService } from "primeng/api";
import { FileUpload, FileUploadModule } from "primeng/fileupload";
import { BaborgCommonModule } from "src/app/baborg-common.module";
import { ManageCsvService, TipiNuovoImportatore, TipiVecchioImportatore } from "src/app/services/manage-csv.service";
import { ConfigRibaltoneView } from "../../gestione-ribaltone-shared-service.service";
import { JwtLoginService, UtenteUtilities } from "@bds/jwt-login";

@Component({
  selector: "app-dialog-import-csv",
  imports: [BaborgCommonModule, FileUploadModule],
  templateUrl: "./dialog-import-csv.component.html",
  styleUrl: "./dialog-import-csv.component.scss",
  standalone: true,
})
export class DialogImportCsvComponent {
  public _azienda = null;
  private _tipi: any[] = null;
  public _usaNuovoRibaltone: boolean = null;
  public subscriptions = [];
  public separatore: string = ";";
  public refreshTable: boolean = false;
  public importazioneInCorso: boolean = false;
  progress: number = 0;
  private tableHeaderAnagrafica: String[] = ["email", "codice_fiscale", "nome", "cognome", "codice_matricola", "codice_ente"];
  private tableHeaderStruttura: String[] = ["id_casella", "id_padre", "descrizione", "datain", "datafi", "tipo_legame", "cdazie"];
  private loggedUtenteUtilities: UtenteUtilities;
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

  private _selectedTipo: any = null;
  public uploadedFile: File;

  @ViewChild("fubauto") fileUploadInput: FileUpload;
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

  @Input() set usaNuovoRibaltone(value: boolean) {
    this._usaNuovoRibaltone = value;
  }

  get usaNuovoRibaltone() {
    return this._usaNuovoRibaltone;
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
    private manageCsvService: ManageCsvService,
    private configurazioneService: ConfigurazioneService,
    protected http: HttpClient,
    private messageService: MessageService,
    private loginService: JwtLoginService,
    private changeDetector: ChangeDetectorRef
  ) {}
  ngOnInit() {
    this.subscriptions.push(
      this.loginService.loggedUser$.subscribe((utenteUtilities: UtenteUtilities) => {
        this.loggedUtenteUtilities = utenteUtilities;
      })
    );
  }

  public loadTipi() {
    //come default metto i tipi vecchi e in seguito faccio il controllo del parametro
    this.tipi = Object.entries(TipiVecchioImportatore).map(([key, value]) => ({
      label: value,
      value: key,
    }));

    if (this.usaNuovoRibaltone === null) {
      //controllo il parametro
      this.subscriptions.push(
        this.configurazioneService
          .getParametriAziende("ribaltoneUsaNuovoImportatoreCSV", null, [this.azienda.id])
          .subscribe((parametri: any) => {
            for (const parametro of parametri) {
              if (parametro.valore == "true") {
                this.usaNuovoRibaltone = JSON.parse(parametro.valore);
                this.changeDetector.detectChanges(); //sennò l'interfaccia vede null e non vede che è cambiato il valore

                //a seconda del valore del parametro cambio la lista di tipi import
                if (this.usaNuovoRibaltone) {
                  this.tipi = Object.entries(TipiNuovoImportatore).map(([key, value]) => ({
                    label: value,
                    value: key,
                  }));
                }
              }
            }
          })
      );
    } else {
      //a seconda del valore del parametro cambio la lista di tipi import
      if (this.usaNuovoRibaltone) {
        this.tipi = Object.entries(TipiNuovoImportatore).map(([key, value]) => ({
          label: value,
          value: key,
        }));
      }
    }
  }

  public nuovoImportCsv(formData: FormData) {
    /*  const params: HttpParams = new HttpParams()
      .set("codiceAzienda", this.azienda.codice)
      .set("csv", this.azienda.codice)
      .set("tipologia", this.selectedTipo)
      .set("separatore", this.separatore); */
    let a: boolean = true;
    if (formData) {
      this.subscriptions.push(
        this.manageCsvService.newUploadCsv(formData).subscribe({
          next: (res) => {
            if (res && res == true) {
              //this.refreshData();
              this.toastFeedback("success", "Import avvenuto con successo", null);
            } else {
              const user: Utente = res as Utente;
              if (user) {
                this.toastFeedback("warn", "é già in corso un'importazione csv da parte di " + user.idPersona.descrizione, null);
              }
            }
            this.importazioneInCorso = false;
          },
          error: (err) => {
            this.importazioneInCorso = false;
            this.toastFeedback("error", "Errore nell'import del file", err.error || "Errore sconosciuto");
          },
        })
      );
    }
  }

  beforeUploadCheckHeader(event) {
    // check if field AZIENDA is selected
    if (this.azienda) {
      // check if field TIPO is selected
      if (this.selectedTipo) {
        for (const file of event.files) {
          this.uploadedFile = file;
        }
        // check if uploaded FILE is CSV
        if (this.isValidCsvFile(this.uploadedFile)) {
          //nuovo o vecchio import?
          if (this.usaNuovoRibaltone) {
            //nuovo import
            this.importazioneInCorso = true;

            const ribaltoneConf: ConfigRibaltoneView = JSON.parse(
              this.loggedUtenteUtilities.getUtente().aziendeAttive.filter((a) => a.id === this.azienda.id)[0].parametriAzienda
                .ribaltoneConf
            ) as ConfigRibaltoneView;
            const formData = new FormData();
            formData.append("idSelectedConfiguration", ribaltoneConf.fonteSelezionata);
            formData.append("codiceAzienda", this.azienda.codice);
            formData.append("tipologia", this.selectedTipo.value);
            formData.append("csv", this.uploadedFile);
            formData.append("separatore", this.separatore);

            this.nuovoImportCsv(formData);
          } else {
            const formData = new FormData();
            //vecchio import
            formData.append("codiceAzienda", this.azienda.codice);
            formData.append("idAzienda", this.azienda.id.toString());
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
          }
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
  getHeaderArray(csvRecordsArray: any, delimiter?: string) {
    const csvDelimiter = delimiter || ";";
    const header = csvRecordsArray[0].split(csvDelimiter);
    const headerArray = [];
    for (let i = 0; i < header.length; i++) {
      headerArray.push(header[i].replace(/"/g, "").toLowerCase().trim());
    }
    return headerArray;
  }
  isValidCsvFile(file: File) {
    // console.log("Inside isValidCsvFile: ", file.name.endsWith(".csv"));
    return file.name.endsWith(".csv");
  }
  checkIfTwoArraysMatch(arr1, arr2) {
    if (arr1.length !== arr2.length) return false;
    // for (let i = 0; i < arr1.length; i++) {
    //   if (!arr2.includes((arr1[i].trim().toLowerCase()))) return false;
    // }
    return true;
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
  //funzione per usare toastMessage più velocemente nel codice
  public toastFeedback(severity: "error" | "success" | "warn" | "info", summary: string, detail: string) {
    this.messageService.add({
      key: "toastFeedbackPopup",
      severity: severity,
      summary: summary,
      detail: detail,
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
  ngOnDestroy() {
    if (this.subscriptions && this.subscriptions.length > 0) {
      this.subscriptions.forEach((s) => s.unsubscribe());
      this.subscriptions = [];
    }
  }

  public onCloseFileUploadDialog() {
    this.selectedTipo = null;
    this.fileUploadInput.clear();
    this.display = false;
    this.displayChange.emit(false);
  }
}
