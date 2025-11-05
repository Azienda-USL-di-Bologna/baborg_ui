import { CommonModule, DatePipe } from "@angular/common";
import { Component, Input, QueryList, ViewChild, ViewChildren } from "@angular/core";
import { LOCAL_IT, BackendUtilityService } from "@bds/common-tools";
import {
  ImportazioniOrganigramma,
  ImportazioniOrganigrammaService,
  getInternautaUrl,
  BaseUrlType,
  ENTITIES_STRUCTURE,
  Azienda,
} from "@bds/internauta-model";
import { PagingConf, FiltersAndSorts, SortDefinition, FILTER_TYPES, FilterDefinition } from "@bds/next-sdr";
import { buildLazyEventFiltersAndSorts } from "@bds/primeng-plugin";
import { DatePicker, DatePickerModule } from "primeng/datepicker";
import { Table } from "primeng/table";
import { BaborgCommonModule } from "src/app/baborg-common.module";
import { ManageCsvService } from "src/app/services/manage-csv.service";
import { Utils } from "src/app/utils/utils";

@Component({
  selector: "app-tabella-csv-importati",
  imports: [CommonModule, BaborgCommonModule, DatePickerModule],
  templateUrl: "./tabella-csv-importati.component.html",
  styleUrl: "./tabella-csv-importati.component.scss",
  standalone: true,
})
export class TabellaCsvImportatiComponent {
  private _refreshTable: boolean = false;
  @ViewChildren("calGen") private _calGen: QueryList<DatePicker>;
  @ViewChild("dtTabellaUploadCsv") private dataTable: Table;

  public _cols: any[];
  public _res: ImportazioniOrganigramma[];
  public _rows = 15;
  public _totalRecords: number;
  public dataRange: any = {};
  public localIt = LOCAL_IT;
  private _azienda: Azienda;

  constructor(
    private importazioniOrgService: ImportazioniOrganigrammaService,
    private backendUtilityService: BackendUtilityService,
    private manageCsvService: ManageCsvService,
    private datepipe: DatePipe
  ) {}
  @Input() set refreshTable(value: boolean) {
    if (value) {
      this._refreshTable = value;
      this.onLoadData();
    }
  }

  @Input() set azienda(value: Azienda) {
    if (value) {
      this._azienda = value;
      this.onLoadData();
    }
  }

  get azienda(): Azienda {
    return this._azienda;
  }

  ngOnInit() {
    this._cols = [
      {
        field: "dataInserimentoRiga",
        header: "Data",
        fieldType: "DateTime",
        filterWidget: "Calendar",
        filterMatchMode: FILTER_TYPES.not_string.equals,
        style: { textAlign: "start", maxWidth: "10rem" },
        label: "data",
      },
      /*  {
        field: "idAzienda.descrizione",
        header: "Azienda",
        filterMatchMode: FILTER_TYPES.string.containsIgnoreCase,
        fieldType: "string",
      }, */
      {
        field: "idPersona.descrizione",
        header: "Autore",
        filterMatchMode: FILTER_TYPES.string.containsIgnoreCase,
        fieldType: "string",
        style: {
          maxWidth: "10rem",
        },
      },
      {
        field: "nomeFile",
        header: "Nome File",
        filterMatchMode: FILTER_TYPES.string.containsIgnoreCase,
        fieldType: "string",
        style: {
          minWidth: "20rem",
          wordBreak: "break-word",
          wordWrap: "break-word",
          whiteSpace: "pre-wrap",
        },
      },
      {
        field: "tipo",
        header: "Tipo",
        fieldType: "string",
        filterMatchMode: FILTER_TYPES.string.containsIgnoreCase,
        style: { textAlign: "start", maxWidth: "11.875rem" },
      },
      {
        field: "esito",
        header: "Esito",
        fieldType: "string",
        filterMatchMode: FILTER_TYPES.string.containsIgnoreCase,
        style: { textAlign: "start", maxWidth: "5.625rem" },
      },
      {
        field: "path_csv_error",
        header: "CSV errori",
        fieldType: "string",
        style: { textAlign: "center", maxWidth: "3.75rem" },
      },
    ];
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

  public handleChange(value1: any, value2: any) {
    console.log("value1", value1);
    console.log("value2", value2);
  }
  public onCalendarAction(event: any, field: string, action: string) {
    let calSel: DatePicker = null;
    switch (action) {
      case "today":
        calSel = this._calGen.find((e) => e.inputId === "CalInput_" + field);
        if (calSel) {
          calSel.overlayVisible = false;
        }
        break;

      case "clear":
        this.dataTable.filter(null, field, null);
        break;

      case "select":
        if (this._calGen) {
          console.log("this._calGen", this._calGen);
          console.log("event", event);
          calSel = this._calGen.find((a) => a.inputId === "CalInput_" + field);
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

        const value = this.dataRange[field];
        console.log("dataTable.filter.value", value);
        console.log("dataTable.filter.field", field);
        this.dataTable.filter(value, field, null);
        break;
    }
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
  public handleEvent(nome: string, event: any) {
    switch (nome) {
      case "onLazyLoad":
        this.onLoadData(event);
        break;
    }
  }
  private onLoadData(event?: any, titleFilter?: any): void {
    this.importazioniOrgService
      .getData(
        ENTITIES_STRUCTURE.ribaltonedati.importazioniOrganigramma.standardProjections
          .ImportazioniOrganigrammaWithIdAziendaAndIdPersona,
        this.buildFilterAndSorts(),
        buildLazyEventFiltersAndSorts(event, this._cols, this.datepipe),
        this.buildPageConfig(event)
      )
      .subscribe((res) => {
        console.log("reeeeeeees", res);
        this._res = [...res.results];
        this._totalRecords = res.page.totalElements;
      });
  }
  private buildFilterAndSorts(titleFilter?: any): FiltersAndSorts {
    const filtersAndSorts: FiltersAndSorts = new FiltersAndSorts();
    filtersAndSorts.addFilter(new FilterDefinition("idAzienda", FILTER_TYPES.not_string.equals, this.azienda.id));

    filtersAndSorts.addSort(new SortDefinition("dataInserimentoRiga", "desc"));

    return filtersAndSorts;
  }

  public manageCsvErrorDownload(
    uuid: string,
    idAzienda: number,
    tipo: string,
    codice: number,
    dataInserimentoRiga: Date,
    esito: String
  ) {
    this.manageCsvService.csvErrorDownload(uuid, idAzienda).subscribe(async (response) => {
      let data;
      await this.backendUtilityService.newDate(getInternautaUrl(BaseUrlType.Tools)).then((dataInt) => {
        data = dataInt;
      });

      const mes = data.getMonth() + 1;
      const mese = (mes > 9 ? "" : "0") + mes;
      const giorno = (data.getDate() > 9 ? "" : "0") + data.getDate();
      const dataInserimento = new Date(dataInserimentoRiga);
      const annoInserimento = dataInserimento.getFullYear().toString();
      const meseInserimento = (dataInserimento.getMonth() + 1 > 9 ? "" : "0") + (dataInserimento.getMonth() + 1);
      const giornoInserimento = (dataInserimento.getDate() > 9 ? "" : "0") + dataInserimento.getDate();
      Utils.downLoadFile(
        response,
        "application/vnd.ms-excel",
        annoInserimento +
          meseInserimento +
          giornoInserimento +
          "_" +
          ((dataInserimento.getHours() > 9 ? "" : "0") + dataInserimento.getHours()).toString() +
          "-" +
          ((dataInserimento.getMinutes() > 9 ? "" : "0") + dataInserimento.getMinutes()).toString() +
          "-" +
          ((dataInserimento.getSeconds() > 9 ? "" : "0") + dataInserimento.getSeconds()).toString() +
          "_" +
          data.getFullYear().toString() +
          mese.toString() +
          giorno.toString() +
          "_" +
          ((data.getHours() > 9 ? "" : "0") + data.getHours()).toString() +
          "-" +
          ((data.getMinutes() > 9 ? "" : "0") + data.getMinutes()).toString() +
          "-" +
          ((data.getSeconds() > 9 ? "" : "0") + data.getSeconds()).toString() +
          "_" +
          tipo +
          "_" +
          codice +
          "_" +
          esito +
          ".csv",
        false
      );
    });
  }
}
