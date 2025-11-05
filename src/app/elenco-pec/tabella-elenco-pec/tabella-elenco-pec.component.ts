import { Component, OnInit, ViewChild } from "@angular/core";
import {
  FILTER_TYPES,
  PagingConf,
  FiltersAndSorts,
  AdditionalDataDefinition,
  SORT_MODES,
  SortDefinition,
  FilterDefinition,
} from "@bds/next-sdr";
import { PecService } from "src/app/services/pec.service";
import {
  ENTITIES_STRUCTURE,
  Azienda,
  CODICI_RUOLO,
  AZIENDA_CORRENTE,
  PecAzienda,
  Pec,
  MODULI_RUOLO,
  PecProvider,
} from "@bds/internauta-model";
import { buildLazyEventFiltersAndSorts } from "@bds/primeng-plugin";
import { LazyLoadEvent, MessageService } from "primeng/api";
import { DatePipe } from "@angular/common";
import { Table } from "primeng/table";
import { JwtLoginService, UtenteUtilities } from "@bds/jwt-login";
import { Subscription } from "rxjs";
import { PecValidations } from "src/app/validations/PecValidations";
import { PecProviderService } from "src/app/services/pec-provider.service";
import { CsvExtractor, UtilityFunctions } from "@bds/common-tools";

@Component({
  selector: "app-tabella-elenco-pec",
  templateUrl: "./tabella-elenco-pec.component.html",
  styleUrls: ["./tabella-elenco-pec.component.scss"],
  standalone: false,
})
export class TabellaElencoPecComponent implements OnInit {
  @ViewChild("dtElencoPec") private _table: Table;
  public _cols: any[];
  public _value: Pec[];
  public _totalRecords: number;
  public _rows = 10;
  public _aziendaFilter: any = null;
  public _strutturaFilter: any;
  public _utenteFilter: any;
  private additionalDataCustomQueryParams: AdditionalDataCustomQueryParamsStructure = {};
  private previousEvent: LazyLoadEvent = null;
  public _loading = false;
  private subscriptions: Subscription[] = [];
  private loggedUtenteUtilities: UtenteUtilities;
  public _aziendaIniziale: any = null;
  public _comboAziendeReadOnly = true;
  public _hoPermessiPerQuestoComponenente = false;
  public _displayDetailDialog = false;
  public _displayFlagImportPec = false;
  public _detailDialogEntity: any;
  public _detailEditEntityRow: Pec;
  public _detailDialogMode: string;
  public exportCsvInProgress: boolean = false;
  public messagesPolicy = [
    { label: "Non cancellare i messaggi originali", value: 0 },
    { label: "Sposta in una cartella di backup i messaggi originali", value: 1 },
    { label: "Cancella i messaggi originali", value: 2 },
  ];
  public _gestoriDialogVisible: boolean = false;
  public _gestoriDialogPec: Pec;
  public _gestoriDialogAzienda: Azienda;
  private _gestoriDialogAggiornati: boolean = false;
  public _noAziendaGestoriWarningDialogVisible = false;
  public _mostraRegolePassword = false;
  public toggleShowPasword = false;
  public suggestionsProvider: PecProvider[];

  constructor(
    private pecService: PecService,
    private datepipe: DatePipe,
    private loginService: JwtLoginService,
    private messageService: MessageService,
    public pecProviderService: PecProviderService
  ) {
    this.subscriptions.push(
      this.loginService.loggedUser$.subscribe((utenteUtilities: UtenteUtilities) => {
        this.loggedUtenteUtilities = utenteUtilities;
        console.log(this.loggedUtenteUtilities);
      })
    );
  }

  ngOnInit() {
    this._cols = [
      {
        field: "indirizzo",
        header: "Indirizzo",
        filterMatchMode: FILTER_TYPES.string.containsIgnoreCase,
        fieldType: "string",
        style: {
          minWidth: "25rem",
          width: "25rem",
          maxWidth: "25rem",
        },
      },
      {
        field: "attiva",
        header: "Attiva",
        filterMatchMode: FILTER_TYPES.not_string.equals,
        fieldType: "boolean",
        style: {
          width: "7rem",
          maxWidth: "7rem",
          minWidth: "7rem",
        },
        class: "attiva-column",
      },
      /*  {
        field: "messagePolicy",
        header: "Policy",
        filterMatchMode: FILTER_TYPES.not_string.equals,
        fieldType: "number",
        style: {
          width: "6.25rem",
          maxWidth: "6.25rem",
        },
      },
      {
        field: "perRiservato",
        header: "Per riservato",
        filterMatchMode: FILTER_TYPES.not_string.equals,
        fieldType: "boolean",
        style: {
          width: "6.25rem",
          maxWidth: "6.25rem",
        },
      }, */
      {
        field: "aziende",
        header: "Aziende associate",
        filterMatchMode: FILTER_TYPES.string.containsIgnoreCase,
        fieldType: "object",
        style: {
          width: "18rem",
          maxWidth: "18rem",
          minWidth: "18rem",
        },
        addtionalInfoCsv: {
          type: "list",
          arrayField: "pecAziendaList",
          objectField: "idAzienda.descrizione",
          token: ", ",
        },
      },
      /* {
        field: "strutture",
        header: "Strutture associate",
        filterMatchMode: FILTER_TYPES.string.containsIgnoreCase,
        fieldType: "object",
        addtionalInfoCsv: {
          type: "list",
          arrayField: "strutture",
          objectField: "nome",
          token: ", ",
        },
      }, */
      {
        field: "gestori",
        header: "Gestori",
        filterMatchMode: FILTER_TYPES.not_string.equals,
        fieldType: "object",
        addtionalInfoCsv: {
          type: "list",
          arrayField: "gestori",
          objectField: "descrizione",
          token: ", ",
        },
        class: "gestori-column",
        style: {
          width: "30rem",
          maxWidth: "30rem",
          minWidth: "30rem",
        },
      },
    ];
    this.buildInitialAziendaFilter();
    if (this.loggedUtenteUtilities.isSD()) {
      this._displayFlagImportPec = true;
    }
  }

  public completeMethodProvider(event) {
    const filtersAndSorts: FiltersAndSorts = new FiltersAndSorts();
    if (event.query && event.query !== "") {
      filtersAndSorts.addFilter(new FilterDefinition("descrizione", FILTER_TYPES.string.containsIgnoreCase, event.query));
    }
    this.pecProviderService.getData(null, filtersAndSorts).subscribe(
      (data) => {
        if (data && data.results) {
          this.suggestionsProvider = data.results;
        }
      },
      (err) => {
        console.log("errore nel recupero dei provider");
      }
    );
  }

  public handleEvent(nome: string, event) {
    console.log(nome, event);
    switch (nome) {
      case "onLazyLoad":
        this.loadData(event);
        break;
    }
  }

  private loadData(event?: LazyLoadEvent) {
    this._loading = true;
    // se non passo l'event tengo quello precedente, perchè voglio tenere i filtri. Però devo resettare la paginazione
    if (event) {
      if (this.previousEvent && this.previousEvent.first && event.first) {
        if (this.previousEvent.first === event.first) {
          event.first = 0;
        }
      }
      this.previousEvent = event;
    } else {
      if (this.previousEvent && this.previousEvent.first) {
        this.previousEvent.first = 0;
        this._table.first = 0;
      }
    }
    this.pecService
      .getData(
        ENTITIES_STRUCTURE.baborg.pec.customProjections.PecPlainWithStruttureAndGestoriCustom,
        this.buildFilterAndSorts(),
        buildLazyEventFiltersAndSorts(this.previousEvent, this._cols, this.datepipe),
        this.buildPageConfig(this.previousEvent)
      )
      .subscribe((res) => {
        this._value = res.results;
        this._totalRecords = res.page.totalElements;
        this._loading = false;
      });
  }

  private buildFilterAndSorts(): FiltersAndSorts {
    const filtersAndSorts: FiltersAndSorts = new FiltersAndSorts();
    filtersAndSorts.addSort(new SortDefinition("indirizzo", SORT_MODES.asc));
    filtersAndSorts.addAdditionalData(new AdditionalDataDefinition("OperationRequested", "LoadDataPerInterfacciaElencoPec"));
    filtersAndSorts.addFilter(new FilterDefinition("ignoraInterfaccia", FILTER_TYPES.not_string.equals, false));
    this.buildAdditionalDataCustomQueryParams(filtersAndSorts);
    return filtersAndSorts;
  }

  private buildPageConfig(event): PagingConf {
    let page = 0;
    let size = this._rows;
    if (event) {
      page = event.first / event.rows;
      size = event.rows;
    }
    const pageConf: PagingConf = {
      conf: {
        page: page,
        size: size,
      },
      mode: "PAGE",
    };
    return pageConf;
  }

  public buildAziende(row) {
    let aziendeString = "";
    for (const key in row.pecAziendaList) {
      if (row.pecAziendaList.hasOwnProperty(key)) aziendeString += row.pecAziendaList[key]["idAzienda"]["descrizione"] + ", ";
    }
    return aziendeString !== "" ? aziendeString.substr(0, aziendeString.length - 2) : " - ";
  }

  public buildStrutture(row) {
    let struttureString = "";
    for (const key in row.strutture) {
      if (row.strutture.hasOwnProperty(key))
        struttureString +=
          row.strutture[key]["nome"] +
          (row.strutture[key]["isPermessoPecPrincipale"] ? " [P]" : "") +
          (row.strutture[key]["propagaPermessoPec"] ? " (e sotto strutture)" : "") +
          ", ";
    }
    return struttureString !== "" ? struttureString.substr(0, struttureString.length - 2) : " - ";
  }

  public buildGestori(row) {
    let gestoriString = "";
    for (const key in row.gestori) {
      if (row.gestori.hasOwnProperty(key)) gestoriString += row.gestori[key]["descrizione"] + ", ";
    }
    return gestoriString !== ""
      ? gestoriString.substr(0, gestoriString.length - 2)
      : "Nessun gestore presente, clicca qui per inserirne";
  }

  private buildInitialAziendaFilter() {
    if (!this.loggedUtenteUtilities.hasRole(CODICI_RUOLO.SD)) {
      if (this.loggedUtenteUtilities.hasRole(CODICI_RUOLO.CA)) {
        this._hoPermessiPerQuestoComponenente = true;
        if (this.loggedUtenteUtilities.hasRole(CODICI_RUOLO.CA, AZIENDA_CORRENTE)) {
          this._aziendaIniziale = this.loggedUtenteUtilities.getUtente().aziendaLogin;
        } else {
          const codiceAziendaCA =
            this.loggedUtenteUtilities.getUtente().ruoliUtentiPersona[CODICI_RUOLO.CA][MODULI_RUOLO.GENERALE][0];
          this._aziendaIniziale = this.loggedUtenteUtilities.getUtente().aziende.filter((a) => (a.codice = codiceAziendaCA));
        }
      }
    } else {
      this._hoPermessiPerQuestoComponenente = true;
      // questo è  il caricamento iniziale nel caso di CI (non gli ho settato l'azienda)
      this.loadData();
      this._comboAziendeReadOnly = false;
    }
  }

  public filterComboChange(nome: string, event) {
    console.log(nome, event);
    if (nome === "aziende") {
      this._aziendaFilter = event;
      if (this._aziendaFilter === null) {
        this._strutturaFilter = this._utenteFilter = null;
      }
    } else if (nome === "strutture") {
      this._strutturaFilter = event;
    } else if (nome === "gestori") {
      this._utenteFilter = event;
    }

    this.createAdditionalDataCustomQueryParams();

    setTimeout(() => {
      // questo è anche il caricamento iniziale nel caso di CA (gli ho settato l'azienda nel filtro e arriva qua)
      this.loadData();
    }, 0);
  }

  private createAdditionalDataCustomQueryParams() {
    if (this._aziendaFilter) {
      this.additionalDataCustomQueryParams.idAzienda = new AdditionalDataDefinition("idAzienda", this._aziendaFilter.id);
    } else {
      this.additionalDataCustomQueryParams.idAzienda = null;
    }
    if (this._strutturaFilter) {
      this.additionalDataCustomQueryParams.idStruttura = new AdditionalDataDefinition("idStruttura", this._strutturaFilter.id);
    } else {
      this.additionalDataCustomQueryParams.idStruttura = null;
    }
    if (this._utenteFilter) {
      this.additionalDataCustomQueryParams.idPersona = new AdditionalDataDefinition(
        "idPersona",
        this._utenteFilter.idUtente.idPersona.id
      );
    } else {
      this.additionalDataCustomQueryParams.idPersona = null;
    }
  }

  private buildAdditionalDataCustomQueryParams(filtersAndSorts: FiltersAndSorts) {
    for (const key in this.additionalDataCustomQueryParams) {
      if (this.additionalDataCustomQueryParams[key]) {
        filtersAndSorts.addAdditionalData(this.additionalDataCustomQueryParams[key]);
      }
    }
  }

  public possoModificareRow(row: any) {
    if (!row.pecAziendaList || row.pecAziendaList.length === 0) {
      return true;
    } else if (this.loggedUtenteUtilities.hasRole(CODICI_RUOLO.SD)) {
      return true;
    } else {
      const aziendePec: string[] = row.pecAziendaList.map((pa) => pa.idAzienda.codice);
      const found = this.loggedUtenteUtilities
        .getUtente()
        .ruoliUtentiPersona["CA"][MODULI_RUOLO.GENERALE].some((a) => aziendePec.indexOf(a) >= 0);
      if (found) {
        return true;
      } else {
        return false;
      }
    }
  }

  public startEditRow(row: Pec, operation: string) {
    console.log("startEditRow", operation);
    this._detailDialogMode = operation;
    if (operation === "INSERT") {
      this._detailDialogEntity = {
        attiva: false,
        perRiservato: false,
        publicataIPA: false,
        massiva: false,
        chiusa: false,
        giorniBozza: 30,
      } as Pec;
      (this._detailDialogEntity as any)._aziendeSelezionateDialog = [];
    } else if (operation === "UPDATE") {
      // this._detailDialogEntity.giorniBozza = parseInt(this._detailDialogEntity.giorniBozza);
      this._detailDialogEntity = UtilityFunctions.cloneObj(row);
      this._detailEditEntityRow = row;
      if (row.pecAziendaList) {
        (this._detailDialogEntity as any)._aziendeSelezionateDialog = row.pecAziendaList.map((pa) => pa.idAzienda);
      }
    } else {
      return;
    }
    this._displayDetailDialog = true;
  }

  public hideDetailDialog() {
    console.log("hideDetailDialog()");
    this._detailDialogEntity = {} as Pec;
    this._detailDialogMode = null;

    this._displayDetailDialog = false;
    this.messageService.clear("msg_dialog_tab_elenco_pec");
    this.toggleShowPasword = false;
  }

  public detailDialogSave() {
    console.log("detailDialogSave()", this._detailDialogMode);
    const errors: any[] = PecValidations.validate(this._detailDialogEntity, this._detailEditEntityRow);
    if (errors.length > 0) {
      this.showValidationMessageError(errors);
    } else {
      const pecAziendaList: PecAzienda[] = [];
      if ((this._detailDialogEntity as any)._aziendeSelezionateDialog) {
        (this._detailDialogEntity as any)._aziendeSelezionateDialog.forEach((element) => {
          let alreadyPresentElement = null;
          if (this._detailDialogEntity.pecAziendaList) {
            alreadyPresentElement = this._detailDialogEntity.pecAziendaList.find((e) => e.fk_idAzienda.id === element.id);
          }
          if (alreadyPresentElement) {
            pecAziendaList.push({
              id: alreadyPresentElement.id,
              idAzienda: {
                id: alreadyPresentElement.idAzienda.id,
              },
              version: alreadyPresentElement.version,
            } as PecAzienda);
          } else {
            const pecAzienda: PecAzienda = new PecAzienda();
            pecAzienda.idAzienda = {
              id: element.id,
            } as Azienda;
            pecAziendaList.push(pecAzienda);
          }
        });
      }
      this._detailDialogEntity.pecAziendaList = pecAziendaList;
      console.log("salvataggio", this._detailDialogMode);
      if (this._detailDialogMode === "UPDATE") {
        // Ricostruisco l'oggetto Pec, perché voglio andare a risalvare solo i campi che davvero mi interessa salvare.
        const pecToSave = new Pec();
        pecToSave.id = this._detailDialogEntity.id;
        pecToSave.attiva = this._detailDialogEntity.attiva;
        pecToSave.perRiservato = this._detailDialogEntity.perRiservato;
        pecToSave.publicataIPA = this._detailDialogEntity.publicataIPA;
        pecToSave.massiva = this._detailDialogEntity.massiva;
        pecToSave.chiusa = this._detailDialogEntity.chiusa;
        pecToSave.indirizzo = this._detailDialogEntity.indirizzo;
        pecToSave.descrizione = this._detailDialogEntity.descrizione;
        pecToSave.username = this._detailDialogEntity.username;
        pecToSave.password = this._detailDialogEntity.password;
        pecToSave.messagePolicy = this._detailDialogEntity.messagePolicy;
        pecToSave.idPecProvider = this._detailDialogEntity.idPecProvider;
        pecToSave.pecAziendaList = this._detailDialogEntity.pecAziendaList;
        pecToSave.giorniBozza = this._detailDialogEntity.giorniBozza;
        pecToSave.version = this._detailDialogEntity.version;

        this.pecService.patchHttpCall(pecToSave, this._detailDialogEntity.id).subscribe({
          next: () => {
            this.messageService.add({
              key: "toast_tab_elenco_pec",
              severity: "success",
              summary: "OK",
              detail: "Record modificato correttamente",
            });
            this._displayDetailDialog = false;
            this.loadData();
          },
          error: () => {
            this.messageService.add({
              key: "toast_tab_elenco_pec",
              severity: "error",
              summary: "Errrore",
              detail: "Errore nella modifica del record",
            });
            this._displayDetailDialog = false;
          },
        });
      } else if (this._detailDialogMode === "INSERT") {
        this.pecService.postHttpCall(this._detailDialogEntity).subscribe({
          next: () => {
            this.messageService.add({
              key: "toast_tab_elenco_pec",
              severity: "success",
              summary: "OK",
              detail: "Record inserito correttamente",
            });
            this._displayDetailDialog = false;
            this.loadData();
          },
          error: () => {
            this.messageService.add({
              key: "toast_tab_elenco_pec",
              severity: "error",
              summary: "Errrore",
              detail: "Errore nell'inserimento del record",
            });
            this._displayDetailDialog = false;
          },
        });
      }
    }
    this.toggleShowPasword = false;
  }

  public showValidationMessageError(errors: any[]) {
    if (errors && errors.length > 0) {
      const messages: any[] = [];
      errors.forEach((error: any) => {
        const message: any = {
          severity: error.validationSeverity === "ERROR" ? "error" : "warn",
          summary: error.fieldName + ":",
          detail: error.message,
          key: "msg_dialog_tab_elenco_pec",
        };
        messages.push(message);
      });
      this.messageService.clear("msg_dialog_tab_elenco_pec");
      this.messageService.addAll(messages);
    }
  }

  public apriGestoriPec(row: any) {
    this._gestoriDialogPec = row;
    this._gestoriDialogAzienda = undefined;

    const aziendePec: Azienda[] = [];
    if (row.pecAziendaList && row.pecAziendaList.length > 0) {
      row.pecAziendaList.forEach((element) => {
        aziendePec.push(element.idAzienda);
      });
    }

    if (aziendePec.length > 0) {
      if (this._aziendaFilter && !!aziendePec.find((azPec) => azPec.id === this._aziendaFilter.id)) {
        this._gestoriDialogAzienda = this._aziendaFilter;
      }
      if (!this._aziendaFilter) {
        this._gestoriDialogAzienda = this.getAziendaPerDialogGestori(aziendePec, this.loggedUtenteUtilities);
      }
    }

    if (!this._gestoriDialogAzienda) {
      this._noAziendaGestoriWarningDialogVisible = true;
    } else {
      this._gestoriDialogVisible = true;
    }
  }

  // se c'è _aziendaFilter metto il risultato è _aziendaFilter
  // da chiamare solo se ho aziendePec, se no c'è qualcosa che non va e non devo dare la possibilità di inserire i gestori
  private getAziendaPerDialogGestori(aziendePec: Azienda[], loggedUtenteUtilities: UtenteUtilities): Azienda {
    let aziendaToReturn: Azienda;
    if (loggedUtenteUtilities.hasRole(CODICI_RUOLO.SD)) {
      // se l'utente è CI
      // se l'azienda su cui ho fatto il login è associata alla pec restituisco quella
      if (aziendePec.find((a) => a.id === loggedUtenteUtilities.getUtente().aziendaLogin.id)) {
        aziendaToReturn = loggedUtenteUtilities.getUtente().aziendaLogin;
      } else {
        // altrimenti ne restituisco una a caso tra quelle associate
        aziendaToReturn = aziendePec[0];
      }
    } else if (loggedUtenteUtilities.hasRole(CODICI_RUOLO.CA)) {
      // se l'utente è CA
      if (loggedUtenteUtilities.hasRole(CODICI_RUOLO.CA, AZIENDA_CORRENTE)) {
        // se è CA dell'azienda su cui ha fatto login
        if (aziendePec.find((a) => a.id === loggedUtenteUtilities.getUtente().aziendaLogin.id)) {
          // se l'azienda login è tra le aziende associate restituisco quella
          aziendaToReturn = loggedUtenteUtilities.getUtente().aziendaLogin;
        } else {
          // se l'azienda login non è tra le aziende associate
          // trova la prima azienda della pec su cui il l'utente è CA
          const azCA: string[] = loggedUtenteUtilities.getUtente().ruoliUtentiPersona["CA"][MODULI_RUOLO.GENERALE]; // array con i codici azienda su cui è CA
          for (const aziendaCA of aziendePec) {
            if (azCA.find((a) => a === aziendaCA.codice)) {
              aziendaToReturn = aziendaCA;
              break;
            }
          }
        }
      } else {
        // se non è CA dell'azienda su cui ha fatto login
        // trova la prima azienda della pec su cui il l'utente è CA
        const azCA: string[] = loggedUtenteUtilities.getUtente().ruoliUtentiPersona["CA"][MODULI_RUOLO.GENERALE]; // array con i codici azienda su cui è CA
        for (const aziendaCA of aziendePec) {
          if (azCA.find((a) => a === aziendaCA.codice)) {
            aziendaToReturn = aziendaCA;
            break;
          }
        }
      }
    }
    return aziendaToReturn;
  }

  aggiornatiGestori() {
    this._gestoriDialogAggiornati = true;
  }

  onHideGestoriDialog() {
    // se sono stati aggiornati gestori ricarico
    if (this._gestoriDialogAggiornati) {
      this.loadData();
      this._gestoriDialogAggiornati = false;
    }
  }

  /**
   * Questo metodo si occupa di esportare tutti i dati delle pec filtrate in questo momento
   * e senza limiti di paginazione. Vengono riportati tutti i dati presenti in tabella e in popup.
   */
  public exportToCsv(table: Table) {
    this.exportCsvInProgress = true;
    const tableTemp = {} as Table;
    Object.assign(tableTemp, table);
    const pageConfNoLimit: PagingConf = {
      conf: {
        page: 0,
        size: 999999,
      },
      mode: "PAGE",
    };
    this.pecService
      .getData(
        ENTITIES_STRUCTURE.baborg.pec.customProjections.PecPlainWithStruttureAndGestoriCustom,
        this.buildFilterAndSorts(),
        buildLazyEventFiltersAndSorts(this.previousEvent, this._cols, this.datepipe),
        pageConfNoLimit
      )
      .subscribe(
        (res) => {
          if (res && res.results) {
            console.log(res);
            tableTemp.value = res.results;
            tableTemp.columns = this.csvColumns;
            const extractor = new CsvExtractor();
            extractor.exportCsv(tableTemp);
            this.exportCsvInProgress = false;
          } else {
            this.exportCsvInProgress = false;
          }
        },
        (err) => {
          this.exportCsvInProgress = false;
        }
      );
  }

  toggleShowHidePasword() {
    this.toggleShowPasword = !this.toggleShowPasword;
  }

  private csvColumns = [
    {
      field: "indirizzo",
      header: "Indirizzo",
      fieldType: "string",
    },
    {
      field: "descrizione",
      header: "Descrizione",
      fieldType: "string",
    },
    {
      field: "attiva",
      header: "Attiva",
      fieldType: "boolean",
    },
    {
      field: "messagePolicy",
      header: "Policy",
      fieldType: "number",
    },
    {
      field: "perRiservato",
      header: "Per riservato",
      fieldType: "boolean",
    },
    {
      field: this.buildAziende,
      header: "Aziende associate",
      fieldType: "object",
    },
    {
      field: this.buildStrutture,
      header: "Strutture associate",
      fieldType: "object",
    },
    {
      field: this.buildGestori,
      header: "Gestori",
      fieldType: "object",
    },
    {
      field: "username",
      header: "Username",
      fieldType: "string",
    },
    {
      field: "massiva",
      header: "Massiva",
      fieldType: "boolean",
    },
    {
      field: "chiusa",
      header: "Chiusa",
      fieldType: "boolean",
    },
    {
      field: "idPecProvider.descrizione",
      header: "Provider",
      fieldType: "object",
    },
  ];
}

interface AdditionalDataCustomQueryParamsStructure {
  [key: string]: AdditionalDataDefinition;
}
