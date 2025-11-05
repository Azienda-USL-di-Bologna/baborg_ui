import { Component, OnInit, Input, ViewChild, Output, EventEmitter, OnDestroy } from "@angular/core";
import { LOCAL_IT, OggettoneOperation, OggettonePermessiEntitaGenerator, BackendUtilityService } from "@bds/common-tools";
import { NgForm } from "@angular/forms";
import {
  Azienda,
  UtenteStruttura,
  ENTITIES_STRUCTURE,
  PermessoEntitaStoredProcedure,
  EntitaStoredProcedure,
  getInternautaUrl,
  BaseUrlType,
} from "@bds/internauta-model";
import {
  FiltersAndSorts,
  FilterDefinition,
  FILTER_TYPES,
  AdditionalDataDefinition,
  SortDefinition,
  SORT_MODES,
} from "@bds/next-sdr";
import { ADDIDTIONAL_DATA } from "src/environments/app-constants";
import { UtenteUtilities } from "@bds/jwt-login";
import { UtenteStrutturaService } from "src/app/services/utentestruttura-service";
import { Subscription } from "rxjs";
import { GestionePermessiService, PermissionDelegate } from "../gestione-permessi.service";
import { GestoriPermessiBlackboxService } from "src/app/services/gestione-permessi-blackbox.service";
import { MessageService } from "primeng/api";

@Component({
  selector: "app-gestione-permessi-delegati",
  templateUrl: "./gestione-permessi-delegati.component.html",
  styleUrls: ["./gestione-permessi-delegati.component.scss"],
  standalone: false,
})
export class GestionePermessiDelegatiComponent implements OnInit, OnDestroy {
  public it = LOCAL_IT;
  @ViewChild("formPermissionsDelegates", { static: true }) formPermissionsDelegates: NgForm;
  public oggettoneDelegati: PermessoEntitaStoredProcedure[];
  private subscriptions: Subscription[] = [];
  public _isJustResponsabile: boolean;
  public today: Date;
  public filteredUtentiResponsabili: UtenteStruttura[];
  public filteredUtentiDelegati: UtenteStruttura[];
  public utenteResponsabileChosen: UtenteStruttura = null;
  public utenteDelegatoChosen: UtenteStruttura = null;

  public _openDialogPermisionsDelegatesDialog: boolean = false;
  // public _strutturaSelezionata: Struttura;
  // public _dataDiRiferimento: Date;
  // public utentiDelegatiDaDarePermesso: PermissionDelegate[] = [];
  public _aziendaSelezionata: Azienda;
  public _utenteConnesso: UtenteUtilities;

  @Input() set openDialogPermisionsDelegatesDialog(value: boolean) {
    if (value) {
      this._openDialogPermisionsDelegatesDialog = value;
      this.loadPermissions(this._isJustResponsabile);
    }
  }

  /* @Input() set strutturaSelezionata(value: Struttura) {
    this._strutturaSelezionata = value;
  } */

  @Input() set aziendaSelezionata(value: Azienda) {
    this._aziendaSelezionata = value;
  }

  @Input() set isJustResponsabile(value: boolean) {
    this._isJustResponsabile = value;
  }

  /* @Input() set dataDiRiferimento(data: Date) {
    this._dataDiRiferimento = data;
  } */

  @Input() set utenteConnessoUtilities(utenteUtilities: UtenteUtilities) {
    this._utenteConnesso = utenteUtilities;
  }

  get openDialogPermisionsDelegatesDialog() {
    return this._openDialogPermisionsDelegatesDialog;
  }

  @Output() closePermisionsDelegatesDialog = new EventEmitter<boolean>();

  private filtersAndSortDelegato: FiltersAndSorts;
  private filtersAndSortResponsabile: FiltersAndSorts;

  constructor(
    private utenteStrutturaService: UtenteStrutturaService,
    private backendUtilityService: BackendUtilityService,
    private gestionePermessiService: GestionePermessiService,
    private permissionManagerService: GestoriPermessiBlackboxService,
    private messageService: MessageService
  ) {}

  ngOnInit() {
    console.log("ngOnInit DialogPermisionsDelegatesDialog");
    this.backendUtilityService.newDate(getInternautaUrl(BaseUrlType.Tools)).then((data) => {
      this.today = data;
    });
  }

  /**
   * Questa funzione chiamata tipicamente all'apertura dell'interfaccia, si occupa di
   * caricare i delegati (permessi) dal db e riempire la variabile oggettoneDelegati
   * @param aziende
   */
  private loadPermissions(filterResp: boolean): void {
    this.gestionePermessiService.getDelegatiMatrint(this._aziendaSelezionata.id).subscribe(
      (res) => {
        if (filterResp) {
          this.oggettoneDelegati = res.filter((e: any) => e.oggetto.id_provenienza === this._utenteConnesso.getUtente().id);
        } else {
          this.oggettoneDelegati = res;
        }
        console.log(this.oggettoneDelegati);
      },
      (err) => {
        this.messageService.add({
          severity: "error",
          summary: "Errore",
          detail: "Errore nel caricamento dei delegati.",
        });
      }
    );
  }

  /*  private loadPermissionForSpecificResp(): void {

  } */

  private setOpenDialogAndEmitValue(value) {
    this._openDialogPermisionsDelegatesDialog = value;
    this.closePermisionsDelegatesDialog.emit(value);
    this.formPermissionsDelegates.reset();
  }

  /* public onClickSavePermissionsDelegates() {
    console.log("SAVE openDialogPermisionsDelegates", this.openDialogPermisionsDelegatesDialog);
    const permessiDaSalvare = this.gestionePermessiService.parseAddedDelegatiPermessionsToEntitaStoreProcedure(this.utentiDelegatiDaDarePermesso);
    this.managePermessiDiUnDelegato(permessiDaSalvare);
    this.setOpenDialogAndEmitValue(false);
  } */

  public handleOnHideEvent(event) {
    this.setOpenDialogAndEmitValue(false);
    console.log("handleOnHideEvent", this._openDialogPermisionsDelegatesDialog);
  }

  /* onSubmit(form: NgForm) {
    console.log("form Delegati: ", form.value);
    this.utentiDelegatiDaDarePermesso.push(form.value);
    console.log("utentiDelegatiDaDarePermesso", this.utentiDelegatiDaDarePermesso);
    this.formPermissionsDelegates.reset();
  } */

  /**
   * Questa funzione salva un nuovo delegato.
   * @param formPermissionsDelegates
   */
  public aggiungiDelegato(formPermissionsDelegates): void {
    console.log("aggiungiDelegato cliccata", this.utenteResponsabileChosen, this.utenteDelegatoChosen);
    console.log("formPermissionsDelegates", formPermissionsDelegates);
    let idProevenienzaOggetto = null;
    //una stringa vuota non riesce a essere parsata dal backend, perciò passo null
    if (formPermissionsDelegates.form.controls.dataFine.value === "") {
      formPermissionsDelegates.form.controls.dataFine.value = null;
    }
    if (this._isJustResponsabile) {
      idProevenienzaOggetto = this._utenteConnesso.getUtente().id;
    } else {
      idProevenienzaOggetto = this.utenteResponsabileChosen.idUtente.id;
    }

    const delegato: OggettonePermessiEntitaGenerator = new OggettonePermessiEntitaGenerator(null);
    delegato.managePermessoOggettone(
      this.buildEntitaStoredProcedure(this.utenteDelegatoChosen.idUtente.id, "utenti", "baborg"),
      this.buildEntitaStoredProcedure(idProevenienzaOggetto, "utenti", "baborg"),
      "MATRINT",
      "DELEGA",
      [
        delegato.buildPermesso(
          "DELEGA",
          false,
          false,
          false,
          "baborg",
          null,
          formPermissionsDelegates.form.controls.dataInizio.value,
          formPermissionsDelegates.form.controls.dataFine.value
        ),
      ],
      OggettoneOperation.ADD
    );

    this.permissionManagerService.managePermissionsAdvanced(delegato.getPermessiEntita()).subscribe((res) => {
      console.log("non è andato non male");
      this.loadPermissions(this._isJustResponsabile);
      //svuoto i campi gia inseriti
      this.utenteResponsabileChosen = null;
      this.utenteDelegatoChosen = null;
      formPermissionsDelegates.form.controls.dataInizio.setValue(null);
      formPermissionsDelegates.form.controls.dataFine.setValue(null);
    });
  }

  private buildEntitaStoredProcedure(idProvenienza, table, schema): EntitaStoredProcedure {
    const entita: EntitaStoredProcedure = new EntitaStoredProcedure();
    entita.id_provenienza = idProvenienza;
    entita.table = table;
    entita.schema = schema;
    return entita;
  }

  public rimuoviDelegato(rowData: PermessoEntitaStoredProcedure) {
    console.log("spegniPermesso cliccata", rowData);
    const delegato: OggettonePermessiEntitaGenerator = new OggettonePermessiEntitaGenerator([rowData]);
    delegato.managePermessoOggettone(
      rowData.soggetto,
      rowData.oggetto,
      rowData.categorie[0].ambito,
      rowData.categorie[0].tipo,
      rowData.categorie[0].permessi,
      OggettoneOperation.REMOVE
    );
    this.permissionManagerService.managePermissionsAdvanced(delegato.getPermessiEntita()).subscribe((res) => {
      console.log("non è andato non male");
      this.loadPermissions(this._isJustResponsabile);
    });
  }

  /* onRowCancel(row, index) {
    console.log({ row, index });
    this.utentiDelegatiDaDarePermesso.splice(index, 1);
  } */

  /**
   * Gestore degli eventi relativi alla ricerca del responsabile
   * @param nome
   * @param event
   */
  public handleEventResponsabile(nome: string, event) {
    switch (nome) {
      case "completeMethod":
        this.filterUtenteResponsabile(event);
        break;
      case "onSelect":
        this.selectUtenteResponsabile(event);
        break;
      case "onClear":
        this.selectUtenteResponsabile(null);
        break;
    }
  }

  /**
   * Questa funzione si occupa di comporre il filtro per la ricerca dei reposanbili.
   * In particolare il responsabile deve essere un utentestruttura attivo, che abbia responsabilità,
   * e che appartenga all'azienda selezionata
   * @param stringToSearch
   */
  private buildFiltersAndSortsUtenteResponsabile(stringToSearch: string): FiltersAndSorts {
    const filtersAndSorts = new FiltersAndSorts();

    if (stringToSearch) {
      filtersAndSorts.addAdditionalData(
        new AdditionalDataDefinition(ADDIDTIONAL_DATA.utentestruttura.filterCombo, stringToSearch)
      );
    }

    filtersAndSorts.addFilter(new FilterDefinition("attivo", FILTER_TYPES.not_string.equals, true));
    filtersAndSorts.addFilter(new FilterDefinition("responsabile", FILTER_TYPES.not_string.equals, true));
    filtersAndSorts.addFilter(
      new FilterDefinition("idStruttura.idAzienda.id", FILTER_TYPES.not_string.equals, this._aziendaSelezionata.id)
    );

    filtersAndSorts.addSort(new SortDefinition("idUtente.idPersona.descrizione", SORT_MODES.asc));

    return filtersAndSorts;
  }

  /**
   * La funzione si occupa di riempie la variabile filteredUtentiResponsabili con i risultati
   * della ricerca dei responsabili
   * @param event
   */
  private filterUtenteResponsabile(event) {
    console.log("FILTER event: ", event);
    const projection = ENTITIES_STRUCTURE.baborg.utentestruttura.customProjections.UtenteStrutturaWithIdAfferenzaStrutturaCustom;
    this.filtersAndSortResponsabile = this.buildFiltersAndSortsUtenteResponsabile(event.query);
    this.utenteStrutturaService
      .getData(
        ENTITIES_STRUCTURE.baborg.utentestruttura.customProjections.UtenteStrutturaWithIdAfferenzaStrutturaCustom,
        this.filtersAndSortResponsabile,
        null
      )
      .subscribe(
        (data) => {
          if (data && data.results) {
            this.filteredUtentiResponsabili = data.results;
            this.filteredUtentiResponsabili.forEach((element) => {
              element["campoDaMostrare"] =
                element.idUtente.idPersona.cognome +
                " " +
                element.idUtente.idPersona.nome +
                " (" +
                element.idStruttura.nome +
                ") - " +
                element.idAfferenzaStruttura.descrizione +
                " - " +
                element.idStruttura.idAzienda.aoo;
            });
            console.log("filteredUtentiResponsabili", this.filteredUtentiResponsabili);
          } else {
            this.filteredUtentiDelegati = [];
          }
        },
        (err) => {
          this.messageService.add({
            severity: "error",
            summary: "Errore",
            detail: "Errore nel caricamento dei utenti responsabili.",
          });
        }
      );
  }

  private selectUtenteResponsabile(event) {
    console.log("SELELCT: ", event);
  }

  public handleEventDelegato(nome: string, event) {
    switch (nome) {
      case "completeMethod":
        this.filterUtenteDelegato(event);
        break;
      case "onSelect":
        this.selectUtenteDelegato(event);
        break;
      case "onClear":
        this.selectUtenteDelegato(null);
        break;
    }
  }

  /**
   * Questa funzione si occupa di comporre il filtro per la ricerca dei delegati del responsabile.
   * In particolare il delegato deve essere attivo, e deve appartenenre all'azienda selezionata
   * @param stringToSearch
   */
  private buildFiltersAndSortsUtenteDelegato(stringToSearch: string): FiltersAndSorts {
    const filtersAndSorts = new FiltersAndSorts();

    if (stringToSearch) {
      filtersAndSorts.addAdditionalData(
        new AdditionalDataDefinition(ADDIDTIONAL_DATA.utentestruttura.filterCombo, stringToSearch)
      );
    }

    filtersAndSorts.addFilter(new FilterDefinition("idUtente.attivo", FILTER_TYPES.not_string.equals, true));
    filtersAndSorts.addFilter(
      new FilterDefinition("idStruttura.idAzienda.id", FILTER_TYPES.not_string.equals, this._aziendaSelezionata.id)
    );

    filtersAndSorts.addSort(new SortDefinition("idUtente.idPersona.descrizione", SORT_MODES.asc));

    return filtersAndSorts;
  }

  private filterUtenteDelegato(event) {
    console.log("FILTER event: ", event);
    const projection = ENTITIES_STRUCTURE.baborg.utentestruttura.customProjections.UtenteStrutturaWithIdAfferenzaStrutturaCustom;
    this.filtersAndSortDelegato = this.buildFiltersAndSortsUtenteDelegato(event.query);
    this.utenteStrutturaService
      .getData(
        ENTITIES_STRUCTURE.baborg.utentestruttura.customProjections.UtenteStrutturaWithIdAfferenzaStrutturaCustom,
        this.filtersAndSortDelegato,
        null
      )
      .subscribe(
        (data) => {
          if (data && data.results) {
            this.filteredUtentiDelegati = data.results;
            this.filteredUtentiDelegati.forEach((element) => {
              element["campoDaMostrare"] =
                element.idUtente.idPersona.cognome +
                " " +
                element.idUtente.idPersona.nome +
                " (" +
                element.idStruttura.nome +
                ") - " +
                element.idAfferenzaStruttura.descrizione +
                " - " +
                element.idStruttura.idAzienda.aoo;
            });
            console.log("filteredUtentiDelegati", this.filteredUtentiDelegati);
          } else {
            this.filteredUtentiDelegati = [];
          }
        },
        (err) => {
          this.messageService.add({
            severity: "error",
            summary: "Errore",
            detail: "Errore nel caricamento dei utenti delegati.",
          });
        }
      );
  }

  private selectUtenteDelegato(event) {
    console.log("SELELCT: ", event);
  }

  private async managePermessiDiUnDelegato(permessiDaSalvare: PermessoEntitaStoredProcedure[]) {
    // const permessiDaSalvare = this.permissionManagerService.eliminaPermessi(permessiContatto);
    const permessiAggiunti: OggettonePermessiEntitaGenerator = new OggettonePermessiEntitaGenerator(null);
    let dataScelta: Date;
    await this.backendUtilityService.newDate(getInternautaUrl(BaseUrlType.Tools)).then((data) => {
      dataScelta = data;
    });
    const dataSceltaNoTime = new Date(dataScelta.toDateString());
    console.log("%c managePermessiDiUnContatto ", "background:green;");

    this.permissionManagerService
      .managePermissionsAdvanced(
        permessiDaSalvare,
        permessiAggiunti.getPermessiEntita(),
        dataSceltaNoTime,
        ["RUBRICA"],
        ["CONTATTO"]
      )
      .subscribe(
        (res) => {},
        (err) => {
          this.messageService.add({
            severity: "error",
            summary: "Errore",
            detail: "Errore durante la modifica dei permessi.",
          });
          console.log("%c ERROR ", "background-color: red; color: black;", err);
        }
      );
  }

  ngOnDestroy() {
    if (this.subscriptions && this.subscriptions.length > 0) {
      this.subscriptions.forEach((s) => s.unsubscribe());
      this.subscriptions = [];
    }
  }
}

/*
  ROBA NON USATA FORSE


*/
