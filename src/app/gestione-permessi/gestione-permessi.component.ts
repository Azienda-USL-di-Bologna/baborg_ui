import { Component, OnInit, OnDestroy, ViewChild, AfterViewInit } from "@angular/core";
import {
  Azienda,
  Struttura,
  UtenteStruttura,
  AmbitoSemantico,
  AmbitiSemanticiService,
  ENTITIES_STRUCTURE,
  UtenteStrutturaService,
  Utente,
  EntitaStoredProcedure,
  PermessoStoredProcedure,
  PermessoEntitaStoredProcedure,
  CODICI_RUOLO,
  MODULI_RUOLO,
  Ruolo,
  getInternautaUrl,
  BaseUrlType,
  RibaltoneDaLanciare,
  RibaltoneDaLanciareService,
} from "@bds/internauta-model";
import {
  FILTER_TYPES,
  PagingConf,
  FiltersAndSorts,
  SortDefinition,
  FilterDefinition,
  SORT_MODES,
  AdditionalDataDefinition,
} from "@bds/next-sdr";
import { MessageService, ConfirmationService } from "primeng/api";
import { buildLazyEventFiltersAndSorts } from "@bds/primeng-plugin";
import { DatePipe } from "@angular/common";
import { GestoriPermessiBlackboxService } from "src/app/services/gestione-permessi-blackbox.service";
import { JwtLoginService, UtenteUtilities } from "@bds/jwt-login";
import { Subscription } from "rxjs";
import {
  OggettonePermessiEntitaGenerator,
  OggettoneOperation,
  LOCAL_IT,
  BackendUtilityService,
  Abilitazione,
} from "@bds/common-tools";
import { APPLICATION } from "src/environments/app-constants";
import { HttpErrorResponse } from "@angular/common/http";
import { GestionePermessiService } from "./gestione-permessi.service";
import { ApplicazioniService } from "src/app/services/applicazioni.service";
import { Table } from "primeng/table";
import { StructuresSelectionObject, StructuresSelectionValues } from "@bds/common-components";
@Component({
  selector: "app-gestione-permessi",
  templateUrl: "./gestione-permessi.component.html",
  styleUrls: ["./gestione-permessi.component.scss"],
  standalone: false,
})
export class GestionePermessiComponent implements OnInit, OnDestroy, AfterViewInit {
  private subscriptions: Subscription[] = [];

  public aziendaSelezionata: Azienda;
  public strutturaSelezionataPerDettaglio: Struttura;
  public utenteStrutturaPerDettaglio: UtenteStruttura;

  public ambitoSemantico: AmbitoSemantico = null;
  public filteredAmbitiSemantici: AmbitoSemantico[];

  public it = LOCAL_IT;
  public oggettoneOp = OggettoneOperation;

  private ambitiSemantici: AmbitoSemantico[];
  private globalAmbitiTipi: { ambiti: string[]; tipi: string[] } = null;
  public enablePermessiDelegatiButton: boolean = false;
  public isJustResponsabile: boolean = false;
  public openDialogPermisionsDelegates: boolean = false;
  public popupLanciaRibaltorgVisible: boolean = false;

  public _moduliRuoli: MODULI_RUOLO[] = [MODULI_RUOLO.GENERALE, MODULI_RUOLO.MATRINT];
  public abilitazioni: Abilitazione[] = [
    Abilitazione.RESPONSABILE_UTENTE_STRUTTURA,
    Abilitazione.DELEGATO_DI_RESPONSABILE_UTENTE_STRUTTURA,
  ];

  @ViewChild("dtTabellaPermessi") private dtTabellaPermessi: Table;

  /* userPermessionsGrid
    l'oggetto è fatto così:
    [{
      utenteStruttura: {
        {
          l'utente struttura
        }
      }
      REDIGE: {
        checked: false,
        predicato: {
          predicato: REDIGE,
          descrizione: Redige,
          alter cose
        }
      }
      FIRMA: {
        checked: false,
        predicato: {
        predicato: FIRMA,
        descrizione: Firma,
        alter cose
      },
      ...
    },
    ...
    ]
  */
  public userPermessionsGrid: any[] = [];

  // contiene le righe selezionate
  public selectedRows: any[];

  public userPermessionsGridLoading: boolean = false;

  // private filtersAndSortsAmbiti: FiltersAndSorts;

  // public minDateValue: Date;
  public dataScelta: Date = null;
  public dataSceltaNoTime: Date = null;
  public dataOggi: Date = null;
  public dataOggiNoTime: Date = null;
  public dataInizio: Date = null; // se data inizio è oggi inserire anche l'ora esatta altrimenti non è necessario
  public dataFine: Date = null; // se data fine è oggi inserire anche l'ora esatta altrimenti non è necessario

  /* public utenti: Utente[]; */
  public utentiStruttura: UtenteStruttura[];
  public idStrutturaSelezionata: number = null;
  // private initialFiltersAndSortsUtenti: FiltersAndSorts = new FiltersAndSorts();

  public _cols: any[];
  public _rows = 15;
  public _totalRecords: number;
  public tableData: any[];
  public disableCheckbox: boolean = false;
  public displayCollettivi: boolean = false;
  public displayConflitti: boolean = false;
  public utenteConnesso: UtenteUtilities;
  public labelCollettivi: string = "Gestione Avanzata";
  public permessoSelezionato: any;
  public opCollettiva: OggettoneOperation = OggettoneOperation.ADD;
  public permessiAssegnabili: any[] = [];
  public conflittiPermessi: MessageConflict[];
  public isDataFineAssegnataConflittiPermessi: boolean = false;
  //public rolesToFilter: string[] = [CODICI_RUOLO.R];
  public openCloseNav: boolean = true;
  public ribaltaArgo: boolean = true;
  public ribaltaInternauta: boolean = false;
  public ribaltaFast: boolean = true;
  public utente: Utente;

  public schermoPiccolo = false;
  permessiDaSalvareDaFuturo: PermessoEntitaStoredProcedure[];

  constructor(
    private backendUtilityService: BackendUtilityService,
    private loginService: JwtLoginService,
    private utenteStrutturaService: UtenteStrutturaService,
    private ambitiSemanticiService: AmbitiSemanticiService,
    private messageService: MessageService,
    private datepipe: DatePipe,
    private permissionManagerService: GestoriPermessiBlackboxService,
    private getsionePermessiService: GestionePermessiService,
    private ribaltoneDaLanciareService: RibaltoneDaLanciareService,
    private confirmationService: ConfirmationService,
    private applicazioniService: ApplicazioniService
  ) {}

  ngAfterViewInit() {
    setTimeout(() => {
      this.applicazioniService.appNameSelection("Baborg - Matrice Internauta");
    }, 0);
  }

  ngOnInit() {
    this.backendUtilityService.newDate(getInternautaUrl(BaseUrlType.Tools)).then((data) => {
      this.dataScelta = data;
      this.dataSceltaNoTime = new Date(this.dataScelta.toDateString());
      this.dataOggi = data;
      this.dataOggiNoTime = new Date(this.dataOggi.toDateString());
      this.dataInizio = new Date(this.dataOggi.toDateString());
    });
    const windowWidth = window.innerWidth;
    this.schermoPiccolo = windowWidth <= 1024;

    this.subscriptions.push(
      this.loginService.loggedUser$.subscribe((u: UtenteUtilities) => {
        this.utenteConnesso = u;
        this.utente = u.getUtente();
        console.log("utenteConnesso: ", this.utenteConnesso);
        this.aziendaSelezionata = u
          .getUtente()
          .aziendeAttive.find((a) => a.id === u.getUtente().idPersona.fk_idAziendaDefault.id);
      })
    );

    this.checkIfUtenteHasPermissionToOpenDelegates(this.utenteConnesso);
  }

  public mostraPopupLanciaRibaltorgVisible() {
    console.log(this.popupLanciaRibaltorgVisible);
    this.popupLanciaRibaltorgVisible = true;
    console.log(this.popupLanciaRibaltorgVisible);
  }

  // public aziendaSelezionataEmit(value: Azienda) {
  //   // console.log("aziendaSelezionataEmit VALUE = ", value);
  //   if (value) {
  //     this.userPermessionsGrid = [];
  //     this.aziendaSelezionata = value;
  //     this.strutturaSelezionataPerDettaglio = null;
  //     this.utenteStrutturaPerDettaglio = null;
  //   }
  // }

  // public strutturaSelezionataEmit(value: Struttura) {
  //   // console.log("strutturaSelezionataEmit VALUE= ", value);
  //   if (value) {
  //     this.strutturaSelezionataPerDettaglio = value;
  //     this.idStrutturaSelezionata = this.strutturaSelezionataPerDettaglio.id;
  //     if (this.ambitiSemantici.length > 0) {
  //       this._cols = this.createColumns(this.ambitoSemantico);
  //       this.onLoadDataUtenti();
  //     } else {
  //       this.loadAmbitiSemantici();
  //       this.strutturaSelezionataEmit(null);
  //     }
  //   }
  // }

  // public utenteStrutturaSelezionatoEmit(value: UtenteStruttura) {
  //   (utenteStrutturaSelezionatoEmit)="utenteStrutturaSelezionatoEmit($event)"
  // no need for utenteStrutturaSelezionatoEmit, the component calcs its strutturaSelezionata even if a user is selected
  //   console.log("utenteStrutturaSelezionatoEmit VALUE= ", value);
  //   if (value) {
  //     this.utenteStrutturaPerDettaglio = value;
  //     this.idStrutturaSelezionata = this.utenteStrutturaPerDettaglio.idStruttura.id;
  //   }
  // }

  /**
   * closes the #slider and gives the #main section full or 70% width
   */
  openCloseNavbar() {
    if (this.openCloseNav == false) {
      this.openNav();
      this.openCloseNav = true;
    } else {
      this.closeNav();
      this.openCloseNav = false;
    }
  }

  closeNav() {
    const windowWidth = window.innerWidth;
    this.removeClass("openSidenav", "is-active");
    this.removeClass("mySidenav", "width90vw");
    this.removeClass("mySidenav", "width30vw");
    this.removeClass("main", "marginLeft30vw");
    if (windowWidth < 800) {
      this.addClass("mySidenav", "widthZero");
      this.addClass("main", "marginLeftZero");
    }
    if (windowWidth > 800) {
      this.addClass("mySidenav", "widthZero");
      this.addClass("main", "marginLeftZero");
    }
  }

  /**
   * opens the #slider and gives the #main section full or 70% width
   */
  openNav() {
    const windowWidth = window.innerWidth;
    this.addClass("openSidenav", "is-active");
    this.removeClass("mySidenav", "widthZero");
    this.removeClass("mySidenav", "width90vw");
    this.removeClass("main", "marginLeft30vw");
    this.removeClass("main", "marginLeftZero");
    if (windowWidth < 800) {
      this.addClass("mySidenav", "width90vw");
      this.addClass("main", "marginLeftZero");
    }
    if (windowWidth > 800) {
      this.addClass("mySidenav", "width30vw"); // .style.width = "30vw";
      this.addClass("main", "marginLeft30vw"); // .style.marginLeft = "30vw";
    }
  }

  /**
   * adds a given class to a given id
   * @param myId
   * @param myClass
   */
  addClass(myId, myClass) {
    let element, arr;
    element = document.getElementById(myId);
    arr = element.className.split(" ");
    if (arr.indexOf(myClass) === -1) {
      element.className += " " + myClass;
    }
  }
  /**
   * removes a given class from a given id
   * @param myId
   * @param myClass
   */
  removeClass(myId, myClass) {
    let element, arr, elemToDelete;
    element = document.getElementById(myId);
    arr = element.className.split(" ");
    elemToDelete = arr.indexOf(myClass);
    if (elemToDelete !== -1) {
      arr.splice(elemToDelete, 1);
      element.className = arr.join(" ");
    }
  }

  public handleEvent(nome: string, event) {
    console.log("in handle event", nome, event);
    switch (nome) {
      case "completeMethod":
        if (this.aziendaSelezionata) {
          this.filter(event);
        } else {
          this.messageService.add({
            severity: "warn",
            summary: "Azienda non selezionata",
            detail: "Seleziona prima l'azienda",
          });
        }
        break;
      case "onSelect":
        this.selectAmbito(event);
        break;
      case "onClear":
        // this.selectAmbito(null);
        break;
    }
  }

  private buildFilterAndSortsAmbiti(): FiltersAndSorts {
    const filtersAndSorts: FiltersAndSorts = new FiltersAndSorts();
    filtersAndSorts.addSort(new SortDefinition("semantica", SORT_MODES.asc));
    filtersAndSorts.addFilter(new FilterDefinition("idAziende", FILTER_TYPES.not_string.equals, ","));
    filtersAndSorts.addFilter(new FilterDefinition("idAziende", FILTER_TYPES.not_string.equals, this.aziendaSelezionata.id));
    // filtersAndSorts.addSort(new SortDefinition(titleFilter, SORT_MODES.asc));

    return filtersAndSorts;
  }

  private buildInitialFiltersAndSortsUtenti(idStruttura: number, pDataScelta?: Date): FiltersAndSorts {
    const initialFiltersAndSorts = new FiltersAndSorts();
    /* initialFiltersAndSorts.addFilter(new FilterDefinition("utenteStrutturaList.idStruttura.id", FILTER_TYPES.not_string.equals, idStruttura));
    initialFiltersAndSorts.addSort(new SortDefinition("idPersona.cognome", SORT_MODES.asc));
    initialFiltersAndSorts.addSort(new SortDefinition("idPersona.nome", SORT_MODES.asc)); */
    initialFiltersAndSorts.addFilter(new FilterDefinition("idStruttura.id", FILTER_TYPES.not_string.equals, idStruttura));
    initialFiltersAndSorts.addSort(new SortDefinition("idUtente.idPersona.cognome", SORT_MODES.asc));
    initialFiltersAndSorts.addSort(new SortDefinition("idUtente.idPersona.nome", SORT_MODES.asc));
    if (pDataScelta !== null && pDataScelta instanceof Date) {
      const pDataSceltaNoTime = new Date(pDataScelta.toDateString());
      if (pDataSceltaNoTime.getTime() !== this.dataSceltaNoTime.getTime()) {
        initialFiltersAndSorts.addAdditionalData(
          new AdditionalDataDefinition("dataRiferimento", pDataScelta.getTime().toString())
        );
      }
    } else {
      initialFiltersAndSorts.addAdditionalData(
        new AdditionalDataDefinition("dataRiferimento", this.dataScelta.getTime().toString())
      );
    }
    initialFiltersAndSorts.addAdditionalData(
      new AdditionalDataDefinition("idProvenienzaOggetto", this.idStrutturaSelezionata.toString())
    );
    const ambitiTipi: { ambiti: string; tipi: string } =
      this.getsionePermessiService.getTipoAndAmbitoAdditionalDataFromAmbitoSemantico(this.ambitoSemantico);
    initialFiltersAndSorts.addAdditionalData(new AdditionalDataDefinition("ambitiPermesso", ambitiTipi.ambiti));
    initialFiltersAndSorts.addAdditionalData(new AdditionalDataDefinition("tipiPermesso", ambitiTipi.tipi));
    initialFiltersAndSorts.addAdditionalData(new AdditionalDataDefinition("OperationRequested", "CaricaSottoResponsabili"));
    // initialFiltersAndSorts.rows = NO_LIMIT;

    return initialFiltersAndSorts;
  }

  private buildPageConfig(): PagingConf {
    const pageConfNoLimit: PagingConf = {
      conf: {
        page: 0,
        size: 999999,
      },
      mode: "PAGE",
    };
    return pageConfNoLimit;
  }

  private filter(event) {
    if (event) {
      if (this.ambitiSemantici) {
        this.filteredAmbitiSemantici = this.ambitiSemantici.filter(
          (ambito) => ambito.semantica.toLowerCase().indexOf(event.query.toLowerCase()) >= 0
        );
      }
    }
  }

  private loadAmbitiSemantici() {
    const projectionAmbiti =
      ENTITIES_STRUCTURE.permessi.ambitisemantici.customProjections.AmbitiSemanticiWithPredicatiAmbitiExpanded;
    this.subscriptions.push(
      this.ambitiSemanticiService.getData(projectionAmbiti, this.buildFilterAndSortsAmbiti()).subscribe(
        (data) => {
          if (data && data.results) {
            this.ambitiSemantici = <AmbitoSemantico[]>data.results;

            this.filteredAmbitiSemantici = this.ambitiSemantici;

            this.ambitoSemantico = this.ambitiSemantici.filter((ambito: AmbitoSemantico) => ambito.default_ambito === true)[0];

            this.globalAmbitiTipi = this.getsionePermessiService.getTipiAndAmbitiFromAmbitiSemantici(this.ambitiSemantici);
          } else {
            this.filteredAmbitiSemantici = [];
          }
        },
        () => {
          this.messageService.add({
            severity: "error",
            summary: "Errore nel backend",
            detail: "Errore nello scaricamento degli ambiti semantici dal database.",
          });
        }
      )
    );
  }

  private selectAmbito(event) {
    if (event && (this.strutturaSelezionataPerDettaglio || this.utenteStrutturaPerDettaglio)) {
      // console.log("inside SELECT, data event: ", this.ambitoSemantico);
      this._cols = this.createColumns(this.ambitoSemantico);

      if (this.strutturaSelezionataPerDettaglio) {
        this.idStrutturaSelezionata = this.strutturaSelezionataPerDettaglio.id;
        this.onLoadDataUtenti();
      }
      // else if (this.utenteStrutturaPerDettaglio) {
      //   this.idStrutturaSelezionata = this.utenteStrutturaPerDettaglio.idStruttura.id;
      // }
      // console.log("ID STRUTTURA selezionata : ", this.idStrutturaSelezionata);
    } else {
      this.messageService.add({
        severity: "warn",
        summary: "Seleziona la struttura o l'utente",
        detail: "Seleziona la struttura o l'utente.",
      });
      if (event) {
        this.ambitoSemantico = event.value;
      }
    }
  }

  createColumns(ambito: AmbitoSemantico): any[] {
    const columns = [];
    const that = this;
    that.permessiAssegnabili = [];
    columns.push({
      field: "utenteStruttura.idUtente.idPersona.descrizione",
      header: "Cognome Nome",
      fieldType: "string",
      style: { textAlign: "center", width: this.schermoPiccolo ? "9.375rem" : "20vw" },
    });
    ambito.predicatiAmbiti.forEach((predicatoAmbito) => {
      const needRuoloGestore = predicatoAmbito.ruoliGestori?.length > 0;
      const userHasRuoloGestore =
        this.utenteConnesso.getUtente().mappaRuoli[MODULI_RUOLO.MATRINT]?.length > 0 &&
        predicatoAmbito.ruoliGestori.filter(
          (n) =>
            this.utenteConnesso
              .getUtente()
              .mappaRuoli[MODULI_RUOLO.MATRINT].map((r) => r.nomeBreve)
              .indexOf(n) !== -1
        ).length > 0;
      const isPredicatoAmbitoForAziendaSelezionata =
        !predicatoAmbito.idAziende ||
        predicatoAmbito.idAziende.length === 0 ||
        predicatoAmbito.idAziende.includes(this.aziendaSelezionata.id);
      const needAbilitazioneGestorePerResponsabileStruttura =
        predicatoAmbito["abilitazioniGestori"]?.includes("RESPONSABILE_UTENTE_STRUTTURA") ||
        predicatoAmbito["abilitazioniGestori"]?.includes("DELEGATO_DI_RESPONSABILE_UTENTE_STRUTTURA");
      const isUserResponsabileStrutture = this.utenteConnesso.isResponsabile(true, this.aziendaSelezionata.codice);

      if (
        // Il predicatoAmbito deve essere dell'azienda selezionata
        isPredicatoAmbitoForAziendaSelezionata &&
        // Il predicatoAmbito o non necessita di priveligi (ruoli o abilitazioni)
        ((!needRuoloGestore && !needAbilitazioneGestorePerResponsabileStruttura) ||
          // O i privilegi sono soddisfatti
          (needRuoloGestore && userHasRuoloGestore) ||
          (needAbilitazioneGestorePerResponsabileStruttura && isUserResponsabileStrutture))
      ) {
        if (!!!columns.find((c) => c.field === predicatoAmbito.idPredicato.predicato)) {
          columns.push({
            field: predicatoAmbito.idPredicato.predicato,
            idPredicato: predicatoAmbito.idPredicato.id,
            predicato: predicatoAmbito.idPredicato.predicato,
            header: predicatoAmbito.idPredicato.descrizione,
            fieldType: "string",
            style: { textAlign: "center" },
          });
          that.permessiAssegnabili.push({
            value: predicatoAmbito.idPredicato.predicato,
            label: predicatoAmbito.idPredicato.descrizione,
          });
        }
      }
    });
    return columns;
  }

  // public handleLoadDataEvent(nome: string, event: any) {
  // make tha table not load lazy => to not load 2 times data at fist run
  //   // (onLazyLoad)="handleLoadDataEvent('onLazyLoad', $event)"
  //   switch (nome) {
  //     case "onLazyLoad":
  //         this.onLoadDataUtenti(event);
  //       break;
  //   }
  // }

  onLoadDataUtenti(event?: any) {
    const projectionUtenti = "UtenteStrutturaWithIdAfferenzaStrutturaAndUtenteAndIdPersonaAndPermessiCustom";
    this.userPermessionsGridLoading = true;
    this.subscriptions.push(
      this.utenteStrutturaService
        .getData(
          projectionUtenti,
          this.buildInitialFiltersAndSortsUtenti(this.idStrutturaSelezionata),
          buildLazyEventFiltersAndSorts(event, this._cols, this.datepipe),
          this.buildPageConfig()
        )
        .subscribe(
          (res) => {
            if (res && res.results) {
              // console.log("res", res);
              this.utentiStruttura = <UtenteStruttura[]>res.results;
              // console.log("numero di utenti nella struttura: ", this.utentiStruttura);
              this._totalRecords = res.page.totalElements;
              this.userPermessionsGrid = [];

              this.utentiStruttura.sort((us1, us2) => {
                const des1 = us1.idUtente.idPersona.descrizione.toUpperCase(); // ignora maiuscole e minuscole
                const des2 = us2.idUtente.idPersona.descrizione.toUpperCase(); // ignora maiuscole e minuscole
                if (des1 < des2) {
                  return -1;
                }
                if (des1 > des2) {
                  return 1;
                }
                return 0;
              });

              this.utentiStruttura.forEach((utenteStruttura) => {
                this.userPermessionsGrid.push(this.buildPermessiDataRow(utenteStruttura, this.ambitoSemantico));
              });
            }
            this.selectedRows = [];
            if (this.utenteStrutturaPerDettaglio) {
              // console.log("_utenteStrutturaSelezionatoDaCombo", this.utenteStrutturaPerDettaglio);
              // come selectedRow non gli posso passare direttamente this._utenteStrutturaSelezionatoDaCombo, ma devo filtrare this.utentiStruttura basandomi
              this.selectedRows = this.userPermessionsGrid.filter(
                (e) =>
                  this.utenteStrutturaPerDettaglio.idUtente.idPersona.codiceFiscale ===
                    e.utenteStruttura.idUtente.idPersona.codiceFiscale &&
                  this.utenteStrutturaPerDettaglio.idAfferenzaStruttura.codice === e.utenteStruttura.idAfferenzaStruttura.codice
              );
              //prendo l'indice dell'elemento che ho selezionato e che voglio visualizzare
              let indexSelectedRow = this.userPermessionsGrid.findIndex((e) => {
                return (
                  this.utenteStrutturaPerDettaglio.idUtente.idPersona.codiceFiscale ===
                    e.utenteStruttura.idUtente.idPersona.codiceFiscale &&
                  this.utenteStrutturaPerDettaglio.idAfferenzaStruttura.codice === e.utenteStruttura.idAfferenzaStruttura.codice
                );
              });
              //abbasso l'indice di 1 elemento, perchè c'è l'header della tabella che copre l'elemento su cui farò lo scroll. Così facendo l'elemento
              // che voglio vedere si posizionerà esattamente sotto l'header
              if (indexSelectedRow > 1) {
                indexSelectedRow = indexSelectedRow - 1;
              }
              //faccio lo scroll sull'indice
              setTimeout(() => {
                //prendo tutte le righe della tabella
                const selRowsElm: any[] = this.dtTabellaPermessi.el.nativeElement.getElementsByClassName(
                  "riga-tablebody p-datatable-selectable-row ng-star-inserted"
                );
                //scrollo sulla riga che ho preso
                if (selRowsElm.length > 0) {
                  selRowsElm[indexSelectedRow].scrollIntoView();
                }
                this.userPermessionsGridLoading = false;
              }, 5);
            } else {
              this.userPermessionsGridLoading = false;
            }
          },
          () => {
            this.messageService.add({
              severity: "error",
              summary: "Errore nel backend",
              detail: "Errore nello scaricamento degli utenti dal database.",
            });
          }
        )
    );
  }

  buildPermessiDataRow(utenteStruttura: UtenteStruttura, ambito: AmbitoSemantico): any {
    const res: any = {
      utenteStruttura: utenteStruttura,
    };
    ambito.predicatiAmbiti.forEach((predicatoAmbito) => {
      if (!!!res[predicatoAmbito.idPredicato.predicato]) {
        res[predicatoAmbito.idPredicato.predicato] = {
          checked: false,
          predicato: predicatoAmbito.idPredicato,
        };
      }
    });

    /*  Se la struttura non è quella selezionata, allora sto considerando un sottoresponsabile,
        altrimenti devo vedere il bitruoli e calcolarmi il suo ruolo

    */
    const afferenzaRole =
      utenteStruttura.fk_idStruttura.id !== this.idStrutturaSelezionata
        ? { cod: "SR", desc: "Sotto Responsabile" }
        : // tslint:disable-next-line: no-bitwise
        utenteStruttura.responsabile
        ? { cod: "R", desc: "Responsabile" }
        : // (utenteStruttura.bitRuoli & 128) === 128 ? {"cod": "SR", "desc": "Sotto Responsabile"} :  // altrimenti se supera 128 allora è un SR
          { cod: "", desc: "" }; // altrimenti non è nulla
    res.afferenzaRole = afferenzaRole;

    // Per i sottoresponsabili non si vuole vedere l'appartenenza
    // rowData.utenteStruttura.idAfferenzaStruttura.codice === 'DIRETTA' && rowData.afferenzaRole.cod !== 'SR' ? 'D' :
    // rowData.utenteStruttura.idAfferenzaStruttura.codice === 'FUNZIONALE' && rowData.afferenzaRole.cod !== 'SR' ? 'F' :
    // rowData.afferenzaRole.cod !== 'SR' ? 'U' : ''
    const tipoAfferenzaStruttura =
      utenteStruttura.idAfferenzaStruttura.codice === "DIRETTA" && afferenzaRole.cod !== "SR"
        ? { cod: "D", desc: "Diretta" }
        : utenteStruttura.idAfferenzaStruttura.codice === "FUNZIONALE" && afferenzaRole.cod !== "SR"
        ? { cod: "F", desc: "Funzionale" }
        : afferenzaRole.cod !== "SR"
        ? { cod: "U", desc: "Unificata" }
        : { cod: "", desc: "" };
    res.tipoAfferenzaStruttura = tipoAfferenzaStruttura;

    const permessiUtente: PermessoEntitaStoredProcedure[] = utenteStruttura.idUtente.permessiFilteredByAdditionalData;
    permessiUtente.forEach((permessoEntitaStoredProcedure) => {
      const categorie = permessoEntitaStoredProcedure.categorie;
      categorie.forEach((categoria) => {
        const permessi: PermessoStoredProcedure[] = categoria.permessi;
        permessi.forEach((permesso) => {
          if (
            ambito.predicatiAmbiti.find(
              (predicatoAmbito) =>
                predicatoAmbito.ambito === categoria.ambito &&
                predicatoAmbito.tipo === categoria.tipo &&
                predicatoAmbito.idPredicato.predicato === permesso.predicato
            )
          ) {
            if (res[permesso.predicato]) {
              res[permesso.predicato].checked = true;
            }
          }
        });
      });
    });

    return res;
  }

  reloadPermessiUtentiSelezionati(utenti: Utente[]) {
    const projectionUtenti = "UtenteStrutturaWithIdAfferenzaStrutturaAndUtenteAndIdPersonaAndPermessiCustom";

    /* const initialFiltersAndSorts = new FiltersAndSorts();
    initialFiltersAndSorts.addFilter(new FilterDefinition("idStruttura.id", FILTER_TYPES.not_string.equals, this.idStrutturaSelezionata));
    initialFiltersAndSorts.addFilter(new FilterDefinition("idUtente.id", FILTER_TYPES.not_string.equals, utente.id));
    initialFiltersAndSorts.addAdditionalData(new AdditionalDataDefinition("dataPermesso", this.dataScelta.getTime().toString())); */
    const initialFiltersAndSorts = this.buildInitialFiltersAndSortsUtenti(this.idStrutturaSelezionata);
    utenti.forEach((utente) => {
      initialFiltersAndSorts.addFilter(new FilterDefinition("idUtente.id", FILTER_TYPES.not_string.equals, utente.id));
    });
    this.userPermessionsGridLoading = true;
    this.subscriptions.push(
      this.utenteStrutturaService.getData(projectionUtenti, initialFiltersAndSorts, null, this.buildPageConfig()).subscribe(
        (res) => {
          let utentiStruttura: UtenteStruttura[] = [];
          if (res && res.results) {
            // console.log("reload utenteStruttura ricaricato", res);
            utentiStruttura = res.results;
            utentiStruttura.forEach((utenteStruttura) => {
              // utente.permessiFilteredByAdditionalData = utenteStruttura.idUtente.permessiFilteredByAdditionalData;
              const index: number = this.userPermessionsGrid.findIndex(
                (obj) => obj.utenteStruttura.idUtente.id === utenteStruttura.idUtente.id
              );
              if (index >= 0) {
                this.userPermessionsGrid[index] = this.buildPermessiDataRow(utenteStruttura, this.ambitoSemantico);
              }
            });
            const idUtentiDaRicaricare = utenti.map((utente) => utente.id);
            const idUtentiTrovati = utentiStruttura.map((utenteStrttura) => utenteStrttura.idUtente.id);
            const idUtentiNonTrovati = idUtentiDaRicaricare
              .filter((x) => idUtentiTrovati.indexOf(x) < 0)
              .concat(idUtentiTrovati.filter((x) => idUtentiDaRicaricare.indexOf(x) < 0));
            idUtentiNonTrovati.forEach((idUtente: number) => {
              const index: number = this.userPermessionsGrid.findIndex((obj) => obj.utenteStruttura.idUtente.id === idUtente);
              if (index >= 0) {
                const _utenteStruttura: UtenteStruttura = this.userPermessionsGrid[index].utenteStruttura;
                _utenteStruttura.idUtente.permessiFilteredByAdditionalData = [];
                this.userPermessionsGrid[index] = this.buildPermessiDataRow(_utenteStruttura, this.ambitoSemantico);
              }
            });
          }
          this.selectedRows = [];
          this.userPermessionsGridLoading = false;
        },
        () => {
          this.messageService.add({
            severity: "error",
            summary: "Errore nel backend",
            detail: "Errore nel reload dei permessi dell'utente",
          });
        }
      )
    );
  }

  /**
   * L'utente ha aggiunto o tolto un permesso ad un utente. Voglio salvare questa informazione
   * @param event
   * @param col
   * @param data
   */
  public onChangeValuePermesso(event: Event, col, utenteStruttura: UtenteStruttura, ambitoSemantico: AmbitoSemantico) {
    const clickedElement = event.currentTarget as HTMLElement;
    const permessoAggiunto: boolean = event.target["checked"];
    const utenteCliccato: Utente = utenteStruttura.idUtente;
    const predicato: string = col.predicato;

    if (!this.selectedRows.find((row) => row.utenteStruttura.idUtente.id !== utenteCliccato.id)) {
      // Svuoto i selezionati se viene assegnato un permesso sulla riga di un utente non selezionato
      this.selectedRows = [];
    }
    // controllo che se sto aggiungendo / rimuovendo un permesso non lo aggiungo se c'è già alla data odierna e non lo rimuovo se già non c'è
    const selectedUtenti: Utente[] = this.selectedRows
      .filter(
        (row) =>
          row.utenteStruttura.idUtente.id !== utenteCliccato.id &&
          ((permessoAggiunto && !row[predicato].checked) || (!permessoAggiunto && row[predicato].checked))
      )
      .map((row) => row.utenteStruttura.idUtente);

    selectedUtenti.push(utenteCliccato);
    const permissionRowBeforeUpdate: any = {};
    const permissionRowIndex = this.userPermessionsGrid.findIndex((row) => row.utenteStruttura.idUtente.id === utenteCliccato.id);
    if (permissionRowIndex >= 0) {
      Object.assign(permissionRowBeforeUpdate, this.userPermessionsGrid[permissionRowIndex]);
    }
    if (selectedUtenti.length === 1) {
      this.changePermission(
        clickedElement,
        permessoAggiunto,
        predicato,
        utenteStruttura,
        selectedUtenti,
        ambitoSemantico,
        permissionRowBeforeUpdate,
        permissionRowIndex
      );
    } else {
      this.confirmationService.confirm({
        message: `stai ${
          permessoAggiunto ? "attribuendo" : "togliendo"
        } il permesso ${predicato} a tutti gli utenti selezionati a partire dal ${this.datepipe.transform(
          this.dataSceltaNoTime,
          "dd/MM/yyyy"
        )}. Ok?`,
        accept: () => {
          this.changePermission(
            clickedElement,
            permessoAggiunto,
            predicato,
            utenteStruttura,
            selectedUtenti,
            ambitoSemantico,
            permissionRowBeforeUpdate,
            permissionRowIndex
          );
        },
        reject: () => {
          if (permissionRowIndex >= 0) {
            this.userPermessionsGrid[permissionRowIndex] = permissionRowBeforeUpdate;
          }
        },
      });
    }
  }

  // tslint:disable-next-line:max-line-length
  private async changePermission(
    clickedElement: HTMLElement,
    permessoAggiunto: boolean,
    predicato: string,
    utenteStruttura: UtenteStruttura,
    selectedUtenti: Utente[],
    ambitoSemantico: AmbitoSemantico,
    permissionRowBeforeUpdate: any,
    permissionRowIndex
  ) {
    clickedElement.setAttribute("disabled", "true");
    /* visto che l'utente su cui clicco potrebbe sia essere selezionato che non essere selezionato con il checkBox di sinistra,
     * per sicurezza se c'è lo rimuovo da quelli selezionati e lo aggiungo di nuovo prendendolo da quello sul quale si è cliccato il check del permesso
     */
    const permessiAggiunti: OggettonePermessiEntitaGenerator = new OggettonePermessiEntitaGenerator(null);
    let permessiDaSalvare = [];
    if (permessoAggiunto) {
      // chiama aggunto permesso
      permessiDaSalvare = this.aggiungiPermessoUtente(
        selectedUtenti,
        predicato,
        ambitoSemantico,
        this.idStrutturaSelezionata,
        permessiAggiunti
      );
      // console.log(permessiDaSalvare);
    } else {
      permessiDaSalvare = this.eliminaPermessoUtente(selectedUtenti, predicato, ambitoSemantico, this.idStrutturaSelezionata);
    }
    // this.callBlackBox(permessidiFlussoDaSalvare);
    this.subscriptions.push(
      this.permissionManagerService
        .managePermissionsAdvanced(
          permessiDaSalvare,
          permessiAggiunti.getPermessiEntita(),
          this.dataSceltaNoTime,
          this.globalAmbitiTipi.ambiti,
          this.globalAmbitiTipi.tipi
        )
        .subscribe(
          () => {
            this.getsionePermessiService.sendForceChildrenReload(); // dico ai figli di ricaricare i dati.
            this.messageService.add({
              severity: "success",
              summary: "Permesso modificato",
              detail: "E' stato modificato il permesso.",
            });
            // this.disableCheckbox = false;
            this.reloadPermessiUtentiSelezionati(selectedUtenti);

            setTimeout(() => {
              clickedElement.removeAttribute("disabled");
            }, 1500);
          },
          (err: HttpErrorResponse) => {
            if (err.status === 409) {
              if (err.error.code === "permesso_futuro") {
                const errorObj: any[] = JSON.parse(err.error.message);
                console.table(errorObj);
                this.conflittiPermessi = this.createConflittiPermessiArray(
                  errorObj,
                  this.utentiStruttura,
                  permessiAggiunti,
                  true,
                  this.ambitoSemantico
                );
                this.displayConflitti = true;
              }
            } else {
              this.messageService.add({
                severity: "error",
                summary: "Errore nel backend",
                detail: "Non è stato possibile modificare il permesso.",
              });
            }
            // utente.permessiFilteredByAdditionalData = permissionBeforeUpdate;
            // const index = this.userPermessionsGrid.findIndex(row => row.utenteStruttura.idUtente.id === utente.id);
            if (permissionRowIndex >= 0) {
              this.userPermessionsGrid[permissionRowIndex] = permissionRowBeforeUpdate;
            }
            // this.disableCheckbox = false;
            setTimeout(() => {
              clickedElement.removeAttribute("disabled");
            }, 1500);
          }
        )
    );
  }

  public structuresSelectionEmit(entitySelected: StructuresSelectionValues) {
    switch (entitySelected.changed) {
      case StructuresSelectionObject.Azienda:
        this.userPermessionsGrid = [];
        this.aziendaSelezionata = entitySelected.azienda;
        this.strutturaSelezionataPerDettaglio = null;
        this.utenteStrutturaPerDettaglio = null;
        this.loadAmbitiSemantici();
        break;
      case StructuresSelectionObject.Struttura:
        this.strutturaSelezionataPerDettaglio = entitySelected.struttura;
        this.idStrutturaSelezionata = this.strutturaSelezionataPerDettaglio.id;
        if (this.ambitiSemantici.length > 0) {
          this._cols = this.createColumns(this.ambitoSemantico);
          this.onLoadDataUtenti();
        } else {
          this.loadAmbitiSemantici();
          // this.strutturaSelezionataEmit(null);
        }
        this.utenteStrutturaPerDettaglio = null;
        break;
      case StructuresSelectionObject.UtenteStruttura:
        this.utenteStrutturaPerDettaglio = entitySelected.utenteStruttura;
        break;
      case StructuresSelectionObject.DataRiferimento:
        this.dataScelta = entitySelected.dataRiferimento;
        this.dataSceltaNoTime = new Date(this.dataScelta.toDateString());
        if (this.ambitoSemantico && this.strutturaSelezionataPerDettaglio) {
          this.onLoadDataUtenti();
        }
        // this.strutturaSelezionataPerDettaglio = null;
        // this.utenteStrutturaPerDettaglio = null;
        break;
    }
  }

  onChangeDate(data: Date) {
    // console.log("Dentro onchangeData: ", data);
    // console.log("Dentro onchangeData: ", data.toDateString());
    if (data) {
      this.dataScelta = data;
      this.dataSceltaNoTime = new Date(this.dataScelta.toDateString());
    }
    if (this.ambitoSemantico) {
      this.onLoadDataUtenti();
    }
  }

  // tslint:disable-next-line:max-line-length
  private aggiungiPermessoUtente(
    utentiInteressati: Utente[],
    predicatoDaAggiungere: string,
    ambitoSemanticoDaAggiungere: AmbitoSemantico,
    idProvenienzaOggettoACuiAggiungere: number,
    permessiAggiunti: OggettonePermessiEntitaGenerator,
    isOpCollettiva: boolean = false
  ): PermessoEntitaStoredProcedure[] {
    // const permessiDiFlussoUtente = utente.permessiDiFlusso || [];
    console.log("AGGIUNGO PERMESSO");

    const permessiUtente = new OggettonePermessiEntitaGenerator(null);
    utentiInteressati.forEach(async (utente) => {
      permessiUtente.addPermessoEntitaStoredProcedures(utente.permessiFilteredByAdditionalData);
      ambitoSemanticoDaAggiungere.predicatiAmbiti
        .filter((predicatoAmbito) => predicatoAmbito.idPredicato.predicato === predicatoDaAggiungere)
        .forEach((predicatoAmbitoFiltrato) => {
          const soggetto = new EntitaStoredProcedure();
          soggetto.id_provenienza = utente.id;
          soggetto.schema = "baborg";
          soggetto.table = "utenti";

          const oggetto = new EntitaStoredProcedure();
          oggetto.id_provenienza = idProvenienzaOggettoACuiAggiungere;
          oggetto.schema = "baborg";
          oggetto.table = "strutture";

          /* Va effettuato un controllo nell'oggettone */
          let dataInizio: Date = null;
          let permesso: PermessoStoredProcedure;

          if (isOpCollettiva) {
            const pTemp: PermessoStoredProcedure = permessiUtente.buildPermesso(
              predicatoDaAggiungere,
              false,
              false,
              false,
              APPLICATION,
              null,
              null,
              null
            );
            const userHasPermission = permessiUtente.userHasPermission(
              soggetto,
              oggetto,
              predicatoAmbitoFiltrato.ambito,
              predicatoAmbitoFiltrato.tipo,
              [pTemp]
            );
            if (!userHasPermission) {
              const dataInizioNoTime = new Date(this.dataInizio.toDateString());
              if (dataInizioNoTime.getTime() === this.dataOggiNoTime.getTime()) {
                //caso in cui siamo a oggi
                permesso = permessiUtente.buildPermesso(
                  predicatoDaAggiungere,
                  false,
                  false,
                  false,
                  APPLICATION,
                  null,
                  null,
                  this.dataFine
                );
              } else {
                //caso in cui permesso futuro
                dataInizio = dataInizioNoTime;
                permesso = permessiUtente.buildPermesso(
                  predicatoDaAggiungere,
                  false,
                  false,
                  false,
                  APPLICATION,
                  null,
                  dataInizio,
                  this.dataFine
                );
              }
            }
          } else {
            if (this.dataSceltaNoTime.getTime() === this.dataOggiNoTime.getTime()) {
              // dataInizio = new Date();
              permesso = permessiUtente.buildPermesso(predicatoDaAggiungere, false, false, false, APPLICATION, null, null, null);
            } else {
              dataInizio = this.dataSceltaNoTime;
              permesso = permessiUtente.buildPermesso(
                predicatoDaAggiungere,
                false,
                false,
                false,
                APPLICATION,
                null,
                dataInizio,
                null
              );
            }
          }
          permessiUtente.managePermessoOggettone(
            soggetto,
            oggetto,
            predicatoAmbitoFiltrato.ambito,
            predicatoAmbitoFiltrato.tipo,
            [permesso],
            OggettoneOperation.ADD
          );
          permessiAggiunti.managePermessoOggettone(
            soggetto,
            oggetto,
            predicatoAmbitoFiltrato.ambito,
            predicatoAmbitoFiltrato.tipo,
            [permesso],
            OggettoneOperation.ADD
          );
        });
    });
    return permessiUtente.getPermessiEntita();
  }

  private eliminaPermessoUtente(
    utentiInteressati: Utente[],
    predicatoDaEliminare: string,
    ambitoSemanticoDaCuiEliminare: AmbitoSemantico,
    idProvenienzaOggettoDaCuiEliminare: number,
    isOpCollettiva: boolean = false
  ): PermessoEntitaStoredProcedure[] {
    // const permessiDiFlussoUtente = utente.permessiDiFlusso;
    console.log("inizio, ELIMINO PERMESSO");
    // const permessiUtente = new OggettonePermessiEntitaGenerator(utenteSelezionato.permessiFilteredByAdditionalData);
    const permessiUtente = new OggettonePermessiEntitaGenerator(null);

    utentiInteressati.forEach((utente) => {
      permessiUtente.addPermessoEntitaStoredProcedures(utente.permessiFilteredByAdditionalData);
      ambitoSemanticoDaCuiEliminare.predicatiAmbiti
        .filter((predicatoAmbito) => predicatoAmbito.idPredicato.predicato === predicatoDaEliminare)
        .forEach((predicatoAmbito) => {
          const soggetto = new EntitaStoredProcedure();
          soggetto.id_provenienza = utente.id;
          soggetto.schema = "baborg";
          soggetto.table = "utenti";

          const oggetto = new EntitaStoredProcedure();
          oggetto.id_provenienza = idProvenienzaOggettoDaCuiEliminare;
          oggetto.schema = "baborg";
          oggetto.table = "strutture";

          let dataFinePermesso: Date;
          if (isOpCollettiva) {
            dataFinePermesso = this.dataFine;
          } else {
            if (this.dataSceltaNoTime.getTime() === this.dataOggiNoTime.getTime()) {
              dataFinePermesso = this.dataScelta;
            } else {
              dataFinePermesso = new Date(this.dataScelta.getTime() - 1);
            }
          }
          const permesso: PermessoStoredProcedure = permessiUtente.buildPermesso(
            predicatoDaEliminare,
            false,
            false,
            false,
            APPLICATION,
            null,
            dataFinePermesso,
            null
          );
          permessiUtente.managePermessoOggettone(
            soggetto,
            oggetto,
            predicatoAmbito.ambito,
            predicatoAmbito.tipo,
            [permesso],
            OggettoneOperation.REMOVE
          );
        });
    });
    console.log("permessiUtente.getPermessiEntita();", permessiUtente.getPermessiEntita());

    return permessiUtente.getPermessiEntita();
  }
  // (onRowSelect)="handleRowSelect($event)"
  // handleRowSelect(event) {
  //   console.log("selected row data: ", event);
  // }
  /**
   * Se una data e' in futuro vado a caricare gli utenti alla data scelta
   * @param utentiInteressati
   * @param predicatoDaEliminare
   * @param ambitoSemanticoDaCuiEliminare
   * @param idProvenienzaOggettoDaCuiEliminare
   * @param isOpCollettiva
   * @param pDataDiLavoro
   */
  async eliminaPermessoUtenteInFuturo(
    utentiInteressati: Utente[],
    predicatoDaEliminare: string,
    ambitoSemanticoDaCuiEliminare: AmbitoSemantico,
    idProvenienzaOggettoDaCuiEliminare: number,
    isOpCollettiva: boolean = false,
    pDataDiLavoro?: Date
  ) {
    let dataDiLavoroNoTime: Date = null;
    let permessiDaSalvare: PermessoEntitaStoredProcedure[] = [];

    if (pDataDiLavoro !== null && pDataDiLavoro instanceof Date) {
      dataDiLavoroNoTime = new Date(pDataDiLavoro.toDateString());
    } else {
      // Non deve entrare qua, in teoria
      this.messageService.add({
        severity: "warn",
        summary: "Manca data fine",
        detail: "Data fine e' obbligatoria.",
      });
    }
    // se la data scelta nell albero e' uguale alla data scelta in pop up, abbiamo gia' i utenti caricati e facciamo eliminaPermessoUtente
    if (dataDiLavoroNoTime.getTime() === this.dataSceltaNoTime.getTime()) {
      permessiDaSalvare = this.eliminaPermessoUtente(
        utentiInteressati,
        predicatoDaEliminare,
        ambitoSemanticoDaCuiEliminare,
        idProvenienzaOggettoDaCuiEliminare,
        isOpCollettiva
      );
    } else if (dataDiLavoroNoTime.getTime() > this.dataSceltaNoTime.getTime()) {
      // se la data e' in futuro
      try {
        // console.log("data scelta e' in futuro: ", dataDiLavoroNoTime);
        const projectionUtenti = "UtenteStrutturaWithIdAfferenzaStrutturaAndUtenteAndIdPersonaAndPermessiCustom";
        // add filter struttura e data in futuro
        const initialFiltersAndSorts = this.buildInitialFiltersAndSortsUtenti(this.idStrutturaSelezionata, dataDiLavoroNoTime);
        // add filter utenti selezioanti
        utentiInteressati.forEach((utente) => {
          initialFiltersAndSorts.addFilter(new FilterDefinition("idUtente.id", FILTER_TYPES.not_string.equals, utente.id));
        });
        // synchronous call to retrive utenti in una data futura
        this.userPermessionsGridLoading = true;
        const res = await this.utenteStrutturaService
          .getData(projectionUtenti, initialFiltersAndSorts, null, this.buildPageConfig())
          .toPromise();
        // console.log("utentiInteressatiDaFuturo", res);

        let utentiStruttura: UtenteStruttura[] = [];
        if (res && res.results) {
          // utenti struttura
          utentiStruttura = res.results;
          // console.log("utenteStruttura ricaricato", utentiStruttura);
          // utenti
          const reloadedUtenti: Utente[] = utentiStruttura.map((data: UtenteStruttura) => data.idUtente);
          // console.log("Utenti: ", reloadedUtenti);
          // search tra utenti ricaricati gli utenti selezionati
          const selectedUtentiInteressati: Utente[] = [];
          utentiInteressati.forEach((utenteInteresato: Utente) => {
            for (let i = 0; i < reloadedUtenti.length; i++) {
              if (utenteInteresato.id === reloadedUtenti[i].id) {
                // utenti selezionati
                selectedUtentiInteressati.push(reloadedUtenti[i]);
              }
            }
          });
          // console.log("selectedUtenteInteressato :", selectedUtentiInteressati);
          permessiDaSalvare = this.eliminaPermessoUtente(
            selectedUtentiInteressati,
            predicatoDaEliminare,
            ambitoSemanticoDaCuiEliminare,
            idProvenienzaOggettoDaCuiEliminare,
            isOpCollettiva
          );
        }
        this.selectedRows = [];
        this.userPermessionsGridLoading = false;
      } catch (e) {
        console.log(e);
        this.messageService.add({
          severity: "error",
          summary: "Errore nel backend",
          detail: "Errore nel scaricamento dei utenti con permessi in una data futura.",
        });
      }
    }
    // console.log("permessiDaSalvare :", permessiDaSalvare);
    this.permessiDaSalvareDaFuturo = permessiDaSalvare;
  }

  openDialogCollettivi() {
    this.permessoSelezionato = "";
    this.opCollettiva = OggettoneOperation.ADD;
    this.dataInizio = new Date(this.dataOggi.toDateString());
    this.dataFine = null;
    this.displayCollettivi = true;
  }

  /**
   * assegnaPermessiCollettivi
   * @param oggettoOperation
   */
  async assegnaPermessiCollettivi(oggettoOperation: OggettoneOperation) {
    const permessoAggiunto: boolean = oggettoOperation === OggettoneOperation.ADD;
    const predicato = this.permessoSelezionato.value;
    console.log("selectedRows", this.selectedRows);
    // controllo che se sto aggiungendo / rimuovendo un permesso non lo aggiungo se c'è già alla data odierne e non lo rimuovo se già non c'è
    const selectedUtenti: Utente[] = this.selectedRows
      .filter((row) => (permessoAggiunto && !row[predicato].checked) || (!permessoAggiunto && row[predicato].checked))
      .map((row) => row.utenteStruttura.idUtente);
    console.log("selectedUtenti", selectedUtenti);
    // console.log("inside assegnaPermessiCollettivi, selected users: ", selectedUtenti);
    // console.log("predicato selezionato: ", predicato);
    let permessiAggiunti: OggettonePermessiEntitaGenerator = new OggettonePermessiEntitaGenerator(null);
    // console.log("permessi aggiunti: ", permessiAggiunti);
    let dataDiLavoro: Date;
    let permessiDaSalvare = [];
    console.log("permessiAggiunti:", permessiAggiunti);
    if (oggettoOperation === OggettoneOperation.ADD) {
      permessiDaSalvare = this.aggiungiPermessoUtente(
        selectedUtenti,
        predicato,
        this.ambitoSemantico,
        this.idStrutturaSelezionata,
        permessiAggiunti,
        true
      );
      dataDiLavoro = this.dataSceltaNoTime;
    } else {
      // Remove permesso
      // check if utente ha inserito data fine
      if (this.dataFine !== null && this.dataFine instanceof Date) {
        dataDiLavoro = this.dataFine;
        // check if data selezionata nel POPUP è uguale a data scelta nell'albero
        if (dataDiLavoro.getTime() === this.dataSceltaNoTime.getTime()) {
          // abbiamo gia' gli utenti caricati quindi facciamo elimina permesso
          permessiDaSalvare = this.eliminaPermessoUtente(
            selectedUtenti,
            predicato,
            this.ambitoSemantico,
            this.idStrutturaSelezionata,
            true
          );
        } else if (dataDiLavoro.getTime() > this.dataSceltaNoTime.getTime()) {
          // se la data selezionata e' nel futuro, synchronous call to eliminaPermessoUtenteInFuturo
          await this.eliminaPermessoUtenteInFuturo(
            selectedUtenti,
            predicato,
            this.ambitoSemantico,
            this.idStrutturaSelezionata,
            true,
            dataDiLavoro
          );
          permessiDaSalvare = this.permessiDaSalvareDaFuturo;
        } else {
          this.messageService.add({
            severity: "warn",
            summary: "Data sbagliata",
            detail: "Data scelta non puo' essere nel passato.",
          });
          return;
        }
      } else {
        this.messageService.add({
          severity: "warn",
          summary: "Manca data fine",
          detail: "Data fine e' obbligatoria.",
        });
        return;
      }
      // console.log("Data fine permesso: ", dataDiLavoro);
    }
    // console.log("permessi da salvare sono : ", permessiDaSalvare);
    this.permissionManagerService
      .managePermissionsAdvanced(
        permessiDaSalvare,
        permessiAggiunti.getPermessiEntita(),
        dataDiLavoro,
        this.globalAmbitiTipi.ambiti,
        this.globalAmbitiTipi.tipi
      )
      .subscribe(
        () => {
          this.getsionePermessiService.sendForceChildrenReload(); // dico ai figli di ricaricare i dati.
          this.reloadPermessiUtentiSelezionati(selectedUtenti);
          this.displayCollettivi = false;
          this.messageService.add({
            severity: "success",
            summary: "Permesso modificato",
            detail: "E' stato modificato il permesso.",
          });
        },
        (err: HttpErrorResponse) => {
          // console.log("errore chiamata");
          if (err.status === 409) {
            if (err.error.code === "permesso_futuro") {
              const errorObj: any[] = JSON.parse(err.error.message);
              console.table(errorObj);
              this.conflittiPermessi = this.createConflittiPermessiArray(
                errorObj,
                this.utentiStruttura,
                permessiAggiunti,
                true,
                this.ambitoSemantico
              );
              this.displayConflitti = true;
            }
          } else {
            this.messageService.add({
              severity: "error",
              summary: "Errore nel backend",
              detail: "Non è stato possibile modificare il permesso.",
            });
          }
          this.displayCollettivi = false;
        }
      );
  }

  handleCloseConflittoAssegnazionePermessi() {
    this.displayConflitti = false;
    this.dataInizio = new Date(this.dataOggi.toDateString());
    this.dataFine = null;
  }

  /**
   *
   * @param backendErrorObj
   * @param utentiStruttura
   * @param permessiAggiunti
   */
  createConflittiPermessiArray(
    backendErrorObj: any[],
    utentiStruttura: UtenteStruttura[],
    permessiAggiunti: OggettonePermessiEntitaGenerator,
    isOpCollettiva: boolean,
    ambitoSemantico: AmbitoSemantico
  ): MessageConflict[] {
    const datePipe = new DatePipe("it-IT");
    let messageConflict: MessageConflict;
    const messageConflictMap: Map<number, MessageConflict> = new Map();
    const conflittiPermessi = [];

    backendErrorObj.sort((a, b) => {
      const x = new Date(a.dataPermesso).getTime();
      const y = new Date(b.dataPermesso).getTime();
      return x - y;
    });

    backendErrorObj.forEach((permessoError) => {
      // console.log({ isOpCollettiva, dataSceltaNoTime: this.dataSceltaNoTime, dataInizio: this.dataInizio, compare: this.dataSceltaNoTime.getTime() === this.dataInizio.getTime() });
      messageConflict = {
        utenteDescrizione: utentiStruttura.find((u) => u.idUtente.id.toString() === permessoError.soggetto).idUtente.idPersona
          .descrizione,
        dataPermessoTrovatoString: datePipe.transform(new Date(permessoError.dataPermesso), "dd/MM/yyyy"),
        dataFinePermessoTrovatoString: permessoError.dataFinePermesso
          ? datePipe.transform(new Date(permessoError.dataFinePermesso), "dd/MM/yyyy")
          : "",
        dataPermessoTrovatoDate: new Date(permessoError.dataPermesso),
        dataFinePermessoTrovatoDate: permessoError.dataFinePermesso ? new Date(permessoError.dataFinePermesso) : null,
        isOpCollettiva: isOpCollettiva,
        dataFinePermessoAssegnataDate: null,
        predicatoDaAggiungere: permessoError.predicato,
        idProvenienzaSoggetto: permessoError.soggetto,
        idProvenienzaOggetto: permessoError.oggetto,
        ambitoSemanticoDaAggiungere: ambitoSemantico,
        permessiAggiunti: permessiAggiunti,
        ambito: permessoError.ambito,
        tipo: permessoError.tipo,
        utente: utentiStruttura.find((u) => u.idUtente.id.toString() === permessoError.soggetto).idUtente,
        selezionabile:
          new Date(permessoError.dataPermesso).getTime() >
          (isOpCollettiva ? this.dataInizio.getTime() : this.dataScelta.getTime()),
      };
      // console.log({ selezionabile: messageConflict.selezionabile, dataPermessoTrovato: ( new Date(permessoError.dataPermesso)).getTime(), maxDate: (isOpCollettiva ? this.dataInizio.getTime() : this.dataScelta.getTime()) });
      if (messageConflictMap.has(messageConflict.utente.id)) {
        console.log({
          utente: messageConflict.utenteDescrizione,
          dataPermessoTrovatoDate: messageConflict.dataPermessoTrovatoDate.getTime(),
          messageConflictMapDataPermessoTrovatoDate: messageConflictMap
            .get(messageConflict.utente.id)
            .dataPermessoTrovatoDate.getTime(),
        });
        if (
          messageConflict.dataPermessoTrovatoDate.getTime() <
          messageConflictMap.get(messageConflict.utente.id).dataPermessoTrovatoDate.getTime()
        ) {
          messageConflictMap.delete(messageConflict.utente.id);
          messageConflictMap.set(messageConflict.utente.id, messageConflict);
        }
      } else {
        messageConflictMap.set(messageConflict.utente.id, messageConflict);
      }
    });
    console.log({ messageConflictMap });
    messageConflictMap.forEach((value, key) => {
      conflittiPermessi.push(value);
    });
    return conflittiPermessi;
  }

  /**
   *
   * @param conflitti
   */
  checkIfIsAssegnataDataFinePermesso(conflitti: MessageConflict[]): boolean {
    return conflitti.every(
      (conflict: MessageConflict) =>
        (!!conflict.dataFinePermessoAssegnataDate &&
          conflict.dataFinePermessoAssegnataDate <= conflict.dataPermessoTrovatoDate) ||
        !conflict.selezionabile
    );
  }
  /**
   *
   * @param event
   */
  handleSelectDataAssegnataConflittoPermessi(event) {
    this.isDataFineAssegnataConflittiPermessi = this.checkIfIsAssegnataDataFinePermesso(this.conflittiPermessi);
    // console.log(this.isDataFineAssegnataConflittiPermessi);
  }

  /**
   * only ADD
   */
  handleConflittoAssegnazionePermesso() {
    let permessiDaSalvare = [];
    const permessiAggiunti: OggettonePermessiEntitaGenerator = new OggettonePermessiEntitaGenerator(null);
    const permessiUtente = new OggettonePermessiEntitaGenerator(null);
    const dataDiLavoro = this.dataSceltaNoTime;
    const selectedUtenti = this.conflittiPermessi.map((conflict: MessageConflict) => conflict.utente);
    const conflittiPermessiSelezionabili = this.conflittiPermessi.filter((conflict: MessageConflict) => conflict.selezionabile);

    if (this.checkIfIsAssegnataDataFinePermesso) {
      this.isDataFineAssegnataConflittiPermessi = false;

      conflittiPermessiSelezionabili.forEach((conflict: MessageConflict) => {
        permessiUtente.addPermessoEntitaStoredProcedures(conflict.utente.permessiFilteredByAdditionalData);
        conflict.ambitoSemanticoDaAggiungere.predicatiAmbiti
          .filter((predicatoAmbito) => predicatoAmbito.idPredicato.predicato === conflict.predicatoDaAggiungere)
          .forEach((predicatoAmbitoFiltrato) => {
            const soggetto = new EntitaStoredProcedure();
            soggetto.id_provenienza = Number(conflict.idProvenienzaSoggetto);
            soggetto.schema = "baborg";
            soggetto.table = "utenti";

            const oggetto = new EntitaStoredProcedure();
            oggetto.id_provenienza = Number(conflict.idProvenienzaOggetto);
            oggetto.schema = "baborg";
            oggetto.table = "strutture";

            let dataInizio: Date = null;
            let permesso: PermessoStoredProcedure;
            let dataFine: Date = conflict.dataFinePermessoAssegnataDate;
            const dataFineNoTime: Date = new Date(conflict.dataFinePermessoAssegnataDate.toDateString());
            const dataInizioTrovata: Date = new Date(conflict.dataPermessoTrovatoDate.toDateString());
            if (dataFineNoTime.getTime() === dataInizioTrovata.getTime()) {
              dataFine = new Date(dataFineNoTime.getTime() - 1);
            }
            // console.log("Data fine Assegnata: ", dataFine);

            if (conflict.isOpCollettiva) {
              const pTemp: PermessoStoredProcedure = permessiUtente.buildPermesso(
                conflict.predicatoDaAggiungere,
                false,
                false,
                false,
                APPLICATION,
                null,
                null,
                null
              );
              const userHasPermission = permessiUtente.userHasPermission(
                soggetto,
                oggetto,
                predicatoAmbitoFiltrato.ambito,
                predicatoAmbitoFiltrato.tipo,
                [pTemp]
              );
              if (!userHasPermission) {
                const dataInizioNoTime = new Date(this.dataInizio.toDateString());
                if (dataInizioNoTime.getTime() === this.dataOggiNoTime.getTime()) {
                  permesso = permessiUtente.buildPermesso(
                    conflict.predicatoDaAggiungere,
                    false,
                    false,
                    false,
                    APPLICATION,
                    null,
                    null,
                    dataFine
                  );
                } else {
                  dataInizio = dataInizioNoTime;
                }
              }
              permesso = permessiUtente.buildPermesso(
                conflict.predicatoDaAggiungere,
                false,
                false,
                false,
                APPLICATION,
                null,
                dataInizio,
                dataFine
              );
            } else {
              if (this.dataSceltaNoTime.getTime() === this.dataOggiNoTime.getTime()) {
                permesso = permessiUtente.buildPermesso(
                  conflict.predicatoDaAggiungere,
                  false,
                  false,
                  false,
                  APPLICATION,
                  null,
                  null,
                  dataFine
                );
              } else {
                dataInizio = this.dataSceltaNoTime;
                permesso = permessiUtente.buildPermesso(
                  conflict.predicatoDaAggiungere,
                  false,
                  false,
                  false,
                  APPLICATION,
                  null,
                  dataInizio,
                  dataFine
                );
              }
            }
            // console.log({ dataInizio, dataFine });
            permessiUtente.managePermessoOggettone(
              soggetto,
              oggetto,
              predicatoAmbitoFiltrato.ambito,
              predicatoAmbitoFiltrato.tipo,
              [permesso],
              OggettoneOperation.ADD
            );
            permessiAggiunti.managePermessoOggettone(
              soggetto,
              oggetto,
              predicatoAmbitoFiltrato.ambito,
              predicatoAmbitoFiltrato.tipo,
              [permesso],
              OggettoneOperation.ADD
            );
          });
      });
      permessiDaSalvare = permessiUtente.getPermessiEntita();

      this.permissionManagerService
        .managePermissionsAdvanced(
          permessiDaSalvare,
          permessiAggiunti.getPermessiEntita(),
          dataDiLavoro,
          this.globalAmbitiTipi.ambiti,
          this.globalAmbitiTipi.tipi
        )
        .subscribe(
          () => {
            this.getsionePermessiService.sendForceChildrenReload(); // dico ai figli di ricaricare i dati.
            this.reloadPermessiUtentiSelezionati(selectedUtenti);
            this.displayCollettivi = false;
            // this.displayConflitti = false;
            this.handleCloseConflittoAssegnazionePermessi();
            this.messageService.add({
              severity: "success",
              summary: "Permesso modificato",
              detail: "E' stato modificato il permesso.",
            });
          },
          (err: HttpErrorResponse) => {
            this.reloadPermessiUtentiSelezionati(selectedUtenti);
            this.messageService.add({
              severity: "error",
              summary: "Errore nel backend",
              detail: "Non è stato possibile modificare il permesso.",
            });
          }
        );
    } else {
      this.messageService.add({
        severity: "warn",
        summary: "Manca data fine",
        detail: "Devi assegnare la data fine permesso per poter salvare",
      });
    }
  }

  private checkIfUtenteHasPermissionToOpenDelegates(user: UtenteUtilities): void {
    // VECCHIO CODCIE DI QUANDO R ERA UN RUOLO
    /* const ruoliUtente = user.getUtente().mappaRuoli[MODULI_RUOLO.MATRINT];
    let enable = false;
    ruoliUtente.forEach((ruolo: Ruolo) => {
      if (ruolo.nomeBreve === CODICI_RUOLO.CI) enable = true;
      if (ruolo.nomeBreve === CODICI_RUOLO.CA) enable = true;
      if (ruolo.nomeBreve === CODICI_RUOLO.R) {
        // Se sono R, forse lo sono in quanto delegato, allora controllo di essere R anche dentro i ruoli GENERALI
        // questo perchè se sono un umile delegato allora l'interfaccia dei delegati non mi è permessa.
        const ruoliGeneraliUtente = user.getUtente().mappaRuoli[MODULI_RUOLO.GENERALE];
        ruoliGeneraliUtente.forEach((ruoloGenerale: Ruolo) => {
          if (ruoloGenerale.nomeBreve === CODICI_RUOLO.R) {
            if (enable === false) this.isJustResponsabile = true;
            enable = true;
          }
        });
      }
    }); */
    this.enablePermessiDelegatiButton = user.isCA() || user.isResponsabile();
  }

  selectionEmit(value: boolean) {
    console.log("selectionEmit: ", value);
    this.openDialogPermisionsDelegates = value;
    console.log("openDialogPermisionsDelegates: ", this.openDialogPermisionsDelegates);
  }

  onOpenDialogPermessiDelegati() {
    console.log("openDialogPermessiDelegati clicked");
    this.openDialogPermisionsDelegates = true;
    console.log("openDialogPermessiDelegati", this.openDialogPermisionsDelegates);
  }

  ngOnDestroy() {
    if (this.subscriptions && this.subscriptions.length > 0) {
      this.subscriptions.forEach((s) => s.unsubscribe());
      this.subscriptions = [];
    }
  }
}

interface MessageConflict {
  utenteDescrizione: string;
  dataPermessoTrovatoString: string;
  dataFinePermessoTrovatoString: string;
  dataPermessoTrovatoDate: Date;
  dataFinePermessoTrovatoDate: Date;
  utente: Utente;
  dataFinePermessoAssegnataDate: Date;
  predicatoDaAggiungere: string;
  idProvenienzaSoggetto: number;
  idProvenienzaOggetto: number;
  ambito: string;
  tipo: string;
  ambitoSemanticoDaAggiungere: AmbitoSemantico;
  permessiAggiunti: OggettonePermessiEntitaGenerator;
  isOpCollettiva: boolean;
  selezionabile: boolean;
}
