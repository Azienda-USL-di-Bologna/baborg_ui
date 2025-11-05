import { Component, ViewChild, Input, AfterViewInit, OnInit, Output, EventEmitter } from "@angular/core";
import {
  FILTER_TYPES,
  AdditionalDataDefinition,
  FiltersAndSorts,
  FilterDefinition,
  SortDefinition,
  SORT_MODES,
  PagingConf,
} from "@bds/next-sdr";
import { PERMESSI_PEC, NO_LIMIT } from "src/environments/app-constants";
import { PersonaService } from "src/app/services/persona.service";
import { GestoriPecService } from "src/app/services/gestori-pec.service";
import { LOCAL_IT } from "@bds/common-tools";
import { ConfirmationService } from "primeng/api";
import {
  Pec,
  Azienda,
  PermessoStoredProcedure,
  EntitaStoredProcedure,
  getInternautaUrl,
  BaseUrlType,
  Persona,
  Utente,
  ENTITIES_STRUCTURE,
} from "@bds/internauta-model";
import { BackendUtilityService } from "@bds/common-tools";
import { DatePipe } from "@angular/common";
import { UtenteService } from "src/app/services/utente.service";
import { MessageService } from "primeng/api";
import { JwtLoginService, UtenteUtilities } from "@bds/jwt-login";
import { Subscription } from "rxjs";

@Component({
  selector: "app-gestori-pec",
  templateUrl: "./gestori-pec.component.html",
  styleUrls: ["./gestori-pec.component.scss"],
  providers: [DatePipe],
  standalone: false,
})
export class GestoriPecComponent implements AfterViewInit, OnInit {
  public _cols: any[];
  public listaPermessi: string[];
  public _pec: Pec;
  public oggetto: EntitaStoredProcedure;
  public dialogVisible: boolean = false;
  public personaInEditing: any = null;
  public insertingMode: boolean;
  public _aziendaIniziale: Azienda;
  public _aziendaSelezionata: Azienda;
  public _comboAziendaEnabled: boolean = false;

  public valueTableDialog: any[] = [];
  public valueEditDialog: any;
  public dialogMode: string;

  public localIt = LOCAL_IT;
  public today = new Date();

  public maxDataInizio: Date;
  public minDataFine: Date;

  public NO_LIMIT = NO_LIMIT;

  public _idAziendeSceglibili: number[];
  private subscriptions: Subscription[] = [];
  private loggedUtenteUtilities: UtenteUtilities;
  public suggestionsPersone: Utente[];
  public gestoriPerTabella: Persona[];

  @Input("pec") set pec(value: any) {
    if (value) {
      this._pec = value;
      this.oggetto = new EntitaStoredProcedure();
      this.oggetto.id_provenienza = this._pec.id;
      this.oggetto.schema = "baborg";
      this.oggetto.table = "pec";

      if (value.pecAziendaList && value.pecAziendaList.length > 0) {
        this._idAziendeSceglibili = [];
        value.pecAziendaList.forEach((element) => {
          this._idAziendeSceglibili.push(element.idAzienda.id);
        });
      }

      if (this._aziendaSelezionata) {
        //this.buildService();
        //this._gestoriPecTableSupport.refreshData();
        this.loadData();
      }
    }
  }

  @Input() set azienda(value: Azienda) {
    this._aziendaIniziale = value;
  }

  @Input() set comboAziendaEnabled(value: boolean) {
    this._comboAziendaEnabled = value;
  }

  @Output() aggiornatiGestori = new EventEmitter<boolean>();

  @ViewChild("dtGestoriPec") dtGestoriPec: any;
  @ViewChild("tableInserisciGestori") tableInserisciGestori: any;

  constructor(
    private personaService: PersonaService,
    private backendUtilityService: BackendUtilityService,
    private utenteService: UtenteService,
    private gestoriPecService: GestoriPecService,
    private confirmationService: ConfirmationService,
    private messageService: MessageService,
    private loginService: JwtLoginService
  ) {
    this.subscriptions.push(
      this.loginService.loggedUser$.subscribe((utenteUtilities: UtenteUtilities) => {
        this.loggedUtenteUtilities = utenteUtilities;
      })
    );
  }

  async ngOnInit() {
    this.buildData();
    await this.backendUtilityService.newDate(getInternautaUrl(BaseUrlType.Tools)).then((data) => {
      this.today = data;
    });
    this.setInitialLimitDate(this.today, null);
  }

  private resetAddFields() {
    this.valueEditDialog = {
      idUtente: {
        campoCustom: "",
      },
      permesso: "",
      dataInizio: this.today,
      dataFine: null,
    };
  }

  ngAfterViewInit() {}

  public buildData() {
    this._cols = [
      {
        field: "descrizione",
        header: "Utente",
        filterMatchMode: FILTER_TYPES.string.containsIgnoreCase,
        fieldType: "string",
      },
      {
        field: "codiceFiscale",
        header: "Codice fiscale",
        filterMatchMode: FILTER_TYPES.string.containsIgnoreCase,
        fieldType: "string",
        style: {
          width: "11.25rem",
        },
      },
      {
        field: "permessi",
        header: "Permessi",
        filterMatchMode: FILTER_TYPES.string.containsIgnoreCase,
        fieldType: "object",
        style: {
          width: "6.25rem",
        },
      },
      {
        field: "attivo_dal",
        header: "Inizio permesso",
        filterMatchMode: FILTER_TYPES.not_string.equals,
        fieldType: "DateTime",
        style: {
          width: "6.25rem",
        },
      },
      {
        field: "attivo_al",
        header: "Fine permesso",
        filterMatchMode: FILTER_TYPES.not_string.equals,
        fieldType: "DateTime",
        style: {
          width: "6.25rem",
        },
      },
    ];
  }

  private loadData() {
    const pageConfNoLimit: PagingConf = {
      conf: {
        page: 0,
        size: 999999,
      },
      mode: "PAGE",
    };
    this.personaService
      .getData(
        ENTITIES_STRUCTURE.baborg.persona.customProjections.PersonaPlainWithPermessiCustom,
        this.buildInitialBuildAndSort(),
        null,
        pageConfNoLimit
      )
      .subscribe(
        (data) => {
          if (data && data.results) {
            this.gestoriPerTabella = data.results;
          }
        },
        (err) => {
          console.log("errore nel recupero delle pecazienda");
        }
      );
  }

  private buildInitialBuildAndSort(): FiltersAndSorts {
    const filters: FiltersAndSorts = new FiltersAndSorts();
    filters.addAdditionalData(new AdditionalDataDefinition("OperationRequested", "GetPermessiGestoriPec"));
    filters.addAdditionalData(new AdditionalDataDefinition("idPec", this._pec.id.toString()));
    filters.addAdditionalData(new AdditionalDataDefinition("idAzienda", this._aziendaSelezionata.id.toString()));
    filters.addSort(new SortDefinition("descrizione", SORT_MODES.asc));
    return filters;
  }

  public buildPermessi(persona: any): string {
    let res: string = "";
    if (persona.permessi && persona.permessi.length > 0) {
      persona.permessi.forEach((element) => {
        element.categorie.forEach((elemento) => {
          elemento.permessi.forEach((elementos) => {
            res += elementos.predicato + ", ";
          });
        });
      });
      res = res.substr(0, res.length - 2);
    }

    return res;
  }

  public buildDateFieldsTable(rowData: any, field: string): Date {
    let data: Date = null;
    if (rowData.permessi[0].categorie[0].permessi[0][field]) {
      rowData.permessi[0].categorie[0].permessi[0][field] = new Date(rowData.permessi[0].categorie[0].permessi[0][field]);
    }
    // se ho più di un permesso sul singolo utente c'è qualche errore, quindi me lo segno
    // e in interfaccia impedisco la modifica
    // guardo che il campo sia attivo_al in modo da fare il controllo una volta sola
    if (field === "attivo_al" && rowData.permessi[0].categorie[0].permessi.length > 1) {
      rowData["permessi_multipli"] = true;
    } else {
      data = rowData.permessi[0].categorie[0].permessi[0][field];
    }
    return data;
  }

  public showRequestErrorMessage(reqError: any): void {
    // console.log("Si è verificato un errore nella richiesta");
  }

  public filterPermessi(event) {
    this.listaPermessi = [];
    PERMESSI_PEC.forEach((element) => {
      if (element.toLowerCase().indexOf(event.query.toLowerCase()) === 0) {
        this.listaPermessi.push(element);
      }
    });
  }

  public async editPermission(row) {
    // console.log("editPermission", row);
    this.valueTableDialog = [];
    if (row == null) {
      await this.backendUtilityService.newDate(getInternautaUrl(BaseUrlType.Tools)).then((data) => {
        this.today = data;
      });
      console.log("today", this.today);
      this.resetAddFields();
      this.dialogMode = "add";
    } else {
      this.valueEditDialog = {
        idUtente: { idPersona: row, campoCustom: row.descrizione + " - " + row.codiceFiscale },
        permesso: row.permessi[0].categorie[0].permessi[0].predicato,
        dataInizio: row.permessi[0].categorie[0].permessi[0].attivo_dal,
        dataFine: row.permessi[0].categorie[0].permessi[0].attivo_al,
      };
      // this.maxDataInizio = null;
      // this.minDataFine = null;
      this.dialogMode = "edit";
    }
    this.dialogVisible = true;
  }

  public async savePermission() {
    const resultMessages = {
      success: {
        target: "toast1",
        message: "Salvataggio avvenuto con successo",
      },
      error: {
        target: "message1",
        message: "Salvataggio non andato a buon fine",
      },
    };

    const popolaPermesso = (dialogElement): PermessoStoredProcedure => {
      const permesso = new PermessoStoredProcedure();
      permesso.predicato = dialogElement.permesso.toUpperCase();
      permesso.propaga_oggetto = false;
      permesso.propaga_soggetto = false;
      permesso.origine_permesso = "BABORG";
      permesso.id_permesso_bloccato = null;
      permesso.attivo_dal = dialogElement.dataInizio;
      permesso.attivo_al = dialogElement.dataFine;
      return permesso;
    };

    const oggettiPermesso: any[] = [];

    console.log("savePermission", this.valueTableDialog);
    // console.log("personaInEditing", personaInEditing);
    this.messageService.clear("message1");
    if (this.dialogMode === "add") {
      if (!this.possoSalvareAdd()) {
        this.messageService.add({
          key: "message1",
          severity: "warn",
          summary: "Impossibile salvare",
          detail: "Compilare utente e permesso per tutte le righe",
        });
        return;
      }

      this.valueTableDialog.forEach((e) => {
        if (e.permesso && e.idUtente.idPersona.descrizione) {
          const oggettoPermesso = {
            persona: e.idUtente.idPersona,
            permesso: popolaPermesso(e),
            pec: this._pec,
          };
          oggettiPermesso.push(oggettoPermesso);
        }
      });
    } else if (this.dialogMode === "edit") {
      const oggettoPermesso = {
        persona: this.valueEditDialog.idUtente.idPersona,
        permesso: popolaPermesso(this.valueEditDialog),
        pec: this._pec,
      };
      oggettiPermesso.push(oggettoPermesso);
    }

    const successFunct = () => {
      this.dialogVisible = false;
    };

    if (oggettiPermesso.length > 0) {
      this.callGestoriPecService(oggettiPermesso, successFunct, resultMessages);
    } else {
      this.dialogVisible = false;
    }
    await this.backendUtilityService.newDate(getInternautaUrl(BaseUrlType.Tools)).then((data) => {
      this.today = data;
    });
  }

  public eliminaPermesso(e) {
    const frasePerUltimoGestore = "Stai eliminando l'ultimo gestore della casella. Vuoi continuare?";
    let fraseDefault = "Confermi di voler eliminare questo gestore pec?";

    if (this.gestoriPerTabella.length === 1) {
      fraseDefault = frasePerUltimoGestore;
    }

    this.confirmAndExecute(fraseDefault, () => {
      const oggettoPermesso = {
        permesso: null,
        persona: e,
        pec: this._pec,
      };

      const oggettiPermesso: any[] = [];
      oggettiPermesso.push(oggettoPermesso);

      const resultMessages = {
        success: {
          target: "toast1",
          message: "Eliminazione avvenuta con successo",
        },
        error: {
          target: "toast1",
          message: "Eliminazione non andata a buon fine",
        },
      };

      this.callGestoriPecService(oggettiPermesso, null, resultMessages);
    });
  }

  public addGestore(element: any) {
    this.messageService.clear("message1");
    if (!this.validGestore(element)) {
      return;
    } else if (this.gestoreGiaInserito(element)) {
      this.messageService.add({
        key: "message1",
        severity: "warn",
        summary: "Impossibile aggiungere la riga",
        detail: "Utente già inserito",
      });
      return;
    }
    this.valueTableDialog = [
      { idUtente: element.idUtente, permesso: element.permesso, dataInizio: element.dataInizio, dataFine: element.dataFine },
      ...this.valueTableDialog,
    ];
    this.resetAddFields();
  }

  private validGestore(element: any): boolean {
    let isValid = true;
    let campiNonValidi = "";
    if (!element.idUtente.campoCustom) {
      campiNonValidi += "Utente, ";
      isValid = false;
    }
    if (!element.permesso) {
      campiNonValidi += "Permesso, ";
      isValid = false;
    }
    if (!element.dataInizio) {
      campiNonValidi += "Data inizio, ";
      isValid = false;
    }
    if (!isValid) {
      this.messageService.add({
        key: "message1",
        severity: "warn",
        summary: "Compilare i campi obbligatori:",
        detail: campiNonValidi.substring(0, campiNonValidi.length - 2),
      });
    }
    return isValid;
  }

  private gestoreGiaInserito(element: any): boolean {
    return !!this.valueTableDialog.find((e) => e.idUtente.campoCustom === element.idUtente.campoCustom);
  }

  // TODO: rivedere. Ora usiamo campoCustom e non descrizione. Forse dev'essere generalizzato
  public possoSalvareAdd(): boolean {
    // console.log("possoSalvare");
    let possoSalvare = true;
    this.valueTableDialog.forEach((e) => {
      if ((e.permesso && !e.idUtente.idPersona.descrizione) || (!e.permesso && e.idUtente.idPersona.descrizione)) {
        possoSalvare = false;
      }
    });
    return possoSalvare;
  }

  public eliminaGestore(row: any) {
    // console.log("eliminaGestore", row);
    const index = this.valueTableDialog.indexOf(row);
    this.valueTableDialog.splice(index, 1);
  }

  private callGestoriPecService(permessiDaInviare, successFunct, resultMessages) {
    this.gestoriPecService.managePermissionsGestoriPec(permessiDaInviare).subscribe(
      (res) => {
        //this._gestoriPecTableSupport.refreshData();
        this.loadData();
        this.aggiornatiGestori.emit(true);
        if (successFunct) {
          successFunct();
        }
        if (resultMessages.success && resultMessages.success.target && resultMessages.success.message) {
          this.messageService.add({
            key: resultMessages.success.target,
            severity: "success",
            summary: "OK",
            detail: resultMessages.success.message,
          });
        }
      },
      (error) => {
        if (resultMessages.error && resultMessages.error.target && resultMessages.error.message) {
          this.messageService.clear(resultMessages.error.target);
          this.messageService.add({
            key: resultMessages.error.target,
            severity: "error",
            summary: "Errore",
            detail: resultMessages.error.message,
          });
        }
        // console.log("errore", error);
      }
    );
  }

  closeDialog() {
    const closeWithoutSaving = () => {
      this.messageService.clear("message1");
      this.dialogVisible = false;
    };

    if (this.valueTableDialog.length > 0) {
      this.confirmAndExecute("Chiudendo perderai i dati non salvati, vuoi proseguire?", () => {
        closeWithoutSaving();
      });
    } else {
      closeWithoutSaving();
    }
  }

  private confirmAndExecute(question: string, exe: any) {
    this.confirmationService.confirm({
      key: "gestori",
      message: question,
      accept: () => {
        exe();
      },
      reject: () => {},
    });
  }

  /* public trasformValuesAfterSearch(values: any[]): any[] {
    values.forEach(element => {
      element["campoCustom"] = element.idPersona.descrizione + " - " + element.idPersona.codiceFiscale;
    });
    return values;
  } */

  enabledSaveDialog(dialogMode: string) {
    if (dialogMode === "add") {
      return this.valueTableDialog.length > 0;
    } else if (dialogMode === "edit") {
      return true;
    } else {
      return false;
    }
  }

  public async onSelectDataInizio(event) {
    await this.backendUtilityService.newDate(getInternautaUrl(BaseUrlType.Tools)).then((data) => {
      this.today = data;
    });
    console.log("onSelectDataInizio", event);
    this.minDataFine = new Date(event);
    this.minDataFine.setDate(this.minDataFine.getDate() + 1);
  }

  public onSelectDataFine(event) {
    // console.log("onSelectDataFine", event);
    this.maxDataInizio = new Date(event);
    this.maxDataInizio.setDate(this.maxDataInizio.getDate() - 1);
  }

  async setInitialLimitDate(dataInizio, dataFine) {
    await this.backendUtilityService.newDate(getInternautaUrl(BaseUrlType.Tools)).then((data) => {
      this.maxDataInizio = data;
      this.minDataFine = data;
    });

    if (dataFine) {
      this.maxDataInizio.setDate(dataFine.getDate() - 1);
      if (this.maxDataInizio.getDate() < this.today.getDate()) {
        this.maxDataInizio = this.today;
      }
    } else {
      this.maxDataInizio = null;
    }

    if (dataInizio) {
      this.minDataFine.setDate(dataInizio.getDate() + 1);
    }

    if (this.minDataFine.getDate() < this.today.getDate()) {
      this.minDataFine.setDate(this.today.getDate());
    }
  }

  comboAziendaChange(azienda: Azienda) {
    if (azienda) {
      this._aziendaSelezionata = azienda;

      // devo buildare qui i service perchè prima non ho l'azienda
      // poi devo cambiare il filtro ad ogni cambio di azienda dalla combo
      /* this.buildService();

      this._gestoriPecTableSupport.refreshData(); */
      if (this._pec) {
        this.loadData();
        //this.buildService();
        //this._gestoriPecTableSupport.refreshData();
      }
    }
  }

  public completeMethodPersona(event) {
    const filtersAndSorts: FiltersAndSorts = new FiltersAndSorts();
    filtersAndSorts.addFilter(new FilterDefinition("idAzienda.id", FILTER_TYPES.not_string.equals, this._aziendaSelezionata.id));
    filtersAndSorts.addFilter(new FilterDefinition("attivo", FILTER_TYPES.not_string.equals, true));
    filtersAndSorts.addSort(new SortDefinition("idPersona.descrizione", SORT_MODES.asc));
    if (event.query && event.query !== "") {
      filtersAndSorts.addFilter(
        new FilterDefinition("idPersona.descrizione", FILTER_TYPES.string.startsWithIgnoreCase, event.query)
      );
    }
    this.utenteService
      .getData(ENTITIES_STRUCTURE.baborg.utente.standardProjections.UtenteWithIdAziendaAndIdPersona, filtersAndSorts, null)
      .subscribe(
        (data) => {
          if (data && data.results) {
            data.results.forEach((u: Utente) => {
              u["campoCustom"] = u.idPersona.descrizione + " - " + u.idPersona.codiceFiscale;
            });
            this.suggestionsPersone = data.results;
          }
        },
        (err) => {
          console.log("errore nel recupero delle pecazienda");
        }
      );
  }
}
