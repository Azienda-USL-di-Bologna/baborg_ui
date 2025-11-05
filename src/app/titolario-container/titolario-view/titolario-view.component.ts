import { Component, OnDestroy, OnInit } from "@angular/core";
import { ActivatedRoute, ParamMap } from "@angular/router";
import {
  Titolo,
  BaseUrlType,
  VersioneService,
  Versione,
  ENTITIES_STRUCTURE,
  BaseUrls,
  Azienda,
  CODICI_RUOLO,
} from "@bds/internauta-model";
import {
  BatchOperation,
  BatchOperationTypes,
  FILTER_TYPES,
  FilterDefinition,
  FiltersAndSorts,
  NextSdrEntity,
  SORT_MODES,
  SortDefinition,
} from "@bds/next-sdr";
import { Subscription } from "rxjs";
import { HttpClient } from "@angular/common/http";
import { TreeNode } from "primeng/api";
import { TipiAlbero, TitolarioSharedService } from "../titolario-shared.service";
import { ManageCsvService } from "src/app/services/manage-csv.service";
import { BackendUtilityService } from "@bds/common-tools";
import { JwtLoginService, UtenteUtilities } from "@bds/jwt-login";

@Component({
  selector: "app-titolario-view",
  templateUrl: "./titolario-view.component.html",
  styleUrls: ["./titolario-view.component.scss"],
  standalone: false,
})
export class TitolarioViewComponent implements OnInit, OnDestroy {
  public onSelectVersion1: Event = null;
  public idAzienda: number;
  public subscriptions: Subscription[] = [];
  public subscriptionAzienda: Subscription;
  public filteredVersioniAzienda: any[];
  public versioneSelezionata: VersioneVIsualizzazione;
  public selectedTitolo: Titolo;
  public alberoTitoli1: TreeNode[] = [];
  public tipoAlberoView: TipiAlbero = TipiAlbero.view;
  public infoNoteVisibili: boolean = false;
  public noteEditing: string;
  public readonly = true;
  private loggedUtenteUtilities: UtenteUtilities;
  private idAziendeSceglibiliPerVisualizzaTitolario: number[] = [];
  private idAziendeSceglibiliPerComponiNuovoTitolario: number[] = [];

  constructor(
    public sharedService: TitolarioSharedService,
    private backendUtilityService: BackendUtilityService,
    private manageCsvService: ManageCsvService,
    private versioneTitolarioSerivce: VersioneService,
    private route: ActivatedRoute,
    protected _http: HttpClient,
    private loginService: JwtLoginService
  ) {}

  ngOnInit(): void {
    this.subscriptions.push(
      this.route.paramMap.subscribe((params: ParamMap) => {
        this.idAzienda = +params.get("idazienda");
        //this.readonly = !!params.get("readonly");
        this.initializeVersione();

        this.subscriptions.push(
          this.loginService.loggedUser$.subscribe((utenteUtilities: UtenteUtilities) => {
            this.loggedUtenteUtilities = utenteUtilities;
            const aziendeAttiveUtente: Azienda[] = this.loggedUtenteUtilities.getUtente().aziendeAttive;

            // Popolo idAziendeSceglibili, cioè l'elenco di aziende su cui l'utente ha ruolo per lavorare con titolario
            aziendeAttiveUtente.forEach((azienda) => {
              this.idAziendeSceglibiliPerVisualizzaTitolario.push(azienda.id);
              if (
                this.loggedUtenteUtilities.hasRole(CODICI_RUOLO.SD) ||
                this.loggedUtenteUtilities.hasRole(CODICI_RUOLO.CA, azienda.codice) ||
                this.loggedUtenteUtilities.hasRole(CODICI_RUOLO.AG, azienda.codice)
              ) {
                this.idAziendeSceglibiliPerComponiNuovoTitolario.push(azienda.id);
              }
            });

            if (this.idAziendeSceglibiliPerVisualizzaTitolario.length === 0) {
              // Lancio eccezione, l'utnte non può vedere il titolario
              throw new Error("L'utente non ha accesso a questa sezione di BabOrg");
            }
            if (this.idAziendeSceglibiliPerComponiNuovoTitolario.includes(this.idAzienda)) {
              this.readonly = false;
            }
          })
        );
      })
    );
  }

  public initializeVersione() {
    const filtersAndSorts = new FiltersAndSorts();

    filtersAndSorts.addFilter(new FilterDefinition("idAzienda", FILTER_TYPES.not_string.equals, this.idAzienda));
    filtersAndSorts.addSort(new SortDefinition("dataInizio", SORT_MODES.desc));
    filtersAndSorts.addFilter(new FilterDefinition("stato", FILTER_TYPES.not_string.equals, "CURRENT"));

    this.subscriptions.push(
      this.versioneTitolarioSerivce.getData(null, filtersAndSorts, null).subscribe((res: { results: any[] }) => {
        if (res && res.results && res.results[0] != null) {
          this.versioneSelezionata = res.results[0];
          this.versioneSelezionata.descrizioneVisualizzazione =
            this.versioneSelezionata.descrizione + " [" + this.versioneSelezionata.stato.toString() + "]";
        } else {
          this.versioneSelezionata = null;
        }
        // this.sharedService.setDataForTitoliTree(this.versioneSelezionata, this.idAzienda);
      })
    );
  }

  public selectedTitoloReceived(titolo: Titolo) {
    this.selectedTitolo = titolo;
  }

  public filterVersioniAzienda(event: any) {
    const filtersAndSorts = new FiltersAndSorts();
    if (event.query) {
      filtersAndSorts.addFilter(new FilterDefinition("descrizione", FILTER_TYPES.string.containsIgnoreCase, event.query));
    }
    filtersAndSorts.addFilter(new FilterDefinition("stato", FILTER_TYPES.not_string.equals, "CURRENT"));
    filtersAndSorts.addFilter(new FilterDefinition("stato", FILTER_TYPES.not_string.equals, "OLD"));
    filtersAndSorts.addFilter(new FilterDefinition("idAzienda", FILTER_TYPES.not_string.equals, this.idAzienda));
    filtersAndSorts.addSort(new SortDefinition("dataInizio", SORT_MODES.desc));
    filtersAndSorts.addSort(new SortDefinition("version", SORT_MODES.desc));

    this.subscriptions.push(
      this.versioneTitolarioSerivce.getData(null, filtersAndSorts, null).subscribe((res: any) => {
        if (res && res.results) {
          this.filteredVersioniAzienda = res.results;
          this.filteredVersioniAzienda.forEach((element: VersioneVIsualizzazione) => {
            element.descrizioneVisualizzazione = element.descrizione + " [" + element.stato.toString() + "]";
          });
        } else {
          this.filteredVersioniAzienda = [];
        }
      })
    );
  }

  public salvaNote(event: any, note: string): void {
    const batchOperations: BatchOperation[] = [];
    batchOperations.push({
      operation: BatchOperationTypes.UPDATE,
      entityPath: BaseUrls.get(BaseUrlType.Titolario) + "/" + ENTITIES_STRUCTURE.titolario.versione.path,
      id: this.versioneSelezionata.id,
      entityBody: {
        id: this.versioneSelezionata.id,
        note: note,
        version: this.versioneSelezionata.version,
      } as NextSdrEntity,
    } as BatchOperation);
    this.versioneTitolarioSerivce.batchHttpCall(batchOperations).subscribe((res) => {
      this.versioneSelezionata.note = res[0].entityBody.note;
      this.versioneSelezionata.version = res[0].entityBody.version;
      this.infoNoteVisibili = false;
    });
  }

  public annullaNote(event: any): void {
    const filtersAndSorts = new FiltersAndSorts();

    filtersAndSorts.addFilter(new FilterDefinition("id", FILTER_TYPES.not_string.equals, this.versioneSelezionata.id));

    this.subscriptions.push(
      this.versioneTitolarioSerivce.getData(null, filtersAndSorts, null).subscribe((res: { results: any[] }) => {
        if (res && res.results && res.results[0] != null) {
          this.versioneSelezionata.note = res.results[0].note;
        } else {
          this.versioneSelezionata = null;
        }
        // this.sharedService.setDataForTitoliTree(this.versioneSelezionata, this.idAzienda);
      })
    );
  }

  public onSelectVersion(event: any): void {
    this.versioneSelezionata = event.value;
    this.versioneSelezionata.descrizioneVisualizzazione =
      this.versioneSelezionata.descrizione + " [" + this.versioneSelezionata.stato.toString() + "]";
  }

  ngOnDestroy(): void {
    if (this.subscriptionAzienda) {
      this.subscriptionAzienda.unsubscribe();
    }
  }

  donwloadCSVFileDialog() {
    this.sharedService.donwloadCSVFileDialog(this.versioneSelezionata, this.idAzienda);
    //   this.manageCsvService.downloadCsvTitolario(this.idAzienda, this.versioneSelezionata.id).subscribe(async (response) => {
    //     let data;
    //     await this.backendUtilityService.newDate(getInternautaUrl(BaseUrlType.Tools)).then((dataInt) => {
    //       data = dataInt;
    //     });
    //     const mes = data.getMonth() + 1;
    //     const mese = (mes > 9 ? "" : "0") + mes;
    //     const giorno = (data.getDate() > 9 ? "" : "0") + data.getDate();
    //     Utils.downLoadFile(
    //       response,
    //       "text/csv",
    //       "titolario.csv",
    //       /* data.getFullYear().toString() +
    //         "-" +
    //         mese.toString() +
    //         +"-" +
    //         giorno.toString() +
    //         "_" +
    //         data.getHours().toString() +
    //         "-" +
    //         data.getMinutes().toString() +
    //         "-" +
    //         data.getSeconds().toString() +
    //         ".csv", */
    //       false
    //     );
    //   });
  }
}

export enum TipiVersione {
  CURRENT = "CURRENT",
  OLD = "OLD",
  NEW = "NEW",
  STARTING = "STARTING",
}

export class VersioneVIsualizzazione extends Versione {
  private _descrizioneVisualizzazione: string;
  public get descrizioneVisualizzazione(): string {
    return this._descrizioneVisualizzazione;
  }
  public set descrizioneVisualizzazione(descrizioneVisualizzazione: string) {
    this._descrizioneVisualizzazione = descrizioneVisualizzazione;
  }
}
