import { Component, OnInit, ViewChild, Input } from "@angular/core";
import { FILTER_TYPES, FiltersAndSorts, AdditionalDataDefinition, FilterDefinition } from "@bds/next-sdr";
import { PecStruttureService } from "src/app/services/pec-strutture.service";
import { SelectItem, ConfirmationService } from "primeng/api";
import {
  Azienda,
  EntitaStoredProcedure,
  PermessoEntitaStoredProcedure,
  PermessoStoredProcedure,
  CategoriaPermessiStoredProcedure,
  StrutturaService,
  Struttura,
  ENTITIES_STRUCTURE,
} from "@bds/internauta-model";
import { CheckboxChangeEvent } from "primeng/checkbox";

@Component({
  selector: "app-pec-strutture",
  templateUrl: "./pec-strutture.component.html",
  styleUrls: ["./pec-strutture.component.scss"],
  standalone: false,
})
export class PecStruttureComponent implements OnInit {
  public idPec: number;
  public _cols: any[];
  public _pec: any;
  public oggetto: EntitaStoredProcedure;
  public editingVisibile: boolean = false;
  public alreadyChecked: number[] = null;
  public _checkedBeforeEditing: number[] = null;
  public booleans: SelectItem[] = [
    { label: "Si", value: true },
    { label: "No", value: false },
  ];
  public permessiDaEliminare: any[] = [];
  public onlyReadMode: boolean = true;
  public _azienda: Azienda;
  public elencoStruttureDellaPec: Struttura[];

  @Input("pec") set pec(value: any) {
    if (value) {
      this._pec = value;
      this.oggetto = new EntitaStoredProcedure();
      this.oggetto.id_provenienza = this._pec.id;
      this.oggetto.schema = "baborg";
      this.oggetto.table = "pec";
      this.loadData();
    }
  }

  @Input() set azienda(value: Azienda) {
    console.log("set azienda", value);
    this._azienda = value;
  }

  @ViewChild("dtAssociazioni") dtAssociazioni: any;
  // @ViewChild("editComponent") editComponent: any;
  // @ViewChild("dialog") dialog: any;

  constructor(
    private strutturaService: StrutturaService,
    private pecStruttureService: PecStruttureService,
    private confirmationService: ConfirmationService
  ) {}

  ngOnInit() {
    this._cols = [
      {
        field: "nome",
        header: "Struttura",
        filterMatchMode: FILTER_TYPES.string.containsIgnoreCase,
        fieldType: "string",
      },
      {
        field: "permessi.principale",
        header: "Principale",
        filterMatchMode: FILTER_TYPES.not_string.equals,
        fieldType: "boolean",
        style: {
          width: "12.5rem",
          textAlign: "center",
        },
      },
      {
        // field: (persona: Persona) => this.buildPermessi(persona),
        field: "permessi.propaga_soggetto",
        header: "Associa a sottostrutture",
        filterMatchMode: FILTER_TYPES.not_string.equals,
        fieldType: "boolean",
        style: {
          width: "12.5rem",
          textAlign: "center",
        },
      },
    ];
  }

  public loadData() {
    this.strutturaService
      .getData(
        ENTITIES_STRUCTURE.baborg.struttura.customProjections.StrutturaWithIdAziendaAndPermessiCustom,
        this.buildInitialBuildAndSort(),
        null
      )
      .subscribe(
        (data) => {
          if (data && data.results) {
            this.elencoStruttureDellaPec = data.results;
          }
        },
        (err) => {
          console.log("errore nel recupero delle strutture della pec");
        }
      );
  }

  private buildInitialBuildAndSort(): FiltersAndSorts {
    const filters: FiltersAndSorts = new FiltersAndSorts();
    filters.addAdditionalData(new AdditionalDataDefinition("OperationRequested", "GetPermessiStrutturePec"));
    filters.addAdditionalData(new AdditionalDataDefinition("idPec", this._pec.id.toString()));
    filters.addFilter(new FilterDefinition("idAzienda.id", FILTER_TYPES.not_string.equals, this._azienda.id));
    return filters;
  }

  public buildPermessiPrincipale(row) {
    if (
      row &&
      !!row.permessi &&
      row.permessi.length > 0 &&
      !!row.permessi[0].categorie &&
      row.permessi[0].categorie.length > 0 &&
      !!row.permessi[0].categorie[0].permessi &&
      row.permessi[0].categorie[0].permessi.length > 0 &&
      row.permessi[0].categorie[0].permessi[0].predicato === "SPEDISCE_PRINCIPALE"
    ) {
      return true;
    } else {
      return false;
    }
  }

  public buildPermessiPropagaSoggetto(row) {
    // console.log("buildPermessiPropagaSoggetto", row);
    if (
      row &&
      !!row.permessi &&
      row.permessi.length > 0 &&
      !!row.permessi[0].categorie &&
      row.permessi[0].categorie.length > 0 &&
      !!row.permessi[0].categorie[0].permessi &&
      row.permessi[0].categorie[0].permessi.length > 0
    ) {
      // console.log("row.permessi[0].categorie[0].permessi[0].propaga_soggetto;", row.permessi[0].categorie[0].permessi[0].propaga_soggetto);
      return row.permessi[0].categorie[0].permessi[0].propaga_soggetto;
    }
    return false;
  }

  public togglePrincipale(event: CheckboxChangeEvent, row) {
    for (const element of this.dtAssociazioni.value) {
      if (element.id === row.id) {
        element.permessi[0].categorie[0].permessi[0].predicato = event.checked ? "SPEDISCE_PRINCIPALE" : "SPEDISCE";
        break;
      }
    }
  }

  public togglePropagazione(propaga: CheckboxChangeEvent, row) {
    for (const element of this.dtAssociazioni.value) {
      if (element.id === row.id) {
        element.permessi[0].categorie[0].permessi[0].propaga_soggetto = propaga.checked;
        break;
      }
    }
  }

  public editPermission(row) {
    const array = [];

    this.dtAssociazioni.value.forEach((element) => {
      array.push(element.id);
    });
    this.alreadyChecked = array;
    this._checkedBeforeEditing = Object.assign([], this.alreadyChecked);
    console.log("this.alreadyChecked, pec strutture", this.alreadyChecked);
    // this.alreadyChecked = this.dtAssociazioni.value;
    /* this.personaInEditing = row == null ? {persona: null, permesso: null} : {persona: row, permesso: row.permessi[0].categorie[0].permessi[0].predicato};
    this.insertingMode = row == null ? true : false; */
    this.editingVisibile = true;
  }

  public showRequestErrorMessage(reqError: any): void {
    console.log("Si è verificato un errore nella richiesta");
  }

  public struttureSelectate() {
    this.editingVisibile = false;
    console.log("strutture scegliute", this._checkedBeforeEditing, this.alreadyChecked);
    console.log(this.dtAssociazioni);
    this.alreadyChecked.forEach((idStruttura) => {
      /* this.dtAssociazioni.value.forEach(alreadyPresent => {
        if()
      }); */
      if (!(this._checkedBeforeEditing.indexOf(idStruttura) > -1)) {
        this.caricaStruttura(idStruttura);
      }
    });
    console.log(this.dtAssociazioni);
  }

  public caricaStruttura(idStrutura: number) {
    const filtro = new FiltersAndSorts();
    filtro.addFilter(new FilterDefinition("id", FILTER_TYPES.not_string.equals, idStrutura));
    this.strutturaService
      .getData(null, filtro, null)
      .toPromise()
      .then((data) => {
        console.log("data", data.results[0]);
        data.results[0].permessi = [this.buildPermessoDefault(data.results[0].id)];
        this.dtAssociazioni.value.push(data.results[0]);
      });
  }

  buildPermessoDefault(idStruttura: number) {
    const soggetto = new EntitaStoredProcedure();
    soggetto.table = "strutture";
    soggetto.schema = "baborg";
    soggetto.id_provenienza = idStruttura;

    const permesso = new PermessoStoredProcedure();
    permesso.origine_permesso = "BABORG";
    permesso.propaga_oggetto = false;
    permesso.propaga_soggetto = false;
    permesso.predicato = "SPEDISCE";

    const categoriaPermessi = new CategoriaPermessiStoredProcedure();
    categoriaPermessi.ambito = "PECG";
    categoriaPermessi.tipo = "PEC";
    categoriaPermessi.permessi = [permesso];

    const permessiEntita = new PermessoEntitaStoredProcedure();
    permessiEntita.soggetto = soggetto;
    permessiEntita.oggetto = this.oggetto;
    permessiEntita.categorie = [categoriaPermessi];

    return permessiEntita;
  }

  public salvaTutto() {
    const permessi: PermessoEntitaStoredProcedure[] = [];

    this.dtAssociazioni.value.forEach((element) => {
      permessi.push(element.permessi[0]);
    });

    // Prima cancello i permessi da cancellare
    this.callPecStruttureService(this.permessiDaEliminare);
    this.permessiDaEliminare = [];

    // Ora aggiorno/inserisco
    this.callPecStruttureService(permessi);
  }

  public eliminaPermesso(row) {
    this.confirmAndExecute("Confermi di voler eliminare questa associazione?", () => {
      const permesso = row.permessi[0];
      permesso.categorie[0].permessi.pop();
      this.permessiDaEliminare.push(permesso);

      for (const element of this.dtAssociazioni.value) {
        if (element.id === row.id) {
          const index = this.dtAssociazioni.value.indexOf(element, 0);
          if (index > -1) {
            this.dtAssociazioni.value.splice(index, 1);
          }
          break;
        }
      }
    });
  }

  private callPecStruttureService(permessoDaInviare) {
    console.log(permessoDaInviare);
    this.pecStruttureService.managePermission(permessoDaInviare).subscribe(
      (res) => {
        //this._associazioniTableSupport.refreshData();
        this.loadData();
      },
      (error) => {
        console.log("errore", error);
      }
    );
  }

  private confirmAndExecute(question: string, exe: any) {
    this.confirmationService.confirm({
      message: question,
      accept: () => {
        exe();
      },
      reject: () => {},
    });
  }
}
