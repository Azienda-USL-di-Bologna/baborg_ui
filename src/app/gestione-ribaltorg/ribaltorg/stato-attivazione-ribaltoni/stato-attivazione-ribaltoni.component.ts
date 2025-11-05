import { Component, OnInit, Input } from "@angular/core";
import {
  PagingConf,
  FiltersAndSorts,
  SortDefinition,
  AdditionalDataDefinition,
  SORT_MODES,
  FilterDefinition,
  FILTER_TYPES,
  BatchOperationTypes,
  BatchOperation,
  NextSdrEntity,
} from "@bds/next-sdr";
import { StoricoAttivazioneService } from "src/app/services/storico-attivazione.service";
import {
  ENTITIES_STRUCTURE,
  StoricoAttivazione,
  Azienda,
  Utente,
  CODICI_RUOLO,
  getInternautaUrl,
  BaseUrlType,
  ConfigurazioneService,
  ParametroAziendeService,
  BaseUrls,
  AziendaService,
  MODULI_RUOLO,
} from "@bds/internauta-model";
import { JwtLoginService, UtenteUtilities } from "@bds/jwt-login";
import { MessageService, ConfirmationService } from "primeng/api";
import { Subscription } from "rxjs";
import { COD_AZIENDA_INESISTENTE } from "src/environments/app-constants";
import { ApplicazioniService } from "src/app/services/applicazioni.service";

@Component({
  selector: "app-stato-attivazione-ribaltoni",
  templateUrl: "./stato-attivazione-ribaltoni.component.html",
  styleUrls: ["./stato-attivazione-ribaltoni.component.scss"],
  standalone: false,
})
export class StatoAttivazioneRibaltoniComponent implements OnInit {
  private loggedUser;
  private pageConfNoLimit: PagingConf = {
    conf: {
      page: 0,
      size: 999999,
    },
    mode: "PAGE",
  };
  private subscriptions: Subscription[] = [];
  private loggedUtenteUtilities: UtenteUtilities;
  public expandedRows = {};

  public statoRibaltoni: Azienda[];
  public cols: any;
  public editingVisible: boolean = false;
  public editingRow: StoricoAttivazione = new StoricoAttivazione();
  public idAziendaExpanded: number;
  public gruAperto: boolean;
  public ribaltoneGruGiaEffettuato;
  public configurazioniFonteRibaltone;
  public fonteRibaltonePrimaDiEditing;

  @Input() set refreshStatoAttivazioni(value) {
    this.loadData();
  }

  constructor(
    private aziendaService: AziendaService,
    private loginService: JwtLoginService,
    private messageService: MessageService,
    private parametroAziendeService: ParametroAziendeService,
    private configurazioneService: ConfigurazioneService,
    private confirmationService: ConfirmationService,
    private applicazioniService: ApplicazioniService
  ) {
    this.subscriptions.push(
      this.loginService.loggedUser$.subscribe((utenteUtilities: UtenteUtilities) => {
        this.loggedUtenteUtilities = utenteUtilities;
      })
    );
    this.loginService.loggedUser$.subscribe((utente) => {
      this.loggedUser = utente;
      console.log("loggeduser", this.loggedUser);
    });
  }

  ngOnInit() {
    this.cols = [
      {
        field: "codice",
        header: "Codice",
        fieldType: "string",
        style: {
          width: "3.125rem",
          //textAlign: "center",
        },
      },
      {
        field: "descrizione",
        header: "Nome",
        fieldType: "string",
        style: {
          width: "6.25rem",
          textAlign: "left",
        },
      },
      {
        field: "ribaltaInternauta",
        header: "Ribalta su Internauta (da esterno a BabOrg)",
        fieldType: "boolean",
        style: {
          width: "6.25rem",
          textAlign: "center",
        },
      },
      {
        field: "ribaltaArgo",
        header: "Ribalta da Internauta su locale (da BabOrg a locale)",
        fieldType: "boolean",
        style: {
          width: "6.25rem",
          textAlign: "center",
        },
      },
      {
        field: "stato",
        header: "Ultimo esito",
        fieldType: "string",
        style: {
          width: "6.25rem",
          textAlign: "center",
        },
      },
      {
        field: "button",
        fieldType: "button",
        label: "",
        icon: "pi pi-pencil",
        onClick: () => (this.editingVisible = true),
        style: {
          width: "1.875rem",
          textAlign: "center",
        },
      },
    ];
    this.applicazioniService.appNameSelection("Baborg - Ribaltorg");
    this.loadData();
  }

  private loadData() {
    this.aziendaService
      .getData(
        ENTITIES_STRUCTURE.baborg.azienda.customProjections.AziendaWithRibaltoneDaLanciareListCustom,
        this.buildFilterAndSorts(),
        null,
        this.pageConfNoLimit
      )
      .subscribe((res) => {
        this.statoRibaltoni = res.results;
      });
    console.log("ara qua");
    this.configurazioneService.getParametriAziende("fonte_ribaltone", ["ribaltorg"], null).subscribe((res) => {
      this.configurazioniFonteRibaltone = res;
      console.log("config: ", this.configurazioniFonteRibaltone);
    });
  }

  private buildFilterAndSorts(): FiltersAndSorts {
    const filtersAndSorts: FiltersAndSorts = new FiltersAndSorts();
    filtersAndSorts.addAdditionalData(new AdditionalDataDefinition("OperationRequested", "GetUltimoStatoRibaltone"));
    if (!this.loggedUtenteUtilities.hasRole(CODICI_RUOLO.SD)) {
      if (this.loggedUtenteUtilities.hasRole(CODICI_RUOLO.CA)) {
        this.loggedUtenteUtilities.getUtente().ruoliUtentiPersona[CODICI_RUOLO.CA][MODULI_RUOLO.GENERALE].forEach((element) => {
          filtersAndSorts.addFilter(new FilterDefinition("codice", FILTER_TYPES.string.equals, element));
        });
      } else {
        // se non ho i ruoli richiesti non devo recuperare nessun'azienda. Modo brutto per farlo. filtro per un codice_azienda che non esiste
        filtersAndSorts.addFilter(new FilterDefinition("codice", FILTER_TYPES.string.equals, COD_AZIENDA_INESISTENTE));
      }
    }
    filtersAndSorts.addSort(new SortDefinition("codice", SORT_MODES.asc));
    return filtersAndSorts;
  }

  public editaAttivazione(azienda: Azienda) {
    this.editingRow = new StoricoAttivazione();
    this.getFonteRibaltoneConfigurata(azienda);
    const aziendaObj = new Azienda();
    aziendaObj.id = azienda.id;
    aziendaObj.ribaltaArgo = azienda.ribaltaArgo;
    aziendaObj.ribaltaInternauta = azienda.ribaltaInternauta;
    aziendaObj.descrizione = azienda.descrizione;
    aziendaObj.version = azienda.version;
    aziendaObj.codice = azienda.codice;
    this.editingRow.idAzienda = aziendaObj;
    this.editingRow.ribaltaInternauta = azienda.ribaltaInternauta;
    this.editingRow.ribaltaArgo = azienda.ribaltaArgo;
    const utenteObj = new Utente();
    utenteObj.id = this.loggedUser.utente.id;
    utenteObj.version = this.loggedUser.utente.version;
    this.editingRow.idUtente = utenteObj;
    this.editingVisible = true;
  }

  public getFonteRibaltoneConfigurata(azienda) {
    this.configurazioneService.getParametriAziende("fonte_ribaltone", ["ribaltorg"], [azienda.id]).subscribe((res) => {
      this.editingRow.fonteRibaltone = JSON.parse(res[0].valore);
      this.fonteRibaltonePrimaDiEditing = this.editingRow.fonteRibaltone;
    });
    this.ribaltoneGruGiaEffettuato = null;
    this.configurazioneService
      .getParametriAziende("primo_ribaltamento_da_schema_gru_effettuato", ["ribaltorg"], [azienda.id])
      .subscribe((res) => {
        console.log("gia fatto ", res);
        if (res.length > 0) {
          this.ribaltoneGruGiaEffettuato = true;
        } else {
          this.ribaltoneGruGiaEffettuato = false;
        }
      });
    this.configurazioneService.getParametriAziende("gru_aperto", ["ribaltorg"], [azienda.id]).subscribe((res) => {
      this.gruAperto = JSON.parse(res[0].valore);
      console.log("gruAperto", this.gruAperto);
    });
  }

  public saveEditing() {
    // Devo controllare che sia stato modificato qualcosa nell'attivaiozne
    if (
      this.editingRow.ribaltaInternauta === this.editingRow.idAzienda.ribaltaInternauta &&
      this.editingRow.ribaltaArgo === this.editingRow.idAzienda.ribaltaArgo &&
      this.editingRow.fonteRibaltone === this.fonteRibaltonePrimaDiEditing
    ) {
      this.messageService.add({ severity: "warn", summary: "Attenzione", detail: "Questa è la configurazione corrente" });
      return;
    }
    this.editingRow.idAzienda.ribaltaArgo = this.editingRow.ribaltaArgo;
    this.editingRow.idAzienda.ribaltaInternauta = this.editingRow.ribaltaInternauta;
    /* this.storicoAttivazioneService.postHttpCall(this.editingRow)
      .subscribe((attivazione: StoricoAttivazione) => {
        this.messageService.add({ severity: "success", summary: "Ok", detail: "Attivazione del ribaltone editata con successo" });
        this.loadData();
      }); */
    this.parametroAziendeService.batchHttpCall(this.buildBatchOperation()).subscribe(
      (res) => {
        this.messageService.add({ severity: "success", summary: "OK", detail: "Configurazione ribaltone avvenuta con successo" });
        this.loadData();
      },
      (err) => {
        console.log("error", err);
        this.messageService.add({
          severity: "error",
          summary: "Errore",
          detail: "Configurazione ribaltone non andata a buon fine",
        });
      }
    );
    this.editingVisible = false;
  }

  public isSD() {
    if (this.loggedUser.hasRole(CODICI_RUOLO.SD)) {
      return true;
    }
    return false;
  }

  public passaggioDaGRU() {
    if (this.fonteRibaltonePrimaDiEditing === "gru" && !this.loggedUtenteUtilities.hasRole(CODICI_RUOLO.SD)) {
      const message: string = "Passando a fonte CSV non potrai più tornare alla fonte GRU. Sei sicuro di procedere?";
      this.confirmationService.confirm({
        message: message,
        header: "Conferma",
        icon: "pi pi-exclamation-triangle",
        key: "confirmation",
        accept: () => {},
        reject: () => {
          this.editingRow.fonteRibaltone = "gru";
        },
      });
    }
  }

  private buildBatchOperation() {
    const batchOperations: BatchOperation[] = [];
    batchOperations.push({
      operation: BatchOperationTypes.INSERT,
      entityPath: BaseUrls.get(BaseUrlType.RibaltoneUtils) + "/" + ENTITIES_STRUCTURE.ribaltoneutils.storicoattivazione.path,
      entityBody: this.editingRow as NextSdrEntity,
    } as BatchOperation);
    // Devo aggiungere l'id_azienda all'array della configurazione scelta se non c'è già (se c'è già è perché l'utente non ha modificato la fonte)
    // La fonte prima dell'editing è this.fonteRibaltonePrimaDiEditing la fonte scelta è this.editingRow.fonteRibaltone
    if (this.editingRow.fonteRibaltone !== this.fonteRibaltonePrimaDiEditing) {
      // dentro l'elenco configurazioniFonteRibaltone cerco l'elemento che è la fonteribaltone scelta e aggiungo l'id_azienda all'array.
      // l'idazienda è this.editingRow.idAzienda.id
      // Poi cerco semrep li l'elemno che è this.fonteRibaltonePrimaDiEditing e questa volta rimuovo da id_aziende l'id_azienda.
      const nuovaFonteRibaltoneScelta = this.configurazioniFonteRibaltone.find((c) => {
        return JSON.parse(c.valore) === this.editingRow.fonteRibaltone;
      });
      nuovaFonteRibaltoneScelta.idAziende.push(this.editingRow.idAzienda.id);
      const vecchiaFonteRibaltone = this.configurazioniFonteRibaltone.find((c) => {
        return JSON.parse(c.valore) === this.fonteRibaltonePrimaDiEditing;
      });
      const index = vecchiaFonteRibaltone.idAziende.indexOf(this.editingRow.idAzienda.id);
      if (index !== -1) vecchiaFonteRibaltone.idAziende.splice(index, 1);
      batchOperations.push({
        id: nuovaFonteRibaltoneScelta.id,
        operation: BatchOperationTypes.UPDATE,
        entityPath: BaseUrls.get(BaseUrlType.Configurazione) + "/" + ENTITIES_STRUCTURE.configurazione.parametroaziende.path,
        entityBody: nuovaFonteRibaltoneScelta,
      } as BatchOperation);
      batchOperations.push({
        id: vecchiaFonteRibaltone.id,
        operation: BatchOperationTypes.UPDATE,
        entityPath: BaseUrls.get(BaseUrlType.Configurazione) + "/" + ENTITIES_STRUCTURE.configurazione.parametroaziende.path,
        entityBody: vecchiaFonteRibaltone,
      } as BatchOperation);
    }

    console.log("request batch: ", batchOperations);
    return batchOperations;
  }

  public onRowExpand(e: any) {
    this.idAziendaExpanded = e.data.id;
  }
}
