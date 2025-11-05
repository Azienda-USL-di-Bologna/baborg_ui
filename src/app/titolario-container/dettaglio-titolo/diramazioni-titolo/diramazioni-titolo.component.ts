import { HttpClient } from "@angular/common/http";
import { Component, Input, OnInit } from "@angular/core";
import { OperazioneRegistroCreazione, RegistroCreazione, RegistroCreazioneService, Titolo } from "@bds/internauta-model";
import { FILTER_TYPES, FilterDefinition, FiltersAndSorts } from "@bds/next-sdr";
import { Subscription } from "rxjs";
import { Messaggi, TipiAlbero, TitolarioSharedService } from "../../titolario-shared.service";

@Component({
    selector: "app-diramazioni-titolo",
    templateUrl: "./diramazioni-titolo.component.html",
    styleUrls: ["./diramazioni-titolo.component.scss"],
    standalone: false
})
export class DiramazioniTitoloComponent implements OnInit {
  private _titoliSuCuiDiramare: RegistroCreazione[] = [];
  public subscriptions: Subscription[] = [];
  private _selectedTitolo: Titolo;
  private _readOnly: boolean = false;
  private _tipoDettaglio: TipiAlbero = TipiAlbero.view;

  constructor(
    private registroCreazioneService: RegistroCreazioneService,
    public titolarioSharedService: TitolarioSharedService
  ) {}

  ngOnInit(): void {}

  @Input() set readOnly(readonly: boolean) {
    this._readOnly = readonly;
  }

  get readOnly(): any {
    return this._readOnly;
  }

  @Input() set tipoDettaglio(tipo: TipiAlbero) {
    this._tipoDettaglio = tipo;
  }

  get tipoDettaglio(): TipiAlbero {
    return this._tipoDettaglio;
  }

  @Input() set selectedTitolo(titolo: Titolo) {
    this._selectedTitolo = titolo;
    this.loadInitialData();
  }

  get selectedTitolo(): Titolo {
    return this._selectedTitolo;
  }

  @Input() set titoliSuCuiDiramare(titoliSuCuiDiramare: RegistroCreazione[]) {
    this._titoliSuCuiDiramare = titoliSuCuiDiramare;
  }

  get titoliSuCuiDiramare(): RegistroCreazione[] {
    return this._titoliSuCuiDiramare;
  }

  private loadInitialData(): void {
    //se non mi è stato passato l'array dei titoliSuCuiDiramare dal padre me li prendo a db
    const filterAndSorts: FiltersAndSorts = new FiltersAndSorts();
    if (this.tipoDettaglio == "build-corrente") {
      filterAndSorts.addFilter(new FilterDefinition("idTitoloSorgente", FILTER_TYPES.not_string.equals, this.selectedTitolo.id));
    } else if (this.tipoDettaglio == "build-bozza") {
      filterAndSorts.addFilter(
        new FilterDefinition("idTitoloDestinazione", FILTER_TYPES.not_string.equals, this.selectedTitolo.id)
      );
    }
    filterAndSorts.addFilter(
      new FilterDefinition("operazione", FILTER_TYPES.not_string.equals, OperazioneRegistroCreazione.DIRAMAZIONE_PRINCIPALE)
    );
    filterAndSorts.addFilter(
      new FilterDefinition("operazione", FILTER_TYPES.not_string.equals, OperazioneRegistroCreazione.DIRAMAZIONE_SECONDARIA)
    );
    this.registroCreazioneService
      .getData("RegistroCreazioneWithIdTitoloDestinazioneAndIdTitoloSorgente", filterAndSorts)
      .subscribe((res) => {
        this.titoliSuCuiDiramare = [...res.results];
        console.log(this.titoliSuCuiDiramare);
      });
  }

  onClickEliminaDiramazione(item: RegistroCreazione) {
    this.subscriptions.push(
      this.registroCreazioneService.deleteHttpCall(item.id).subscribe((res) => {
        const i: number = this.titoliSuCuiDiramare.findIndex((registro) => registro.id == item.id);
        this.titoliSuCuiDiramare.splice(i, 1);
        this.titolarioSharedService.sendMessage(TipiAlbero.buildCorrente, Messaggi.refreshAlbero);
      })
    );
  }
  ngOnDestroy(): void {
    this.subscriptions.forEach((s) => s.unsubscribe());
    this.subscriptions = [];
  }
}
