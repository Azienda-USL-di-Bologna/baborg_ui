import { UtenteUtilities } from "@bds/jwt-login";
import { Component, OnInit, AfterViewInit, ViewChild, ViewChildren, QueryList, Input, EventEmitter, Output } from "@angular/core";
import { DatePipe } from "@angular/common";
import { LazyLoadEvent } from "primeng/api";
import {
  Azienda,
  StrutturaUnificata,
  Struttura,
  ENTITIES_STRUCTURE,
  getInternautaUrl,
  BaseUrlType,
  BaseUrls,
} from "@bds/internauta-model";
import { LOCAL_IT, BackendUtilityService, UtilityFunctions } from "@bds/common-tools";
import { StrutturaUnificataService } from "../../services/strutturaunificata-service";
import { Table } from "primeng/table";
import { MessageService, ConfirmationService } from "primeng/api";
import { buildLazyEventFiltersAndSorts, buildPagingConf } from "@bds/primeng-plugin";
import { STATI_STR_UNIFICATE } from "../../../environments/app-constants";
import { JwtLoginService } from "@bds/jwt-login";
import {
  FiltersAndSorts,
  FILTER_TYPES,
  AdditionalDataDefinition,
  SortDefinition,
  SORT_MODES,
  BatchOperation,
  NextSdrEntity,
  BatchOperationTypes,
  PagingConf,
} from "@bds/next-sdr";
import { DatePicker } from "primeng/datepicker";
import { Subscription } from "rxjs";

@Component({
  selector: "app-strutture-unificate",
  templateUrl: "./strutture-unificate.component.html",
  styleUrls: ["./strutture-unificate.component.scss"],
  providers: [DatePipe],
  standalone: false,
})
export class StruttureUnificateComponent implements OnInit, AfterViewInit {
  private componentDescription = "StruttureUnificateComponent";
  public loggedUser: UtenteUtilities;

  @ViewChild("dt") private _table: Table;
  @ViewChildren("calGen") private _calGen: QueryList<DatePicker>;

  @Input() stato: string;

  @Output() reloadDataEmit: EventEmitter<string> = new EventEmitter<string>();
  public cols: any[];
  public totalRecords: number;

  public dataRange: any = {};
  public localIt = LOCAL_IT;

  public newRow: boolean;
  public displayDettaglioRecordDialog: boolean;
  public displayDisattivaDialog: boolean;

  public struttureUnificate: StrutturaUnificata[];
  public strutturaUnificataPopup: StrutturaUnificata;
  public aziendaSorgente: Azienda;
  public strutturaSorgente: Struttura;
  public aziendaDestinazione: Azienda;
  public strutturaDestinazione: Struttura;
  public tipoOperazione: string;
  public datiDisattivazionePopup: any = {};
  public selectedRows: StrutturaUnificata[] = new Array<StrutturaUnificata>();
  public usaRibaltoneVeloce: boolean = false;
  public STATI = STATI_STR_UNIFICATE;

  public subscriptions: Subscription[] = [];
  private initialFiltersAndSorts: FiltersAndSorts = new FiltersAndSorts();
  private lazyLoadFiltersAndSorts: FiltersAndSorts = new FiltersAndSorts();

  private previousEvent: LazyLoadEvent;
  private pageConf: PagingConf = {
    mode: "PAGE",
    conf: {
      page: 0,
      size: 0,
    },
  };

  constructor(
    private strutturaUnificataService: StrutturaUnificataService,
    private backendUtilityService: BackendUtilityService,
    private datepipe: DatePipe,
    private confirmationService: ConfirmationService,
    private messageService: MessageService,
    public loginService: JwtLoginService
  ) {
    this.loginService.loggedUser$.subscribe((utente) => {
      this.loggedUser = utente;
      console.log("loggedUser", this.loggedUser);
      this.usaRibaltoneVeloce = utente.getUtente().aziendaLogin.parametriAzienda?.usaNuovoRibaltoneVeloce ?? false;
      console.log("usaRibaltoneVeloce", this.usaRibaltoneVeloce);
    });
  }

  ngOnInit() {
    this.cols = [
      {
        field: "dataAttivazione",
        header: "Data attivazione",
        filterMatchMode: FILTER_TYPES.not_string.equals,
        fieldType: "DateTime",
        filterWidget: "Calendar",
        ariaLabelDescription: "Colonna attivazione, Cella filtro",
        class: "column-data",
      },
      {
        field: "idStrutturaSorgente.idAzienda.descrizione",
        header: "Azienda sorgente",
        filterMatchMode: FILTER_TYPES.string.containsIgnoreCase,
        class: "column-azienda",
      },
      {
        field: "idStrutturaSorgente.nome",
        header: "Struttura sorgente",
        filterMatchMode: FILTER_TYPES.string.containsIgnoreCase,
        class: "column-struttura",
      },
      {
        field: "idStrutturaDestinazione.idAzienda.descrizione",
        header: "Azienda destinazione",
        filterMatchMode: FILTER_TYPES.string.containsIgnoreCase,
        class: "column-azienda",
      },
      {
        field: "idStrutturaDestinazione.nome",
        header: "Struttura destinazione",
        filterMatchMode: FILTER_TYPES.string.containsIgnoreCase,
        class: "column-struttura",
      },
      {
        field: "tipoOperazione",
        header: "Tipo operazione",
        filterMatchMode: FILTER_TYPES.string.containsIgnoreCase,
        class: "column-operazione",
      },
      {
        field: "dataInserimentoRiga",
        header: "Data inserimento",
        filterMatchMode: FILTER_TYPES.not_string.equals,
        fieldType: "DateTime",
        filterWidget: "Calendar",
        ariaLabelDescription: "Colonna Inserimento, Cella filtro",
        class: "column-data",
      },
    ];

    const dataDisattivazione = {
      field: "dataDisattivazione",
      header: "Data disattivazione",
      filterMatchMode: FILTER_TYPES.not_string.equals,
      fieldType: "DateTime",
      filterWidget: "Calendar",
      ariaLabelDescription: "Colonna disattivazione, Cella filtro",
      class: "column-data",
    };

    const pencil = {
      // colonna pencil
      class: "column-button",
      frozen: true,
      alignFrozen: "right",
    };

    const thrash = {
      // colonna thrash
      class: "column-button",
      frozen: true,
      alignFrozen: "right",
    };

    const deactive = {
      // colonna disattivazione
      class: "column-button",
      frozen: true,
      alignFrozen: "right",
    };

    const select = {
      // colonna selezione
      // placeHolder: true
      class: "column-checkbox",
      frozen: true,
      alignFrozen: "left",
      header: "check",
    };

    if (this.stato === this.STATI.Storico) {
      this.cols.splice(1, 0, dataDisattivazione);
    } else if (this.stato === this.STATI.Bozza) {
      this.cols.push(pencil);
      this.cols.push(thrash);
      this.cols.splice(0, 0, select);
    } else if (this.stato === this.STATI.Corrente) {
      if (this.loggedUser.isCA() || this.loggedUser.isCI()) {
        this.cols.push(deactive);
      }
      this.cols.splice(1, 0, dataDisattivazione);
    }
  }

  ngAfterViewInit() {
    // aggiungo le label aria al campo input del calendario
    const colsDate = this.cols.filter((e) => e.filterWidget === "Calendar");
    colsDate.forEach((element) => {
      const calElm = document.getElementById("CalInput_" + element.field);
      calElm.setAttribute("aria-label", element.ariaLabelDescription);
    });
  }

  calendarTooltip(field: string) {
    let tooltip: string = "";
    if (this.dataRange && this.dataRange[field]) {
      if (this.dataRange[field][0]) {
        tooltip += this.datepipe.transform(this.dataRange[field][0], "dd/MM/yyyy");
      }
      if (this.dataRange[field][1]) {
        tooltip += " - " + this.datepipe.transform(this.dataRange[field][1], "dd/MM/yyyy");
      }
    }
    return tooltip;
  }

  public handleEvent(nome: string, event) {
    switch (nome) {
      case "onLazyLoad":
        this.loadLazy(event);
        break;
      case "onRowSelect":
        console.log("row selected", this.selectedRows);
        break;
    }
  }

  private loadLazy(event: LazyLoadEvent) {
    this.loadData(event);
  }

  private loadData(event: LazyLoadEvent) {
    const functionName = "loadData";

    // mi salvo il filtro dell'evento così, se cambio struttura o azienda posso ricaricare i dati applicando quel filtro
    // in alternativa potrei svuotare i filtri al cambio di struttura e azienda
    if (event) {
      this.previousEvent = event;
      this.lazyLoadFiltersAndSorts = buildLazyEventFiltersAndSorts(event, this.cols, this.datepipe);
      this.pageConf = buildPagingConf(event);
    }
    this.initialFiltersAndSorts = this.buildInitialFiltersAndSorts(); // non so se è corretto metterlo qui o forse nel set strutturaSelezionata
    this.subscriptions.push(
      this.strutturaUnificataService
        .getData(
          ENTITIES_STRUCTURE.baborg.strutturaunificata.customProjections.StrutturaUnificataCustom,
          this.initialFiltersAndSorts,
          this.lazyLoadFiltersAndSorts,
          this.pageConf
        )
        .subscribe(
          (data) => {
            this.struttureUnificate = undefined;
            this.totalRecords = 0;
            if (data && data.results && data.page) {
              this.struttureUnificate = <StrutturaUnificata[]>data.results;
              this.totalRecords = data.page.totalElements;

              this.struttureUnificate.forEach((s) => {
                s.idStrutturaSorgente["descrizioneCustom"] =
                  s.idStrutturaSorgente.nome +
                  (s.idStrutturaSorgente.codice != null ? " [" + s.idStrutturaSorgente.codice + "]" : "");
                s.idStrutturaDestinazione["descrizioneCustom"] =
                  s.idStrutturaDestinazione.nome +
                  (s.idStrutturaDestinazione.codice != null ? " [" + s.idStrutturaDestinazione.codice + "]" : "");
              });
            }
          },
          (error) => console.log(this.componentDescription, functionName, "errore", error)
        )
    );
  }

  private buildInitialFiltersAndSorts(): FiltersAndSorts {
    const initialFiltersAndSorts = new FiltersAndSorts();

    initialFiltersAndSorts.addAdditionalData(new AdditionalDataDefinition("getDataByStato", this.stato));
    initialFiltersAndSorts.addSort(new SortDefinition("dataInserimentoRiga", SORT_MODES.desc));

    return initialFiltersAndSorts;
  }

  public onCalendarAction(event: any, field: string, action: string) {
    switch (action) {
      case "today":
        const calSel: DatePicker = this._calGen.find((e) => e.inputId === "CalInput_" + field);
        if (calSel) {
          calSel.overlayVisible = false;
        }
        break;

      case "clear":
        this._table.filter(null, field, null);
        break;

      case "select":
        if (this._calGen) {
          const calSel: DatePicker = this._calGen.find((a) => a.inputId === "CalInput_" + field);
          if (
            calSel &&
            this.dataRange &&
            this.dataRange[field].length === 2 &&
            this.dataRange[field][0] &&
            this.dataRange[field][1]
          ) {
            calSel.overlayVisible = false;
          }
        }

        event = this.dataRange[field];
        this._table.filter(event, field, null);
        break;
    }
  }

  public aziendaSorgSelezionataRecived(event) {
    // ho cambiato la selezione sull'azienda sorgente. Svuoto la struttura sorgente
    if (!event || event.id !== this.aziendaSorgente.id) {
      this.aziendaSorgente = event;
      this.strutturaUnificataPopup.idStrutturaSorgente = undefined;
    }
  }

  public strutturaSorgSelezionataRecived(event) {
    this.strutturaUnificataPopup.idStrutturaSorgente = event;
  }

  public aziendaDestSelezionataRecived(event) {
    // ho cambiato la selezione sull'azienda destinazione. Svuoto la struttura destinazione
    if (!event || event.id !== this.aziendaDestinazione.id) {
      this.aziendaDestinazione = event;
      this.strutturaUnificataPopup.idStrutturaDestinazione = undefined;
    }
  }

  public strutturaDestSelezionataRecived(event) {
    this.strutturaUnificataPopup.idStrutturaDestinazione = event;
  }

  public tipoOperazioneSelezionataRecived(event) {
    this.strutturaUnificataPopup.tipoOperazione = event;
  }

  // aggiunta/modifica Record
  showDettaglioRecordDialog(row?: StrutturaUnificata) {
    if (row) {
      // modifica record esistente
      this.newRow = false;
      this.strutturaUnificataPopup = UtilityFunctions.cloneObj(row);
      this.aziendaSorgente = this.strutturaUnificataPopup.idStrutturaSorgente.idAzienda;
      this.aziendaDestinazione = this.strutturaUnificataPopup.idStrutturaDestinazione.idAzienda;
    } else {
      // aggiunta nuovo record
      this.newRow = true;
      this.strutturaUnificataPopup = new StrutturaUnificata();
      this.aziendaSorgente = undefined;
      this.aziendaDestinazione = undefined;
    }
    this.displayDettaglioRecordDialog = true;
  }

  saveRecord() {
    if (
      !this.aziendaSorgente ||
      !this.strutturaUnificataPopup.idStrutturaSorgente ||
      !this.aziendaDestinazione ||
      !this.strutturaUnificataPopup.idStrutturaDestinazione ||
      !this.strutturaUnificataPopup.tipoOperazione
    ) {
      this.messageService.add({ severity: "warn", summary: "Attenzione", detail: "tutti i campi devono essere compilati" });
    } else {
      const unificazioneToSave = new StrutturaUnificata();
      unificazioneToSave.id = this.strutturaUnificataPopup.id;
      unificazioneToSave.idStrutturaSorgente = { id: this.strutturaUnificataPopup.idStrutturaSorgente.id } as Struttura;
      unificazioneToSave.idStrutturaDestinazione = { id: this.strutturaUnificataPopup.idStrutturaDestinazione.id } as Struttura;
      unificazioneToSave.tipoOperazione = this.strutturaUnificataPopup.tipoOperazione;
      unificazioneToSave.version = this.strutturaUnificataPopup.version;
      unificazioneToSave.dataAttivazione = this.strutturaUnificataPopup.dataAttivazione;
      unificazioneToSave.dataAccensioneAttivazione = this.strutturaUnificataPopup.dataAccensioneAttivazione;

      if (this.newRow) {
        this.subscriptions.push(
          this.strutturaUnificataService.insert(unificazioneToSave, this.datepipe).subscribe(
            (data) => {
              console.log("riga inserita correttamente", data);
              this.messageService.add({ severity: "success", summary: "OK", detail: "Record inserito con successo" });
              this.loadData(this.previousEvent);
            },
            (error) => {
              console.log("post error", error);
              this.messageService.add({
                severity: "error",
                summary: "Errore",
                detail: "Inserimento record non andato a buon fine",
              });
            }
          )
        );
      } else {
        this.confirmationService.confirm({
          message: "Confermi le modifiche?",
          accept: () => {
            this.subscriptions.push(
              this.strutturaUnificataService.update(unificazioneToSave).subscribe(
                (data) => {
                  console.log("riga aggiornata correttamente", data);
                  this.messageService.add({ severity: "success", summary: "OK", detail: "Record modificato con successo" });
                  this.loadData(this.previousEvent);
                },
                (error) => {
                  console.log("patch error", error);
                  this.messageService.add({
                    severity: "error",
                    summary: "Errore",
                    detail: "Modifica record non andata a buon fine",
                  });
                }
              )
            );
          },
          reject: () => {},
        });
      }
      this.displayDettaglioRecordDialog = false;
    }
  }

  closeDettaglioRecordDialog(): void {
    this.displayDettaglioRecordDialog = false;
  }

  // cancecellazione Record
  public deleteRecord(row: StrutturaUnificata) {
    this.confirmationService.confirm({
      message: "Confermi l'eliminazione della riga?",
      accept: () => {
        this.subscriptions.push(
          this.strutturaUnificataService.delete(row).subscribe(
            (data) => {
              console.log("riga cancellata correttamente", data);
              this.messageService.add({ severity: "success", summary: "OK", detail: "Record cancellato con successo" });
              this.loadData(this.previousEvent);
            },
            (error) => {
              console.log("delete error", error);
              this.messageService.add({
                severity: "error",
                summary: "Errore",
                detail: "Cancellazione record non andata a buon fine",
              });
            }
          )
        );
      },
      reject: () => {},
    });
    if (!this.newRow) {
    }
  }
  //Promise<void>
  // attivazione strutturaUnificata
  public async activateRecords(): Promise<void> {
    this.confirmationService.confirm({
      message: "Stai per attivare le unificazioni selezionate. Vuoi procedere?",
      accept: async () => {
        if (!this.usaRibaltoneVeloce) {
          let dataAccensione;
          await this.backendUtilityService.newDate(getInternautaUrl(BaseUrlType.Tools)).then((data) => {
            dataAccensione = data;
          });
          let dataAccensioneAttivazioneInt;
          let batchOperations: BatchOperation[] = this.selectedRows.map((item) => {
            const elementToUpdate: NextSdrEntity = {
              dataAccensioneAttivazione: dataAccensione,
              version: item.version.toString(),
            } as NextSdrEntity;
            return {
              id: item.id,
              operation: BatchOperationTypes.UPDATE,
              entityPath: BaseUrls.get(BaseUrlType.Baborg) + "/" + ENTITIES_STRUCTURE.baborg.strutturaunificata.path,
              entityBody: elementToUpdate,
            } as BatchOperation;
          });

          console.log("request batch: ", batchOperations);
          this.subscriptions.push(
            this.strutturaUnificataService.batch(batchOperations).subscribe(
              (res) => {
                this.selectedRows.forEach((bozzaSelezionata) => (bozzaSelezionata.version = res[0].entityBody.version));
                this.selectedRows = [];
                this.loadData(this.previousEvent);
                this.reloadDataEmit.emit(this.STATI.Corrente);
                this.messageService.add({ severity: "success", summary: "OK", detail: "Attivazione avvenuta con successo" });
              },
              (err) => {
                console.log("error", err);
                this.messageService.add({ severity: "error", summary: "Errore", detail: "Attivazione non andata a buon fine" });
              }
            )
          );
        } else {
          //chiamo il nuovo controller
          // this.strutturaUnificataService.activateFast(this.selectedRows.map(r => r.id)).subscribe(
          let idUnificazioni: number[] = this.selectedRows.map((r) => r.id);
          this.subscriptions.push(
            this.strutturaUnificataService.unificaFast(idUnificazioni).subscribe({
              next: () => {
                this.selectedRows = [];
                this.loadData(this.previousEvent);
                this.reloadDataEmit.emit(this.STATI.Corrente);
                this.messageService.add({ severity: "success", summary: "OK", detail: "Attivazione avvenuta con successo" });
              },
              error: (err) => {
                console.log("error", err);
                this.messageService.add({ severity: "error", summary: "Errore", detail: "Attivazione non andata a buon fine" });
              },
            })
          );
        }
      },
      reject: () => {},
    });
  }

  // disattivazione strutturaUnificata
  public showDeactivateDialog(row: any): void {
    this.datiDisattivazionePopup = {
      id: row.id,
      dataDisattivazione: row.dataDisattivazione ? row.dataDisattivazione : new Date(),
      version: row.version,
    };
    this.displayDisattivaDialog = true;
  }

  public deactivateRecord(): void {
    this.confirmationService.confirm({
      message: "Stai per disattivare questa unificazione. Vuoi procedere?",
      accept: () => {
        if (this.usaRibaltoneVeloce) {
          this.strutturaUnificataService.spegniUnificazione(this.datiDisattivazionePopup.id).subscribe(
            (data) => {
              this.loadData(this.previousEvent);
              this.reloadDataEmit.emit(this.STATI.Storico);
              this.messageService.add({ severity: "success", summary: "OK", detail: "Disattivazione avvenuta con successo" });
            },
            (error) => {
              console.log("patch error", error);
              this.messageService.add({ severity: "error", summary: "Errore", detail: "Disattivazione non andata a buon fine" });
            }
          );
        } else {
          this.strutturaUnificataService.update(this.datiDisattivazionePopup).subscribe(
            (data) => {
              this.loadData(this.previousEvent);
              this.reloadDataEmit.emit(this.STATI.Storico);
              this.messageService.add({ severity: "success", summary: "OK", detail: "Disattivazione avvenuta con successo" });
            },
            (error) => {
              console.log("patch error", error);
              this.messageService.add({ severity: "error", summary: "Errore", detail: "Disattivazione non andata a buon fine" });
            }
          );
        }
      },
      reject: () => {},
    });

    this.displayDisattivaDialog = false;
  }

  closeDisattivaDialog(): void {
    this.displayDisattivaDialog = false;
  }

  public ngOnDestroy(): void {
    if (this.subscriptions) {
      this.subscriptions.forEach((s) => s.unsubscribe());
    }
    this.subscriptions = [];
  }
}
