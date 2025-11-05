import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnDestroy,
  OnInit,
  Output,
  ViewChild,
} from "@angular/core";
import {
  Azienda,
  OperazioneRegistroCreazione,
  RegistroCreazione,
  RegistroCreazioneService,
  Titolo,
  TitoloService,
  Versione,
} from "@bds/internauta-model";
import { TipiAlbero, TitolarioSharedService } from "../titolario-shared.service";
import { Subscription } from "rxjs";
import { JwtLoginService } from "@bds/jwt-login";
import { FILTER_TYPES, FilterDefinition, FiltersAndSorts } from "@bds/next-sdr";
import { ConfirmationService } from "primeng/api";
@Component({
  selector: "dettaglio-titolo",
  templateUrl: "./dettaglio-titolo.component.html",
  styleUrls: ["./dettaglio-titolo.component.scss"],
  standalone: false,
})
export class DettaglioTitoloComponent implements OnInit, OnDestroy {
  @ViewChild("inputNomeEdit", { static: false }) inputNomeEdit!: ElementRef;

  private _idSelectedAzienda: number;
  public titoloBackup: Titolo;
  public isSavingDescrizione: boolean = false;
  public isSavingNote: boolean = false;
  public errorSaving: boolean = false;
  private _tipoAlberoDettaglio: TipiAlbero = TipiAlbero.view;

  public _selectedTitolo: Titolo;
  public livelliAssociabiliAMassimarioParametroAzienda: number[] = [];
  public showTipologieDocumentali: boolean = false;
  public subscriptions: Subscription[] = [];
  public editingMode: boolean = false;
  private _selectedVersione: Versione;
  private savingTimeout: ReturnType<typeof setTimeout> | undefined;
  public showNote: boolean = false;
  public showConvergenze: boolean = false;
  public showDiramazioni: boolean = false;
  private _readOnly: boolean = false;
  private _alwaysReadOnly: boolean = false;
  public showNumerazioneGerarchica: boolean = false;
  public editingTitoloOriginal;
  public presentiDiramazioni: boolean = false;
  public presentiConvergenze: boolean = false;
  /*
  devo usare un nome variabile come chiave per la confirmDialog, perché questo componente è presente varie 
  volte nella pagina build-titolario. Se non mettessi un nome diverso per ogni component presente, il messaggio 
  si attiverebbe N volte (una per ogni volta che il componente è presente in interfaccia)
  */
  public confermaEditNomeDettaglioBozzaKey: string = "confirmEditName_[caller]";

  constructor(
    private confirmationService: ConfirmationService,
    private registroCreazioneService: RegistroCreazioneService,
    private loginService: JwtLoginService,
    private changeDetector: ChangeDetectorRef,
    private titoloServices: TitoloService,
    private titolarioSharedService: TitolarioSharedService
  ) {}

  @Input() set readOnly(readonly: boolean) {
    this._readOnly = readonly;
    console.log("readonly", this._readOnly);
  }

  get readOnly(): any {
    return this._readOnly;
  }

  @Input() set alwaysReadOnly(alwaysReadOnly: boolean) {
    this._alwaysReadOnly = alwaysReadOnly;
  }
  get alwaysReadOnly(): any {
    return this._alwaysReadOnly;
  }

  @Input() set tipoAlberoDettaglio(tipo: TipiAlbero) {
    this._tipoAlberoDettaglio = tipo;
    this.confermaEditNomeDettaglioBozzaKey = this.confermaEditNomeDettaglioBozzaKey.replace("[caller]", tipo);
  }

  get tipoAlberoDettaglio(): TipiAlbero {
    return this._tipoAlberoDettaglio;
  }

  @Input() set selectedTitolo(titolo: Titolo) {
    this._selectedTitolo = titolo;
    this.loadInitialData();
    this.loadDiramazioniConvergenza();
  }

  get selectedTitolo(): Titolo {
    return this._selectedTitolo;
  }

  @Input() set idSelectedAzienda(idAzienda: number) {
    this._idSelectedAzienda = idAzienda;
  }

  get idSelectedAzienda(): number {
    return this._idSelectedAzienda;
  }

  @Input() set selectedVersione(selectedVersione: Versione) {
    this._selectedVersione = selectedVersione;
  }

  get selectedVersione(): Versione {
    return this._selectedVersione;
  }

  ngOnInit(): void {}

  /*
   * A seconda dello scopo del dettaglio imposta la visibilità dei componenti
   */
  private setVisibility() {
    switch (this.tipoAlberoDettaglio) {
      case "view":
        this.showNote = true;
        break;
      case "build-corrente":
        this.showDiramazioni = true;
        this.showConvergenze = true;
        break;
      case "build-bozza":
        this.showNote = true;
        this.showDiramazioni = true;
        this.showConvergenze = true;
        this.showNumerazioneGerarchica = true;
        break;
    }
  }

  loadInitialData() {
    this.setVisibility();
    this.titoloBackup = { ...this.selectedTitolo };
    //nel caso in cui non sono nel livello  di associazione diretta o in quello sottostante nascondo il componente delle tipologie
    this.showTipologieDocumentali = false;
    // this.loginService.loggedUser$.subscribe((a: any) => {
    //   const aziendaUtente: Azienda = a.utente.aziendeAttive.find((azienda) => {
    //     return azienda.id === this.idSelectedAzienda;
    //   });
    //   this.livelliAssociabiliAMassimarioParametroAzienda = JSON.parse(
    //     aziendaUtente.parametriAzienda.livelliTitolarioAssociabiliAMassimario
    //   );
    // });
    // this.livelliAssociabiliAMassimarioParametroAzienda.forEach((currentValue: number) => {
    //   if (currentValue == this.selectedTitolo.livello || currentValue == this.selectedTitolo.livello - 1) {
    //     this.showTipologieDocumentali = true;
    //     this.changeDetector.detectChanges();
    //   }
    // });

    this.titolarioSharedService
      .getLivelliAssociabiliAMassimarioParametroAzienda(this.idSelectedAzienda)
      .forEach((currentValue: number) => {
        if (currentValue == this.selectedTitolo.livello || currentValue == this.selectedTitolo.livello - 1) {
          this.showTipologieDocumentali = true;
          this.changeDetector.detectChanges();
        }
      });

    if ((this.selectedVersione?.stato != "CURRENT" && this.selectedVersione?.stato != "NEW") || this.alwaysReadOnly) {
      this.readOnly = true;
    } else {
      this.readOnly = false;
    }

    this.loadDiramazioniConvergenza();
    this.resetSavingIndicators();
    this.changeDetector.detectChanges();
  }

  public loadDiramazioniConvergenza() {
    //controllo se sono presenti diramazioni, così da sapere se mostrare il relativo pannello
    if (this.showDiramazioni) {
      const filterAndSorts: FiltersAndSorts = new FiltersAndSorts();
      if (this.tipoAlberoDettaglio == "build-corrente") {
        filterAndSorts.addFilter(
          new FilterDefinition("idTitoloSorgente", FILTER_TYPES.not_string.equals, this.selectedTitolo.id)
        );
      } else if (this.tipoAlberoDettaglio == "build-bozza") {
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
          this.presentiDiramazioni = res.results.length > 0;
        });
    }

    if (this.showConvergenze) {
      const filterAndSorts: FiltersAndSorts = new FiltersAndSorts();
      if (this.tipoAlberoDettaglio == "build-corrente") {
        filterAndSorts.addFilter(
          new FilterDefinition("idTitoloSorgente", FILTER_TYPES.not_string.equals, this.selectedTitolo.id)
        );
      } else if (this.tipoAlberoDettaglio == "build-bozza") {
        filterAndSorts.addFilter(
          new FilterDefinition("idTitoloDestinazione", FILTER_TYPES.not_string.equals, this.selectedTitolo.id)
        );
      }
      filterAndSorts.addFilter(
        new FilterDefinition("operazione", FILTER_TYPES.not_string.equals, OperazioneRegistroCreazione.CONVERGENZA)
      );

      this.registroCreazioneService
        .getData("RegistroCreazioneWithIdTitoloDestinazioneAndIdTitoloSorgente", filterAndSorts)
        .subscribe((res) => {
          this.presentiConvergenze = res.results.length > 0;
        });
    }
  }
  resetSavingIndicators() {
    this.isSavingDescrizione = false;
    this.isSavingNote = false;
    this.errorSaving = false;
  }

  /*
   * Evento che scatta quando smetto di scrivere nel campo descrizione
   */
  onDescrizioneChange(event: any) {
    this.titolarioSharedService.setTitoloError(false);
    this.errorSaving = false;
    if (this.savingTimeout) {
      clearTimeout(this.savingTimeout);
    }
    this.savingTimeout = setTimeout(() => {
      this.isSavingDescrizione = true;
      this.updateTitolo();
    }, 600);
  }

  /*
   * Evento che scatta quando smetto di scrivere nel campo note
   */
  onNoteChange(event: any) {
    this.errorSaving = false;
    this.titolarioSharedService.setTitoloError(false);
    if (this.savingTimeout) {
      clearTimeout(this.savingTimeout);
    }
    this.savingTimeout = setTimeout(() => {
      this.isSavingNote = true;
      this.updateTitolo();
    }, 600);
  }

  /*
   * Chiama il backend per salvare modifiche sul selectedTitolo
   */
  updateTitolo(): void {
    const titoloToUpdate = {
      id: this.selectedTitolo.id,
      nome: this.selectedTitolo.nome,
      descrizione: this.selectedTitolo.descrizione,
      note: this.selectedTitolo.note,
      version: this.selectedTitolo.version,
    } as Titolo;
    this.subscriptions.push(
      this.titoloServices.patchHttpCall(titoloToUpdate, titoloToUpdate.id, "TitoloWithPlainFields").subscribe(
        (t) => {
          console.log("aggiornato" + t);
          this.selectedTitolo.version = t.version;
          setTimeout(() => {
            // Resetto con un timeout così sono sicuro che la scritta salvattaggio rimane per un po' e l'utente capisce che il salvataggio è avvenuto
            this.resetSavingIndicators();
          }, 750);
          this.titoloBackup = { ...this.selectedTitolo };
          this.changeDetector.detectChanges();
        },
        (error) => {
          this.selectedTitolo = { ...this.titoloBackup };
          this.titolarioSharedService.setTitoloError(true);
          this.errorSaving = true;
          this.changeDetector.detectChanges();
        }
      )
    );
  }
  public onClickEditIcon() {
    this.editingMode = true;
    /*salvo in memoria il titolo di backup (servirà per capire se è cambiato il valore
    e anche per ripristinarlo in caso di annullamentoOperazione/errore)*/
    this.editingTitoloOriginal = { ...this.selectedTitolo };

    this.changeDetector.detectChanges();
    this.inputNomeEdit.nativeElement.focus();
  }
  public onClickConfirmEditing() {
    if (this.selectedTitolo.nome != this.editingTitoloOriginal.nome) {
      this.showConfirmDialog();
    } else {
      this.editingMode = false;
    }
  }

  private showConfirmDialog() {
    this.confirmationService.confirm({
      key: this.confermaEditNomeDettaglioBozzaKey,
      message: "Si conferma di voler salvare la rinomina del titolo?",
      header: "Conferma Modifica",
      icon: "pi pi-exclamation-triangle",
      accept: () => {
        this.confirmEditName();
      },
      reject: () => {
        this.annullaModificaTitolo();
      },
    });
  }

  confirmEditName(): void {
    if (this.selectedTitolo.nome != this.editingTitoloOriginal.nome) {
      this.updateTitolo();
    }
    this.endEditingMode();
  }

  public endEditingMode() {
    this.editingMode = false;
    this.editingTitoloOriginal = null;
  }

  public annullaModificaTitolo() {
    this.selectedTitolo.nome = this.editingTitoloOriginal.nome;
    this.endEditingMode();
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach((s) => s.unsubscribe());
    this.subscriptions = [];
  }
}
