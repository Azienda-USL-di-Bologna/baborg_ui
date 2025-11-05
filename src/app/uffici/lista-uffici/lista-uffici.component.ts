import { UfficiService } from "../../uffici/uffici.service";
import { OnDestroy, ViewChild } from "@angular/core";
import { filter, Subscription, take } from "rxjs";
import { AttributiStruttura, Struttura, TipologiaStruttura } from "@bds/internauta-model";
import { Component, OnInit, Input } from "@angular/core";
import { Azienda, StrutturaService } from "@bds/internauta-model";
import { DataOrganigrammaMode, StructuresSelectionObject } from "@bds/common-components";
import {
  FiltersAndSorts,
  FilterDefinition,
  FILTER_TYPES,
  AdditionalDataDefinition,
  SortDefinition,
  SORT_MODES,
  PagingConf,
} from "@bds/next-sdr";
import { ConfirmationService, MessageService } from "primeng/api";
import { JwtLoginService, UtenteUtilities } from "@bds/jwt-login";
import { Listbox } from "primeng/listbox";
import { Abilitazione } from "@bds/common-tools";

@Component({
  selector: "lista-uffici",
  templateUrl: "./lista-uffici.component.html",
  styleUrls: ["./lista-uffici.component.scss"],
  standalone: false,
})
export class ListaUfficiComponent implements OnInit, OnDestroy {
  public aziendaSelezionata: Azienda;
  public nuovoPool: Pool = {};
  public uffici: Struttura[] = [];
  private subscriptions: Subscription[] = [];
  public disabilita: boolean = true;
  public editing: number = -1;
  public ufficioSelezionato: Struttura;
  private loggedUtenteUtilities: UtenteUtilities;
  private pageConfNoLimit: PagingConf = {
    conf: {
      page: 0,
      size: 999999,
    },
    mode: "PAGE",
  };
  public _ufficio: Struttura;
  public _azienda: Azienda;
  public dataOrganigrammaMode = DataOrganigrammaMode.NOW;
  //public roles: string[] = ["R"];
  //public predicatiUtente: string[];

  public abilitazioni: Abilitazione[] = [
    Abilitazione.RESPONSABILE_UTENTE_STRUTTURA,
    Abilitazione.APPARTENENTE_A_POOL_DI_SEGRETERIA,
  ];

  public _strutturaSelezionata: Struttura;
  @Input() tipologie: TipologiaStruttura[] = [];
  @Input() tipologiaSelezionata: TipologiaStruttura;
  public display: boolean;
  public idAziendeSceglibili: number[] = [];

  constructor(
    private strutturaService: StrutturaService,
    private messageService: MessageService,
    private confirmationService: ConfirmationService,
    private loginService: JwtLoginService,
    private ufficiService: UfficiService
  ) {}

  ngOnInit() {
    this.subscriptions.push(
      this.loginService.loggedUser$
        .pipe(
          filter((loggedUser) => !!loggedUser),
          take(1)
        )
        .subscribe((utenteUtilities: UtenteUtilities) => {
          this.loggedUtenteUtilities = utenteUtilities;
          this._azienda = utenteUtilities.getUtente().aziendaLogin;
          this.aziendaSelezionata = this._azienda;
          //this.predicatiUtente = utenteUtilities.getFluxPermissionByAzienda(this._azienda.codice);
          this.idAziendeSceglibili = this.loggedUtenteUtilities.getUtente().aziendeAttive.map((a) => a.id);
        })
    );

    this.subscriptions.push(
      this.ufficiService.ufficioSelezionatoEvent.subscribe((ufficioSelezionato) => {
        console.log(ufficioSelezionato);
        if (ufficioSelezionato) {
          const index = this.uffici.findIndex((u) => u.id === ufficioSelezionato.id);
          if (index >= 0) {
            this.uffici[index] = ufficioSelezionato;
            /*Facciamo così perchè sennò l'ngtemplate non si accorge che è cambiato*/
            this.uffici = [...this.uffici];
            console.log("trovato");
          }
        }
      })
    );
  }

  ngOnDestroy() {
    this.subscriptions.forEach((s) => s.unsubscribe());
    this.subscriptions = [];
  }

  public selectionEmit(value: Azienda, objectChanged: string) {
    const changedEntity: StructuresSelectionObject = StructuresSelectionObject[objectChanged];

    switch (changedEntity) {
      case StructuresSelectionObject.Azienda:
        this.aziendaSelezionata = value as Azienda;
        this.caricaStrutture(this.aziendaSelezionata.id);
        this.disabilita = false;
        this.ufficiService.manageAziendaSelection(this.aziendaSelezionata);
        break;
    }
    this.ufficiService.structuresFilteredByRole(this.aziendaSelezionata, null, null, this.abilitazioni);
  }

  public caricaStrutture(idAzienda: number) {
    const filtro = new FiltersAndSorts();
    filtro.addFilter(new FilterDefinition("idAzienda.id", FILTER_TYPES.not_string.equals, idAzienda));
    filtro.addFilter(new FilterDefinition("ufficio", FILTER_TYPES.not_string.equals, true));
    filtro.addFilter(new FilterDefinition("attiva", FILTER_TYPES.not_string.equals, true));
    filtro.addSort(new SortDefinition("nome", SORT_MODES.asc));
    //filtro.addAdditionalData(new AdditionalDataDefinition("ruoli", "R"));
    filtro.addAdditionalData(new AdditionalDataDefinition("abilitazioni", this.abilitazioni.toString().split(",").join(";")));
    filtro.addAdditionalData(new AdditionalDataDefinition("OperationRequested", "FilterStrutturePoolsRuolo"));
    this.subscriptions.push(
      this.strutturaService
        .getData(this.ufficiService.selectdProjection, filtro, null, this.pageConfNoLimit)
        .subscribe((data) => {
          this.uffici = data.results;
        })
    );
  }

  public loading = false;

  public openDialog() {
    this.display = true;
  }

  public addUfficio(nuovoPool: Pool): void {
    let messaggeToast = "Inserire un nome pool di almeno 3 caratteri.";
    const hasSameName = this.checkIfOfficeHasSameName(nuovoPool.nome);
    if (hasSameName) messaggeToast = "Il nome pool inserito è già utilizzato.";
    if (nuovoPool.nome && nuovoPool.nome.trim().length >= 3 && !hasSameName) {
      if (!this.disabilita) {
        console.log("sto inserendo l'ufficio ");
        const s: Struttura = new Struttura();
        s.nome = nuovoPool.nome;
        s.ufficio = true;
        s.idAzienda = { id: this.aziendaSelezionata.id, version: this.aziendaSelezionata.version } as Azienda;
        s.attiva = true;
        s.spettrale = false;
        s.idStrutturaPadre = { id: nuovoPool.strutturaPadre.id, version: nuovoPool.strutturaPadre.version } as Struttura;
        s.usaSegreteriaBucataPadre = false;
        s.attributiStruttura = {
          idTipologiaStruttura: { id: nuovoPool.tipologia.id, version: nuovoPool.tipologia.version } as TipologiaStruttura,
        } as AttributiStruttura;
        this.loading = true;
        this.subscriptions.push(
          this.strutturaService.postHttpCall(s, this.ufficiService.selectdProjection, null).subscribe(
            (res) => {
              this.uffici.push(res);
              /* Setta il filtro della listbox sull'ufficio aggiunto*/
              this.resetMethod(res.nome);
              this.setUfficioSelezionato(res);
              this.nuovoPool = {};
              /* Ricarico le strutture sennò non si aggiorna*/
              // this.caricaStrutture(this.aziendaSelezionata.id);
              this.messageService.add({
                key: "t-insert",
                severity: "success",
                summary: "Pool",
                detail: "Pool inserito correttamente",
              });
              this.loading = false;
              this.display = false;
            },
            (error) => {
              this.messageService.add({
                key: "t-insert",
                severity: "error",
                summary: "Errore inserimento",
                detail: "Pool non inserito",
              });
              this.loading = false;
            }
          )
        );
      }
    } else {
      this.messageService.add({
        key: "t-insert",
        severity: "error",
        summary: "Errore inserimento",
        detail: messaggeToast,
      });
    }
  }
  /* Questo è un controllo che viene usato nell' addUfficio e nel modificaUfficio
   *  serve a controllare se c'è già un ufficio con lo stesso nome.
   */
  private checkIfOfficeHasSameName(nomeUfficio: string): boolean {
    let hasSameName: boolean = false;
    var officeSameName: Struttura;
    officeSameName = this.uffici.find((a) => a.nome.toLowerCase() == nomeUfficio.toLowerCase());
    // Questo serve a gestire il caso del nome con spazi alla fine
    const nomeConSpazio = nomeUfficio.replace(/\s/g, "");
    if (!officeSameName) {
      officeSameName = this.uffici.find((a) => a.nome.toLowerCase() == nomeConSpazio.toLowerCase());
    }
    if (officeSameName !== undefined && officeSameName !== null) {
      hasSameName = true;
    } else {
      hasSameName = false;
    }
    return hasSameName;
  }

  public modificaUfficio(ufficio: Struttura, textValue: string): void {
    if (ufficio && this.editing !== -1) {
      if (ufficio.id === this.editing) {
        /* Entro qui per salvare il nuovo nome dell'ufficio */
        if (!this.checkIfOfficeHasSameName(textValue)) {
          //ufficio.nome = textValue;
          const ufficioDaModificare = {
            id: ufficio.id,
            nome: textValue,
            version: ufficio.version,
          } as Struttura;
          this.doPatch(ufficioDaModificare);
          this.editing = -1;
        } else {
          this.messageService.add({
            key: "t-insert",
            severity: "error",
            summary: "Gestione Ufficio",
            detail: "Impossibile modificare: esiste già un ufficio avente lo stesso nome",
          });
          this.editing = -1;
        }
      } else {
        this.messageService.add({
          key: "t-insert",
          severity: "error",
          summary: "Gestione Ufficio",
          detail: "Esiste un ufficio avente una modifica non confermata",
        });
      }
    } else {
      /* Entro qui per permettere l'editing il nome dell'ufficio */
      this.editing = ufficio.id;
      this.ufficiService.manageUfficioSelection(ufficio);
    }
  }

  public removeUfficio(struttura: Struttura): void {
    if (struttura && this.editing !== -1) {
      this.messageService.add({
        key: "t-insert",
        severity: "error",
        summary: "Gestione Ufficio",
        detail: "Esiste un ufficio avente una modifica non confermata",
      });
    } else {
      this.confirmationService.confirm({
        message: "Sei sicuro di voler eliminare <b>" + struttura.nome + "</b>?",
        accept: () => {
          //struttura.attiva = false;
          const strutturaDaSpegnere = {
            id: struttura.id,
            version: struttura.version,
            attiva: false,
          } as Struttura;
          this.doPatch(strutturaDaSpegnere);
          this.ufficiService.manageUfficioSelection(null);
          this.resetMethod("cancella");
          /* Ricarico le strutture sennò non si aggiorna*/
          this.caricaStrutture(this.aziendaSelezionata.id);
        },
      });
    }
  }

  private doPatch(struttura: Struttura): void {
    this.subscriptions.push(
      this.strutturaService.patchHttpCall(struttura, struttura.id, null, null).subscribe(
        (res) => {
          this.messageService.add({
            key: "t-insert",
            severity: "success",
            summary: "Gestione Ufficio",
            detail: "operazione andata a buon fine",
          });
          this.caricaStrutture(this.aziendaSelezionata.id);
        },
        (error) => {
          this.messageService.add({
            key: "t-insert",
            severity: "error",
            summary: "Gestione Ufficio",
            detail: "Errore aggiornamento dati",
          });
        }
      )
    );
  }

  public setUfficioSelezionato(ufficio: Struttura): void {
    this.ufficiService.manageUfficioSelection(ufficio);
    this.ufficioSelezionato = ufficio;
  }

  public back() {
    this.editing = -1;
  }

  public clearFilter(event) {
    this.resetMethod("cancella");
    this.caricaStrutture(this.aziendaSelezionata.id);
  }
  // Questo serve a resettare il filtro della listbox quando viene aggiunto un ufficio
  @ViewChild("myListbox") myListboxComponent: Listbox;

  public resetMethod(nomeUfficio: string) {
    if (nomeUfficio === "cancella") {
      this.myListboxComponent.filterValue = "";
    } else {
      this.myListboxComponent.filterValue = nomeUfficio;
    }
  }
}

interface Pool {
  nome?: string;
  tipologia?: TipologiaStruttura;
  strutturaPadre?: Struttura;
}
