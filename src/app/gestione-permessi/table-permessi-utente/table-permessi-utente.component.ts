import { Component, OnInit, Input, OnDestroy } from "@angular/core";
import { UtenteService, ENTITIES_STRUCTURE, AmbitoSemantico } from "@bds/internauta-model";
import { FiltersAndSorts, FilterDefinition, PagingConf, AdditionalDataDefinition, FILTER_TYPES } from "@bds/next-sdr";
import { buildLazyEventFiltersAndSorts } from "@bds/primeng-plugin";
import { DatePipe } from "@angular/common";
import { MessageService } from "primeng/api";
import { GestionePermessiService } from "../gestione-permessi.service";
import { Subscription } from "rxjs";

@Component({
  selector: "app-table-permessi-utente",
  templateUrl: "./table-permessi-utente.component.html",
  styleUrls: ["./table-permessi-utente.component.css"],
  standalone: false,
})
export class TablePermessiUtenteComponent implements OnInit, OnDestroy {
  public cols: any[];
  public rows = 15;
  public _idUtente: number;
  public _ambitoSemantico: AmbitoSemantico;
  public _data: Date;
  public permessiUtente: Permesso[];
  public permessiUtenteStorico: Permesso[];
  public mockData: any[];
  public loading = false;
  public _showHistory = false;
  private subscriptions: Subscription[] = [];

  @Input() set idUtente(value: number) {
    this._idUtente = value;
    // this.loadPermessiUtente(value);
  }

  @Input() set ambitoSemantico(ambitoSemantico: AmbitoSemantico) {
    this._ambitoSemantico = ambitoSemantico;
    // this.loadPermessiUtente(value);
  }

  @Input() set data(data: Date) {
    this._data = data;
    // this.loadPermessiUtente(value);
  }

  @Input() set showHistory(value: boolean) {
    console.log("SHOW_HISTORY: ", value);
    this._showHistory = value;
    // this.loadPermessiUtente(value);
  }

  get idUtente(): number {
    return this._idUtente;
  }

  constructor(
    private utenteService: UtenteService,
    private datepipe: DatePipe,
    private messageService: MessageService,
    private gestionePermessiService: GestionePermessiService
  ) {}
  ngOnDestroy(): void {
    this.subscriptions.forEach((s) => s.unsubscribe());
    this.subscriptions = [];
  }

  ngOnInit() {
    this.cols = [
      { field: "ambito", header: "Applicazione" },
      { field: "permesso", header: "Permesso" },
      { field: "attivoDal", header: "Attivo dal" },
      { field: "attivoAl", header: "Attivo al" },
      { field: "struttura", header: "Struttura" },
      // {field: "disattiva", header: "Disattiva"}
    ];
    this.loadPermessiUtente(this.idUtente);

    this.mockData = [
      {
        ambito: "Pico",
        permesso: "Redige",
        attivoDal: "05/03/2020",
        attivoAl: "",
        struttura: "Direzione Generale",
        disattiva: "",
      },
      {
        ambito: "Pico",
        permesso: "FIRMA",
        attivoDal: "05/03/2020",
        attivoAl: "",
        struttura: "Direzione Generale",
        disattiva: "",
      },
      {
        ambito: "Pico",
        permesso: "Segreteria",
        attivoDal: "05/03/2020",
        attivoAl: "",
        struttura: "Direzione Generale",
        disattiva: "",
      },
      { ambito: "Pico", permesso: "Redige", attivoDal: "05/03/2020", attivoAl: "", struttura: "UO Affari Legali", disattiva: "" },
    ];

    this.subscriptions.push(
      this.gestionePermessiService.getForceChildrenReload$().subscribe((reload: boolean) => {
        if (reload) {
          this.loadPermessiUtente(this.idUtente);
        }
      })
    );
  }

  loadPermessiUtente(idUtente?: number, titleFilter?: any) {
    this.loading = true;
    this.permessiUtente = [];
    const projectionUtenti = ENTITIES_STRUCTURE.baborg.utente.customProjections.UtenteWithIdPersonaAndPermessiByIdUtenteCustom;
    const filters = new FiltersAndSorts();
    filters.addFilter(new FilterDefinition("id", FILTER_TYPES.not_string.equals, idUtente));
    if (this._showHistory) {
      filters.addAdditionalData(new AdditionalDataDefinition("modalita", "storico"));
    } else {
      filters.addAdditionalData(new AdditionalDataDefinition("modalita", "non_scaduti"));
    }
    const ambitiTipi: { ambiti: string; tipi: string } =
      this.gestionePermessiService.getTipoAndAmbitoAdditionalDataFromAmbitoSemantico(this._ambitoSemantico);
    filters.addAdditionalData(new AdditionalDataDefinition("ambitiPermesso", ambitiTipi.ambiti));
    filters.addAdditionalData(new AdditionalDataDefinition("tipiPermesso", ambitiTipi.tipi));

    this.utenteService
      .getData(
        projectionUtenti,
        filters,
        buildLazyEventFiltersAndSorts(null, this.cols, this.datepipe),
        this.buildPageConfig(null)
      )
      .subscribe(
        (res) => {
          // console.log(this._showHistory ? "Storici: " : "Attuali", res);
          if (res && res.results) {
            this.permessiUtente = <Permesso[]>res.results[0].permessiFilteredByAdditionalDataByIdUtente;
            // sort permessi
            this.permessiUtente.sort((a, b) => new Date(b.attivoDal).getTime() - new Date(a.attivoDal).getTime());
          }
          this.loading = false;
        },
        (err) => {
          this.messageService.add({
            severity: "error",
            summary: "Errore nel backend",
            detail: "Errore nello scaricamento degli utenti dal database.",
          });
        }
      );
  }

  // private buildPermesso(permessoStoredProcedure: PermessoEntitaStoredProcedure[]): Permesso[] {
  //   permessoStoredProcedure.forEach((permessoEntita) => {
  //                permessoEntita.categorie.forEach((categoria) => {
  //                    categoria.permessi.forEach((permessoCategoria) => {
  //                        const permesso: Permesso = {
  //                          ambito: categoria.ambito,
  //                          permesso: permessoCategoria.predicato,
  //                          attivoDal: permessoCategoria.attivo_dal,
  //                          attivoAl: permessoCategoria.attivo_al,
  //                          nomeStruttura: categoria.ambito,
  //                        };
  //                        permesso.setAmbito(categoria.getAmbito());
  //                        permesso.setPermesso(permessoCategoria.getPredicato());
  //                        permesso.setAttivoDal(permessoCategoria.getAttivoDal());
  //                        permesso.setAttivoAl(permessoCategoria.getAttivoAl() != null ? permessoCategoria.getAttivoAl() : null);
  //                        permesso.setNomeStruttura(strutturaRepository.getOne(permessoEntita.soggetto().getIdProvenienza()).getNome());
  //                        permessiUtente.add(permesso);
  //                    });
  //                });
  //            });
  //            Collections.sort(permessiUtente);
  // }

  private buildPageConfig(event): PagingConf {
    const pageConfNoLimit: PagingConf = {
      conf: {
        page: 0,
        size: 999999,
      },
      mode: "PAGE",
    };
    return pageConfNoLimit;
  }
}

interface Permesso {
  ambito: string;
  permesso: string;
  attivoDal: Date;
  attivoAl: Date;
  nomeStruttura: String;
  attivo: boolean;
}
