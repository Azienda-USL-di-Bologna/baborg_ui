import { HttpClient } from "@angular/common/http";
import { ChangeDetectorRef, Component, ElementRef, Input, OnInit, ViewChild } from "@angular/core";
import {
  BaseUrlType,
  ConfigurazioneService,
  Massimario,
  MassimarioService,
  MassimarioTitolo,
  MassimarioTitoloService,
  Titolo,
  Versione,
} from "@bds/internauta-model";
import { JwtLoginService } from "@bds/jwt-login";
import { FILTER_TYPES, FilterDefinition, FiltersAndSorts, SORT_MODES, SortDefinition } from "@bds/next-sdr";
import { BehaviorSubject, Subscription } from "rxjs";
import { TitolarioSharedService } from "../../titolario-shared.service";

@Component({
    selector: "app-tipologie-documentali",
    templateUrl: "./tipologie-documentali.component.html",
    styleUrls: ["./tipologie-documentali.component.scss"],
    standalone: false
})
export class TipologieDocumentaliComponent implements OnInit {
  public _idSelectedAzienda: number;
  public selectedSuggestion: any = null;
  public tipologieDocumentaliTrovateDaRicerca: any[] = [];
  public tipologieDocumentaliTitolo: MassimarioTitolo[] = [];
  public subscriptions: Subscription[] = [];
  public selectedTitolo: Titolo;
  public parametroLivelliAssociabiliAMassimario: number[];
  public possoAssiociareDirettamente: boolean = true;
  private _readOnly: boolean = false;

  constructor(
    private massimarioTitoloService: MassimarioTitoloService,
    private massimarioService: MassimarioService,
    private configurazioneService: ConfigurazioneService
  ) {}

  ngOnInit(): void {}

  @Input() set readOnly(readonly: boolean) {
    this._readOnly = readonly;
  }

  get readOnly(): any {
    return this._readOnly;
  }

  @Input() set idSelectedAzienda(idAzienda: number) {
    this._idSelectedAzienda = idAzienda;
  }

  @Input() set titolo(titolo: Titolo) {
    this.selectedTitolo = titolo;
    this.loadInitialData();
  }

  private loadInitialData(): void {
    //guardo senel livello del titolo corrente è possibile associare direttamente un massimario
    this.configurazioneService
      .getParametriAziende("livelliTitolarioAssociabiliAMassimario", [], [this._idSelectedAzienda])
      .subscribe((res) => {
        if (res[0] != null) {
          this.parametroLivelliAssociabiliAMassimario = JSON.parse(res[0].valore);
          this.possoAssiociareDirettamente = this.parametroLivelliAssociabiliAMassimario.includes(this.selectedTitolo.livello);
        }

        //stabilisco se caricare i massimari del titolo stesso o del padre, in base all'apposito parametro i
        let idTitoloDiCuiCercareTipologie = null;
        if (this.possoAssiociareDirettamente) {
          idTitoloDiCuiCercareTipologie = this.selectedTitolo.id;
        } else {
          if (this.selectedTitolo.idTitoloPadre.id) {
            idTitoloDiCuiCercareTipologie = this.selectedTitolo.idTitoloPadre.id;
          }
        }
        if (idTitoloDiCuiCercareTipologie) {
          const filterAndSorts: FiltersAndSorts = new FiltersAndSorts();
          filterAndSorts.addFilter(
            new FilterDefinition("idTitolo", FILTER_TYPES.not_string.equals, idTitoloDiCuiCercareTipologie)
          );
          this.subscriptions.push(
            this.massimarioTitoloService.getData("MassimarioTitoloWithIdMassimario", filterAndSorts).subscribe((res) => {
              this.tipologieDocumentaliTitolo = [...res.results];
              console.log(this.tipologieDocumentaliTitolo);
            })
          );
        } else {
          this.tipologieDocumentaliTitolo = [];
        }
      });
  }

  searchTipologiaDocumentale(event: any): void {
    if (event.query) {
      const filterAndSorts: FiltersAndSorts = new FiltersAndSorts();
      filterAndSorts.addFilter(new FilterDefinition("idAzienda", FILTER_TYPES.not_string.equals, this._idSelectedAzienda));
      filterAndSorts.addFilter(new FilterDefinition("nome", FILTER_TYPES.string.containsIgnoreCase, event.query));
      filterAndSorts.addSort(new SortDefinition("nome", SORT_MODES.asc));

      this.massimarioService.getData("MassimarioWithPlainFields", filterAndSorts).subscribe((res) => {
        // this.tipologieDocumentaliTrovateDaRicerca = res.results;
        const oggettiConLabel: any[] = [];
        res.results.forEach((element) => {
          //costruisco un oggetto con i campi 'label' e 'massimario' in modo da
          //avere un'apposita etichetta che posso modificare con l'evidenziazione
          oggettiConLabel.push({
            label: this.hilightSectionOfText(element.nome, event.query),
            massimario: element,
          } as any);
        });
        this.tipologieDocumentaliTrovateDaRicerca = [...oggettiConLabel];
      });
    } else [(this.tipologieDocumentaliTrovateDaRicerca = [])];
  }

  associaNuovaTipologiaATitolo(tipologia: Massimario, titolo: Titolo): void {
    const titoloConId: Titolo = {
      id: titolo.id,
    } as Titolo;
    const tipologiaConId: Massimario = {
      id: tipologia.id,
    } as Massimario;
    const massimarioTitolo: MassimarioTitolo = new MassimarioTitolo();
    massimarioTitolo.idMassimario = tipologiaConId;
    massimarioTitolo.idTitolo = titoloConId;
    massimarioTitolo.eliminato = false;
    massimarioTitolo.dataInizio = new Date();
    massimarioTitolo.dataFine = null;

    const tipDocGiaPresente = this.tipologieDocumentaliTitolo.find(
      (tipDocGiaPresente) =>
        tipDocGiaPresente.fk_idMassimario.id == massimarioTitolo.idMassimario.id &&
        tipDocGiaPresente.fk_idTitolo.id == massimarioTitolo.idTitolo.id
    );
    if (!tipDocGiaPresente) {
      this.massimarioTitoloService
        .postHttpCall(massimarioTitolo, "MassimarioTitoloWithIdMassimario")
        .subscribe((massimarioTitoloSalvato) => {
          this.tipologieDocumentaliTitolo.push(massimarioTitoloSalvato);
        });
    }
  }
  //
  /**
   * Handles the selection of a suggestion in the UI.
   * When a suggestion is selected, it associates the selected Massimario (document type) with the current Titolo (title).
   *
   * @param event - The event object containing the selected suggestion.
   */
  public onSelectSuggestion(event: any): void {
    if (event && event.originalEvent) {
      event.originalEvent.preventDefault();
    }
    this.selectedSuggestion = null;
    this.associaNuovaTipologiaATitolo(event.value.massimario, this.selectedTitolo);
  }

  /*
   * Questa funzione inserisce nella posizione corretta all'interno di una stringa il tag html con la classe
   * apposita per evidenziare la parte della stringa corrispondente al testo passato come parametro
   */
  private hilightSectionOfText(initialString: string, stringToHilight: string): string {
    let etichettaConEvidenziazione = "";
    // Cerco posizione della parte cercata
    const index = initialString.trim().toLowerCase().indexOf(stringToHilight.trim().toLowerCase());
    // Stringa prima della parte cercata
    const before = initialString.substring(0, index);
    // Stringa cercata
    const found = initialString.substring(index, index + stringToHilight.length);
    // Stringa dopo la parte cercata
    const after = initialString.substring(index + stringToHilight.length);
    // Ricostruisco la stringa con l'inserimento prima e dopo, evidenziando la parte cercata
    etichettaConEvidenziazione = before + '<span class="highlight-search-text">' + found + "</span>" + after;
    return etichettaConEvidenziazione;
  }

  onClickEliminaTipologia(item: MassimarioTitolo) {
    const itemToDelet: MassimarioTitolo = {
      id: item.id,
      dataFine: new Date(),
      eliminato: true,
      version: item.version,
    } as MassimarioTitolo;
    this.massimarioTitoloService.patchHttpCall(itemToDelet, itemToDelet.id).subscribe((res) => {
      const i: number = this.tipologieDocumentaliTitolo.findIndex((item) => item.id == res.id);
      this.tipologieDocumentaliTitolo.splice(i, 1);

      console.log(this.tipologieDocumentaliTitolo);
    });
  }
  ngOnDestroy(): void {
    this.subscriptions.forEach((s) => s.unsubscribe());
    this.subscriptions = [];
  }
}
