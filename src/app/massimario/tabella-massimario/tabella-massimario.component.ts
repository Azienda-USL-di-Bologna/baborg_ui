import { Component, OnInit, Input } from "@angular/core";
import {
  ENTITIES_STRUCTURE,
  Azienda,
  Massimario,
  Titolo,
  TitoloService,
  MassimarioService,
  MassimarioTitoloService,
  MassimarioTitolo,
} from "@bds/internauta-model";
import { DatePipe } from "@angular/common";
import { buildLazyEventFiltersAndSorts } from "@bds/primeng-plugin";
import { FiltersAndSorts, SortDefinition, FilterDefinition, PagingConf, FILTER_TYPES } from "@bds/next-sdr";
import { MessageService } from "primeng/api";
import { findIndex } from "rxjs";
import { AutoCompleteSelectEvent } from "primeng/autocomplete";

@Component({
    selector: "tabella-massimario",
    templateUrl: "./tabella-massimario.component.html",
    styleUrls: ["./tabella-massimario.component.scss"],
    standalone: false
})
export class TabellaMassimarioComponent implements OnInit {
  public _cols: any[];
  public _res: Massimario[];
  public resultTitoli: Titolo[];
  public resultMassimarioTitoli: MassimarioTitolo[];
  public _rows = 10;
  public _totalRecords: number;
  public titleFilterModel: Titolo;
  private azienda: Azienda;

  @Input() set aziendaSelezionata(value: Azienda) {
    if (value) {
      this.azienda = value;
      this.onLoadData();
      console.log("res:", this._res);
    }
  }

  constructor(
    private massimarioService: MassimarioService,
    private massimarioTitoloService: MassimarioTitoloService,
    private datepipe: DatePipe,
    private titoloService: TitoloService,
    private messageService: MessageService
  ) {}

  ngOnInit() {
    this._cols = [
      {
        field: "nome",
        header: "Tipologia Documentale",
        filterMatchMode: FILTER_TYPES.string.containsIgnoreCase,
        fieldType: "string",
      },
      {
        field: "descrizioneTenuta",
        header: "Tenuta",
        fieldType: "string",
        filterMatchMode: FILTER_TYPES.string.containsIgnoreCase,
        style: { maxWidth: "9.375rem", textAlign: "center" },
      },
      {
        field: "anniTenuta",
        header: "Anni",
        fieldType: "number",
        filterMatchMode: FILTER_TYPES.not_string.equals,
        style: { maxWidth: "6.25rem", textAlign: "center" },
      },
      {
        field: "titoli",
        header: "Classificazioni Associate",
        fieldType: "object",
      },
    ];

    if (this.azienda) {
      this.onLoadData();
      console.log("res:", this._res);
    }
  }

  private onLoadData(event?: any, titleFilter?: any): void {
    this.massimarioService
      .getData(
        "CustomMassimarioWithMassimarioTitoliWithTitoli",
        //ENTITIES_STRUCTURE.scripta.massimario.standardProjections.MassimarioWithTitoli,
        this.buildFilterAndSorts(titleFilter),
        buildLazyEventFiltersAndSorts(event, this._cols, this.datepipe),
        this.buildPageConfig(event)
      )
      .subscribe((res) => {
        this._res = res.results;
        this._totalRecords = res.page.totalElements;
        console.log("_res:", this._res);
        console.log("res:", res);
      });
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

  public handleEvent(nome: string, event: any) {
    switch (nome) {
      case "onLazyLoad":
        if (this.azienda) {
          this.onLoadData(event);
        }
        break;
    }
  }

  public searchTitoli(event: any) {
    this.titoloService
      .getData(
        ENTITIES_STRUCTURE.titolario.titolo.standardProjections.TitoloWithPlainFields,
        this.buildFilterAndSortsTitoli(event),
        null,
        null
      )
      .subscribe((res) => {
        console.log("res searchTitoli:", res);
        console.log("_res searchTitoli:", this._res);
        this.resultTitoli = res.results;
      });
  }
  public searchMassimarioTitoli(event: any) {
    this.titoloService
      .getData(
        ENTITIES_STRUCTURE.titolario.titolo.standardProjections.TitoloWithPlainFields,
        this.buildFilterAndSortsTitoli(event),
        null,
        null
      )
      .subscribe((res) => {
        console.log("res searchTitoli:", res);
        console.log("_res searchTitoli:", this._res);

        this.resultMassimarioTitoli = [];
        if (res.results) {
          res.results.forEach((titolo) => {
            this.resultMassimarioTitoli.push({ idTitolo: titolo } as MassimarioTitolo);
          });
        }
        //this.resultTitoli = { idTitolo:} as MassimarioTitolo res.results;
      });
  }

  private buildFilterAndSorts(titleFilter?: any): FiltersAndSorts {
    const filtersAndSorts: FiltersAndSorts = new FiltersAndSorts();
    // filtersAndSorts.addAdditionalData(new AdditionalDataDefinition("OperationRequested", "FilterMassimarioPerAzienda"));
    // filtersAndSorts.addAdditionalData(new AdditionalDataDefinition("idAzienda", this.azienda != null ? this.azienda.id.toString() : "0"));
    filtersAndSorts.addFilter(new FilterDefinition("idAzienda", FILTER_TYPES.not_string.equals, this.azienda.id));
    filtersAndSorts.addFilter(new FilterDefinition("eliminato", FILTER_TYPES.not_string.equals, "false"));
    filtersAndSorts.addSort(new SortDefinition("nome", "asc"));

    if (titleFilter) {
      filtersAndSorts.addFilter(new FilterDefinition("titoli.id", FILTER_TYPES.not_string.equals, titleFilter.id));
    }

    return filtersAndSorts;
  }

  private buildFilterAndSortsTitoli(event: any): FiltersAndSorts {
    const filtersAndSorts: FiltersAndSorts = new FiltersAndSorts();
    const regexp = new RegExp(/^(\d+-\d+)$/);

    if (regexp.test(event.query)) {
      filtersAndSorts.addFilter(new FilterDefinition("classificazione", FILTER_TYPES.string.containsIgnoreCase, event.query));
    } else {
      filtersAndSorts.addFilter(new FilterDefinition("nome", FILTER_TYPES.string.containsIgnoreCase, event.query));
    }

    filtersAndSorts.addFilter(new FilterDefinition("livello", FILTER_TYPES.not_string.equals, 2));
    filtersAndSorts.addFilter(new FilterDefinition("idAzienda", FILTER_TYPES.not_string.equals, this.azienda.id));
    filtersAndSorts.addSort(new SortDefinition("classificazione", "asc"));
    return filtersAndSorts;
  }

  /**
   * Gestisce l'inserimento di un titolo in un massimario
   * @param event
   * @param rowData
   */
  public onSelectSave(event: any, rowData: Massimario) {
    console.log(event.idTitolo.classificazione);
    console.log("_res Select1:", this._res);
    this.massimarioTitoloService
      .postHttpCall(this.buildMassimarioTitolo(event.idTitolo, rowData), "MassimarioTitoloWithIdTitolo")
      .subscribe(
        (massimarioTitolo: MassimarioTitolo) => {
          console.log("titolo salvato", massimarioTitolo);

          //tolgo l'elemento frontend perchè è monco e non ha idMassimarioTitolo poi lo riaggiungo completo
          const index: number = rowData.massimarioTitoliList.findIndex((ma: MassimarioTitolo) => {
            ma.idTitolo.id === event.idTitolo.id;
          });
          rowData.massimarioTitoliList.splice(index, 1);
          rowData.massimarioTitoliList.push(massimarioTitolo);
        },
        (error) => {
          this.messageService.add({ severity: "error", summary: "Errore", detail: "titolo inserito non salvato" });
          rowData.titoli = rowData.titoli.filter((titolo) => titolo.id !== event.idTitolo.id);
        }
      );
  }

  /**
   * Gestisce la cancellazione di un titolo da un massimario
   * @param event
   * @param rowData
   */
  public onUnselectSave(event: any, rowData: Massimario) {
    console.log("unselect", event);
    console.log("unselect", rowData);
    const m: MassimarioTitolo = {
      eliminato: true,
      version: event.version,
    } as MassimarioTitolo;

    this.massimarioTitoloService.patchHttpCall(m, event.id).subscribe(
      (massimarioTitolo: MassimarioTitolo) => {
        console.log("titolo eliminato", massimarioTitolo);
      },
      (error) => {
        this.messageService.add({ severity: "error", summary: "Errore", detail: "titolo non eliminato" });
        rowData.titoli.push(event.idTitolo);
      }
    );
  }

  /**
   * Gestisce il filtro per un titolo
   * @param event
   * @param rowData
   */
  public onSelectFilter(event: AutoCompleteSelectEvent) {
    this.onLoadData(null, event.value);
  }

  /**
   * Gestisce la rimozione del titolo per un filtro
   * @param event
   * @param rowData
   */
  public onUnselectFilter(event: Event) {
    this.onLoadData();
  }

  /**
   *  Dato un massimario, ritorna una sua copia con i soli campi id, version e titoli, dove i titoli hanno il solo id
   * @param massimario
   */
  private buildMassimarietto(massimario: Massimario): Massimario {
    console.log("massimario:", massimario);
    const mas = new Massimario();
    mas.id = massimario.id;
    mas.version = massimario.version;
    const mt: MassimarioTitolo[] = [];
    massimario.massimarioTitoliList.forEach((massTit) => {
      console.log(massTit);
      const titolo = new Titolo();
      titolo.id = massTit.idTitolo.id;
      mt.push({
        id: massTit.id,
        version: massTit.version,
        eliminato: false,
        dataInizio: new Date(),
        idTitolo: massTit.idTitolo,
      } as MassimarioTitolo);
    });
    //massimario.titoli.forEach((tit) => titoli.push({ id: tit.id } as Titolo));
    mas.massimarioTitoliList = mt;
    return mas;
  }

  //costruisce oggetto massimario titolo da passare alla chiamata di insert nel select
  private buildMassimarioTitolo(titoloRow: Titolo, massimarioRow: Massimario): MassimarioTitolo {
    console.log("massimario:", massimarioRow);
    const massimarioCopy = {
      id: massimarioRow.id,
      version: massimarioRow.version,
    } as Massimario;

    const titoloCopy = {
      id: titoloRow.id,
      version: titoloRow.version,
    } as Titolo;

    const massTit = {
      idTitolo: titoloCopy,
      idMassimario: massimarioCopy,
      dataInizio: new Date(),
      eliminato: false,
    } as MassimarioTitolo;

    return massTit;
  }
}
