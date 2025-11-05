import { Component, OnInit, AfterViewInit, Input, ViewChild, ElementRef } from "@angular/core";
import { ENTITIES_STRUCTURE, RibaltoneDaLanciare, Azienda, RibaltoneDaLanciareService } from "@bds/internauta-model";
import { PagingConf, FiltersAndSorts, SortDefinition, SORT_MODES, FilterDefinition, FILTER_TYPES } from "@bds/next-sdr";
import { CommonModule, DatePipe } from "@angular/common";
import { LOCAL_IT } from "@bds/common-tools";
import { JwtLoginService, UtenteUtilities } from "@bds/jwt-login";
import { Subscription } from "rxjs";
import { LazyLoadEvent } from "primeng/api";
import { buildLazyEventFiltersAndSorts } from "@bds/primeng-plugin";
import { TableLazyLoadEvent, TableModule } from "primeng/table";
import { ButtonModule } from "primeng/button";
import { Popover, PopoverModule } from "primeng/popover";

@Component({
  selector: "app-storico-ribaltoni",
  templateUrl: "./storico-ribaltoni.component.html",
  styleUrls: ["./storico-ribaltoni.component.css"],
  providers: [],
  imports: [ButtonModule, PopoverModule, CommonModule, TableModule],
  standalone: true,
})
export class StoricoRibaltoniComponent implements OnInit, AfterViewInit {
  private subscriptions: Subscription[] = [];
  private loggedUtenteUtilities: UtenteUtilities;
  public _rows = 10;
  private previousEvent: LazyLoadEvent | TableLazyLoadEvent;
  public totalRecords: number;
  public loading: boolean = true; // lasciare questo a true se no da errore in console al primo caricamento delle attività
  private initialFiltersAndSorts: FiltersAndSorts = new FiltersAndSorts();
  private lazyLoadFiltersAndSorts: FiltersAndSorts = new FiltersAndSorts();

  @Input() azienda: Azienda;

  @ViewChild("logid") private logChild: ElementRef;
  @ViewChild("dtLancioRibaltoni") dtLancioRibaltoni: any;

  @Input() set refreshStoricoLanci(value) {
    /* if (this._storicoLanciTableSupport)
      this._storicoLanciTableSupport.refreshData(); */
    this.loadData(null);
  }

  public storicoLanci: RibaltoneDaLanciare[];
  public cols: any[];
  public localeIT = LOCAL_IT;

  constructor(
    private ribaltoneDaLanciareService: RibaltoneDaLanciareService,
    private datepipe: DatePipe,
    private loginService: JwtLoginService
  ) {
    this.subscriptions.push(
      this.loginService.loggedUser$.subscribe((utenteUtilities: UtenteUtilities) => {
        this.loggedUtenteUtilities = utenteUtilities;
      })
    );
  }

  ngOnInit() {
    this.cols = [
      {
        field: "stato",
        header: "Esito",
        fieldType: "string",
        filterMatchMode: FILTER_TYPES.string.equalsIgnoreCase,
        style: {
          width: "6.875rem",
          textAlign: "center",
        },
      },
      /*  {
        field: "ribaltatoInternauta",
        header: "Ribaltato su Internauta ", //(da esterno a BabOrg)
        fieldType: "boolean",
        filterMatchMode: FILTER_TYPES.not_string.equals,
        style: {
          width: "7.5rem",
          textAlign: "center",
        },
      }, */
      /* {
        field: "ribaltatoArgo",
        header: "Ribaltato da Internauta su locale", // (da BabOrg a locale)
        fieldType: "boolean",
        filterMatchMode: FILTER_TYPES.not_string.equals,
        style: {
          width: "7.5rem",
          textAlign: "center",
        },
      }, */
      /* {
        field: "struttureSpostate",
        header: "Eseguita riorganizzazione",
        fieldType: "boolean",
        filterMatchMode: FILTER_TYPES.not_string.equals,
        style: {
          width: "7.5rem",
          textAlign: "center",
        },
      }, */
      /* {
        field: "dataInserimentoRiga",
        header: "Data lancio",
        fieldType: "Date",
        filterMatchMode: FILTER_TYPES.not_string.equals,
        format: {viewFormat: "dd/MM/yyyy HH:mm:ss", calendarFormat: "dd/mm/yy"},
        style: {
          width: "8.125",
          textAlign: "center"
        }
      }, */
      {
        field: "dataUltimaModifica",
        header: "Fine esecuzione",
        fieldType: "Date",
        filterMatchMode: FILTER_TYPES.not_string.equals,
        format: { viewFormat: "dd/MM/yyyy HH:mm:ss", calendarFormat: "dd/mm/yy" },
        style: {
          width: "8.125rem",
          textAlign: "center",
        },
      },
      /* {
        field: "codiceAzienda",
        header: "Codice",
        fieldType: "string",
        filterMatchMode: FILTER_TYPES.string.equals,
        style: {
          width: "",
          textAlign: "center"
        }
      }, */
      /*  {
        field: "idAzienda.descrizione",
        header: "Azienda",
        fieldType: "string",
        filterMatchMode: FILTER_TYPES.string.containsIgnoreCase,
        style: {
          width: "9.375rem",
          textAlign: "center",
        },
      }, */
      /* {
        field: "ribaltaRubriche",
        header: "Ribalta rubriche",
        fieldType: "boolean",
        filterMatchMode: FILTER_TYPES.not_string.equals,
        style: {
          width: "7.5rem",
          textAlign: "center"
        }
      }, */
      {
        field: "idUtente.idPersona.descrizione",
        header: "Utente",
        fieldType: "string",
        filterMatchMode: FILTER_TYPES.string.containsIgnoreCase,
        style: {
          width: "8.125rem",
          textAlign: "center",
        },
      },
      /* {
        field: "email",
        header: "eMail",
        fieldType: "string",
        filterMatchMode: FILTER_TYPES.string.containsIgnoreCase,
        style: {
          width: "12.5rem",
          textAlign: "center",
        },
      }, */
      {
        field: "note",
        header: "Note",
        fieldType: "string",
        filterMatchMode: FILTER_TYPES.string.containsIgnoreCase,
        style: {
          width: "12.5rem",
          textAlign: "left",
        },
      },
    ];

    // this.getData();
  }

  ngAfterViewInit() {}

  public lazyLoad(event: LazyLoadEvent | TableLazyLoadEvent) {
    const functionName = "lazyLoad";
    this.loadData(event);
  }

  public loadData(event: LazyLoadEvent | TableLazyLoadEvent) {
    this.loading = true;
    const functionName = "loadData";

    if (event) {
      this.previousEvent = event;
      this.lazyLoadFiltersAndSorts = buildLazyEventFiltersAndSorts(event as LazyLoadEvent, this.cols, this.datepipe);
    }
    this.initialFiltersAndSorts = this.buildFilterAndSorts();

    const pageConfing: PagingConf = this.buildPageConf(event);

    this.ribaltoneDaLanciareService
      .getData(
        ENTITIES_STRUCTURE.ribaltoneutils.ribaltonedalanciare.customProjections.RibaltoneDaLanciareWithIdAziendaAndIdUtenteCustom,
        this.initialFiltersAndSorts,
        this.lazyLoadFiltersAndSorts,
        pageConfing
      )
      .subscribe((data) => {
        console.log("DATA FATTE", data);

        this.storicoLanci = undefined;
        this.totalRecords = 0;
        if (data && data.results && data.page) {
          this.storicoLanci = data.results;
          this.totalRecords = data.page.totalElements;
        }
        this.loading = false;
      });
  }

  /**
   * Voglio lo storico dell'azienda selezionata.
   * E voglio gli utlimi 3 risultati in ordine di data desc.
   */
  private buildFilterAndSorts(): FiltersAndSorts {
    const filtersAndSorts: FiltersAndSorts = new FiltersAndSorts();
    /* if (!this.loggedUtenteUtilities.hasRole(CODICI_RUOLO.CI)) {
      if (this.loggedUtenteUtilities.hasRole(CODICI_RUOLO.CA)) {
        this.loggedUtenteUtilities.getUtente().ruoliUtentiPersona[CODICI_RUOLO.CA][MODULI_RUOLO.GENERALE].forEach((element) => {
          filtersAndSorts.addFilter(new FilterDefinition("idAzienda.codice", FILTER_TYPES.string.equals, element));
        });
      } else {
        // se non ho i ruoli richiesti non devo recuperare nessun'azienda. Modo brutto per farlo. filtro per un codice_azienda che non esiste
        filtersAndSorts.addFilter(new FilterDefinition("idAzienda.codice", FILTER_TYPES.string.equals, COD_AZIENDA_INESISTENTE));
      }
    } */
    filtersAndSorts.addFilter(new FilterDefinition("idAzienda.id", FILTER_TYPES.not_string.equals, this.azienda.id));
    filtersAndSorts.addSort(new SortDefinition("dataInserimentoRiga", SORT_MODES.desc));
    return filtersAndSorts;
  }

  private buildPageConf(event): PagingConf {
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

  /**
   * Formatta la data passata nello standard di es.
   * "Martedì 26 marzo 2019, 03:01"
   * @param date
   */
  public getDateDisplay(date: string): string {
    if (date) {
      date = new Date(date).toLocaleDateString("it-IT", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "numeric",
        minute: "numeric",
      });
      return date.charAt(0).toUpperCase() + date.slice(1);
    } else {
      return null;
    }
  }

  /**
   *
   * @param event
   * @param ribaltone
   * @param overlaypanel
   */
  public showLog(event, ribaltone: RibaltoneDaLanciare, overlaypanel: Popover): void {
    this.logChild.nativeElement.innerHTML = this.replaceNewLine(ribaltone.log);
    overlaypanel.toggle(event);
  }

  /**
   * Faccio il replace delle /n con dei <br/>
   * @param str
   */
  private replaceNewLine(str: string) {
    return str.replace(/\n/g, "<br/>");
  }

  calcolaTooltipRichiesta(campo, rowData) {
    const strCampo = campo === "ribaltaInternauta" ? "internauta" : "locale";
    return "La richiesta era di " + (rowData[campo] ? "ribaltare su " + strCampo : "non ribaltare su " + strCampo);
  }
}
