import { UtenteService } from "./../services/utente.service";
import { Component, OnInit } from "@angular/core";
import { ApplicazioniService } from "src/app/services/applicazioni.service";
import { JwtLoginService, UtenteUtilities } from "@bds/jwt-login";
import {
  Azienda,
  BaseUrls,
  BaseUrlType,
  ENTITIES_STRUCTURE,
  Persona,
  PersonaService,
  Ruolo,
  Utente,
} from "@bds/internauta-model";
import { GestioneRuoliService } from "./gestione-ruoli.service";
import { RuoloService } from "./ruoli.service";
import { combineLatestWith, filter, first, Subscription } from "rxjs";
import {
  BatchOperation,
  BatchOperationTypes,
  FILTER_TYPES,
  FilterDefinition,
  FiltersAndSorts,
  NextSdrEntity,
  PagingConf,
  SORT_MODES,
  SortDefinition,
} from "@bds/next-sdr";
import { ColonnaBds } from "@bds/common-tools";
import { DatePipe } from "@angular/common";
import { buildLazyEventFiltersAndSorts } from "@bds/primeng-plugin";
import { CheckboxChangeEvent } from "primeng/checkbox";
import { MessageService } from "primeng/api";

export interface UtenteExtended extends Utente {
  roles: string[];
  rolesStateMap: any;
}
export interface PersonaExtended extends Persona {
  roles: string[];
  rolesStateSummaryMap: any;
  utenteList: UtenteExtended[];
  idAziende: number[];
  aziende: Azienda[];
}
export interface ValueAndLabelObj {
  value: number[];
  label: string;
}

@Component({
  selector: "gestione-ruoli",
  templateUrl: "./gestione-ruoli.component.html",
  styleUrls: ["./gestione-ruoli.component.scss"],
  standalone: false,
})
export class GestioneRuoliComponent implements OnInit {
  public lockedPersone: PersonaExtended[] = []; // per la frozen row
  public unlockedPersone: PersonaExtended[] = [];
  public utenteUtilitiesLogin: UtenteUtilities = null;
  public ruoli: Ruolo[] = [];
  private subscriptions: Subscription[] = [];
  private pageConfNoLimit: PagingConf = {
    // TODO: paginazione standard, mettiamo in bds-libs così da usarla importandola
    conf: {
      page: 0,
      size: 999999,
    },
    mode: "PAGE",
  };

  public idPersonaLoggeduser: number;
  public loggedUserIdAziende: number[] = [];
  public loggedUserRolesSummaryManager: any = {};
  public loggedUserRolesAziendaManager: any = {};
  public aziendeFiltrabili: ValueAndLabelObj[] = [];
  public loading: boolean = false;
  private cols: ColonnaBds[] = [];
  public nomiRuoliCheDannoPoteri: string[] = []; // Ruoli che danno poteri di gestione, li voglio sapere perché l'utente loggato non deve poterseli togliere a se stesso

  constructor(
    private applicazioniService: ApplicazioniService,
    private loginService: JwtLoginService,
    private ruoloService: RuoloService,
    private gestioneRuoliService: GestioneRuoliService,
    private datepipe: DatePipe,
    private utenteService: UtenteService,
    private personaService: PersonaService,
    private messageService: MessageService
  ) {
    this.applicazioniService.appNameSelection("Baborg - Gestione ruoli");
  }

  ngOnInit() {
    const loggeduser$ = this.loginService.loggedUser$.pipe(
      filter((user) => user !== null && user !== undefined),
      first()
    );
    const ruoli$ = this.getObserbalePerRuoli();

    this.subscriptions.push(
      loggeduser$.pipe(combineLatestWith(ruoli$)).subscribe(([utenteUtilities, ruoli]) => {
        this.utenteUtilitiesLogin = utenteUtilities;
        this.idPersonaLoggeduser = this.utenteUtilitiesLogin.getUtente().idPersona.id;
        this.ruoli = ruoli.results;
        console.log("this.utenteUtilitiesLogin", this.utenteUtilitiesLogin);
        console.log("this.ruoli", this.ruoli);
        this.calcColumn();
        this.calcAziendeFiltrabili();
        this.calcLoggedUserManager();
        this.loadData();
        this.nomiRuoliCheDannoPoteri = this.ruoli.filter((r) => r.ruoliGestibili?.length > 0).map((r) => r.nomeBreve);
      })
    );
  }

  public loadData(event?) {
    this.loading = true;
    const filtroAziendaGiaInserito = !!event?.filters.idAziende?.value;
    const lazyFiltersAndSorts: FiltersAndSorts = buildLazyEventFiltersAndSorts(event, this.cols, this.datepipe);
    console.log("event", event);
    this.subscriptions.push(
      this.gestioneRuoliService
        .getData(null, this.buildStaticFiltersAndSorts(filtroAziendaGiaInserito), lazyFiltersAndSorts)
        .subscribe((data) => {
          const persone = data.results as PersonaExtended[];
          this.setCustomProperties(persone);
          this.unlockedPersone = persone;
          this.loading = false;
        })
    );
  }

  private buildStaticFiltersAndSorts(filtroAziendaGiaInserito: boolean): FiltersAndSorts {
    // Burdi Antonella
    const filterAndSorts: FiltersAndSorts = new FiltersAndSorts();
    if (!filtroAziendaGiaInserito) {
      this.loggedUserIdAziende.forEach((a) => {
        filterAndSorts.addFilter(new FilterDefinition("idAziende", FILTER_TYPES.not_string.equals, a));
      });
    }
    return filterAndSorts;
  }

  private calcColumn() {
    this.cols = [
      {
        field: "idAziende",
        filterField: "idAziende",
        fieldType: "object",
        filterMatchMode: FILTER_TYPES.not_string.equals,
        useFilterMatchMode: true,
      } as ColonnaBds,
      {
        field: "descrizione",
        filterField: "descToSearch",
        fieldType: "string",
        filterMatchMode: FILTER_TYPES.string.containsIgnoreCase,
        useFilterMatchMode: true,
      } as ColonnaBds,
    ];
    /* this.ruoli.forEach((ruolo) => {
      this.cols.push({
        field: ruolo.nomeBreve,
        filterField: "bitRuoli",
        fieldType: "string",
        filterMatchMode: FILTER_TYPES.string.equals,
        useFilterMatchMode: true,
      } as ColonnaBds);
    }); */
  }

  /**
   * Ciclo le persone che mi sono arrivate e setto le proprietà custom che mi servono per la gestione dei ruoli
   * in paritoclare mi creo delle mappe che sono facilmente spendibili nel html
   * @param persone
   */
  private setCustomProperties(persone: PersonaExtended[]) {
    persone.forEach((persona) => {
      // Mi tengo solo gli utenti di aziende a cui appartiene anche l'utente loggato. Non voglio dare all'utnte loggato info fuori dalle sue aziende
      persona.utenteList = persona.utenteList.filter((u) => this.loggedUserIdAziende.includes(u.idAzienda.id));

      // Se la persona non ha ruoli super aziendali metto array vuoto
      if (!persona.roles) persona.roles = [];

      // Riempio array con tutte le aziende della persona
      persona.aziende = persona.utenteList.map((u) => u.idAzienda);

      // Setto la mappa dei ruoli di ogni utente, se non ha ruoli metto array vuoto nel campo roles
      persona.utenteList.forEach((utente) => {
        if (!utente.roles) utente.roles = [];
        utente.rolesStateMap = utente.roles.reduce((acc, val) => {
          acc[val] = true;
          return acc;
        }, {});
      });

      // Ora metto i ruoli persona. Ci sono gli interaziendali e gli aziendali. GLi aziendali li metto "indeterminate" se sono presenti su almeno una azineda ma non su tutte
      // Esempio di rolesStateSummaryMap: { "SD": true, "AS": "indeterminate", "CA": true }
      // intanto i ruoli internaaziendali li metto a true
      persona.rolesStateSummaryMap = persona.roles.reduce((acc, val) => {
        acc[val] = true;
        return acc;
      }, {});
      // Ora metto i ruoli aziendali, devo capire se lo stato è false, indeterminate o true.
      // Se c'è almeno un ruolo attivo in una azienda allora è indeterminate, se sono tutti attivi allora è true, altrimenti è false
      for (let ruolo of this.ruoli) {
        if (!ruolo.superAziendale) {
          // Se nessun utente ha questo ruolo
          if (!persona.utenteList.some((u) => u.roles.includes(ruolo.nomeBreve))) {
            persona.rolesStateSummaryMap[ruolo.nomeBreve] = false;
          }
          // Se tutti gli utenti hanno questo ruolo
          else if (persona.utenteList.every((u) => u.roles.includes(ruolo.nomeBreve))) {
            persona.rolesStateSummaryMap[ruolo.nomeBreve] = true;
          }
          // Caso ultimo, allora è indeterminate
          else {
            persona.rolesStateSummaryMap[ruolo.nomeBreve] = "indeterminate";
          }
        }
      }
    });
  }

  private getObserbalePerRuoli() {
    const filterAndSorts = new FiltersAndSorts();
    filterAndSorts.addFilter(new FilterDefinition("inGestioneRuoli", FILTER_TYPES.not_string.equals, true));
    filterAndSorts.addSort(new SortDefinition("ordineInterfaccia", SORT_MODES.asc));
    filterAndSorts.addSort(new SortDefinition("superAziendale", SORT_MODES.desc));
    filterAndSorts.addSort(new SortDefinition("mascheraBit", SORT_MODES.asc));
    return this.ruoloService.getData(null, filterAndSorts, null, this.pageConfNoLimit);
  }

  private calcAziendeFiltrabili() {
    this.aziendeFiltrabili = [];

    this.aziendeFiltrabili = this.utenteUtilitiesLogin.getUtente().aziendeAttive.map((azienda: Azienda) => {
      return { value: [azienda.id], label: azienda.nome } as ValueAndLabelObj;
    });
  }

  /**
   * Questa funzione si occupa di calcolare i ruoli gestibili dall'utente loggato.
   * In particolare, calcola due oggetti:
   * - loggedUserRolesSummaryManager: un oggetto che contiene i ruoli gestibili dall'utente loggato, indipendentemente dall'azienda
   * - loggedUserRolesAziendaManager: un oggetto che contiene i ruoli gestibili dall'utente loggato per ogni azienda
   * Questi due oggetti sono facilmente spendibili nel html
   */
  private calcLoggedUserManager() {
    // Esempio di loggedUserRolesSummaryManager: { "SD": true, "AS": true, "CI": true }
    const ruoliInteraziendaliUtneteLoggato = this.ruoli.filter(
      (r) => r.superAziendale && this.utenteUtilitiesLogin.getUtente().mappaRuoli["GENERALE"].some((rr) => rr.id === r.id)
    );
    const ruoliGestibiliSuTutteAziendeUtenteLoggato = ruoliInteraziendaliUtneteLoggato.flatMap((r) => r.ruoliGestibili ?? []);
    const ruoliPresentiInAlmenoUnaAziendaUtenteLoggato = new Set<string>();

    // Esempio di loggedUserRolesAziendaManager: { 1: { "CA": true, "AM": true }, 2: { "CA": true, "AM": true }, 3: { "CA": true, "AM": true } }
    for (const azienda of this.utenteUtilitiesLogin.getUtente().aziendeAttive) {
      this.loggedUserIdAziende.push(azienda.id);
      const ruoliAzienda = this.utenteUtilitiesLogin.getUtente().ruoliUtentiPersona[azienda.codice]["GENERALE"];
      const ruoliGestibiliInAzienda = new Set(
        this.ruoli.filter((r) => ruoliAzienda.includes(r.nomeBreve)).flatMap((r) => r.ruoliGestibili ?? [])
      );
      ruoliGestibiliInAzienda.forEach((r) => ruoliPresentiInAlmenoUnaAziendaUtenteLoggato.add(r));
      this.loggedUserRolesAziendaManager[azienda.id] = [...ruoliGestibiliInAzienda].reduce((acc, val) => {
        acc[val] = true;
        return acc;
      }, {});
      // Devo però aggiungere anche i ruoli gestibili grazie ai ruoli super aziendali dell'utente loggato
      this.loggedUserRolesAziendaManager[azienda.id] = [...ruoliGestibiliSuTutteAziendeUtenteLoggato].reduce((acc, val) => {
        acc[val] = true;
        return acc;
      }, this.loggedUserRolesAziendaManager[azienda.id]);
    }

    this.loggedUserRolesSummaryManager = [...ruoliPresentiInAlmenoUnaAziendaUtenteLoggato].reduce((acc, val) => {
      acc[val] = true;
      return acc;
    }, {});
    // Aggiungo anche ai RolesSummaryManager i ruoli super aziendali
    ruoliGestibiliSuTutteAziendeUtenteLoggato.forEach((ruolo) => {
      this.loggedUserRolesSummaryManager[ruolo] = true;
    });
  }

  // Funzione usata dal frontend per filtrare i ruoli non superaziendali
  get ruoliAziendali() {
    return this.ruoli?.filter((r) => !r.superAziendale) || [];
  }

  // Gestisce il cambio di stato del checkbox nella riga principale
  public toggleRuoloInRiga(persona: PersonaExtended, ruolo: Ruolo, event: CheckboxChangeEvent) {
    this.loading = true;
    if (ruolo.superAziendale) {
      persona.bitRuoli = event.checked ? persona.bitRuoli | ruolo.mascheraBit : persona.bitRuoli & ~ruolo.mascheraBit;
      const personaToUpdate = {
        id: persona.id,
        bitRuoli: persona.bitRuoli,
        version: persona.version,
      } as Persona;
      this.subscriptions.push(
        this.personaService.patchHttpCall(personaToUpdate, persona.id).subscribe((data) => {
          console.log("data", data);
          // Aggiorno la mappa dei ruoli della persona
          if (event.checked) {
            persona.roles.push(ruolo.nomeBreve);
          } else {
            persona.roles = persona.roles.filter((r) => r !== ruolo.nomeBreve);
          }
          persona.rolesStateSummaryMap[ruolo.nomeBreve] = event.checked;
          persona.version = data.version;
          this.loading = false;

          this.messageService.add({
            severity: "success",
            summary: "Successo",
            detail: `Ruolo ${ruolo.nomeBreve} ${event.checked ? "aggiunto" : "rimosso"} per ${persona.descrizione}`,
          });
        })
      );
    } else {
      // Caso in cui sto modificando un ruolo aziendale, ma lo sto facendo per tutte le aziende dell'utente che posso modificare
      // In questo caso non mi interessa molto il valore di checked. Bensì mi interessa capire se il ruolo è già presente su tutte le aziende
      // Se è presente su tutte le aziende allora lo tolgo, altrimenti lo metto dove posso
      const batchOperations: BatchOperation[] = [];
      const ruoloAlreadyFilled = this.isRuoloFilledBasedOnLoggedUserRolesAziendaManager(persona, ruolo);
      if (ruoloAlreadyFilled) {
        // Allora tolgo il ruolo sulle aziende su cui ho diritto
        persona.utenteList.forEach((ua) => {
          if (
            this.loggedUserIdAziende.includes(ua.idAzienda.id) &&
            this.loggedUserRolesAziendaManager[ua.idAzienda.id][ruolo.nomeBreve] &&
            ua.roles.includes(ruolo.nomeBreve)
          ) {
            ua.bitRuoli = ua.bitRuoli & ~ruolo.mascheraBit;
            const utenteToUpdate = {
              id: ua.id,
              bitRuoli: ua.bitRuoli,
              version: ua.version,
            } as Utente;
            batchOperations.push({
              operation: BatchOperationTypes.UPDATE,
              entityPath: BaseUrls.get(BaseUrlType.Baborg) + "/" + ENTITIES_STRUCTURE.baborg.utente.path,
              id: utenteToUpdate.id,
              entityBody: utenteToUpdate as NextSdrEntity,
            } as BatchOperation);
          }
        });
      } else {
        // Allora metto il ruolo sulle aziende su cui ho diritto (se non c'è già)
        persona.utenteList.forEach((ua) => {
          if (
            this.loggedUserIdAziende.includes(ua.idAzienda.id) &&
            this.loggedUserRolesAziendaManager[ua.idAzienda.id][ruolo.nomeBreve] &&
            !ua.roles.includes(ruolo.nomeBreve)
          ) {
            ua.bitRuoli = ua.bitRuoli | ruolo.mascheraBit;
            const utenteToUpdate = {
              id: ua.id,
              bitRuoli: ua.bitRuoli,
              version: ua.version,
            } as Utente;
            batchOperations.push({
              operation: BatchOperationTypes.UPDATE,
              entityPath: BaseUrls.get(BaseUrlType.Baborg) + "/" + ENTITIES_STRUCTURE.baborg.utente.path,
              id: utenteToUpdate.id,
              entityBody: utenteToUpdate as NextSdrEntity,
            } as BatchOperation);
          }
        });
      }
      this.subscriptions.push(
        this.utenteService.batchHttpCall(batchOperations).subscribe((data: BatchOperation[]) => {
          const nomiAziendeToccate = [];
          persona.utenteList.forEach((utente) => {
            if (
              this.loggedUserIdAziende.includes(utente.idAzienda.id) &&
              this.loggedUserRolesAziendaManager[utente.idAzienda.id][ruolo.nomeBreve] &&
              ((ruoloAlreadyFilled && utente.roles.includes(ruolo.nomeBreve)) ||
                (!ruoloAlreadyFilled && !utente.roles.includes(ruolo.nomeBreve)))
            ) {
              nomiAziendeToccate.push(utente.idAzienda.nome);
              // Aggiorno la mappa dei ruoli
              if (ruoloAlreadyFilled) {
                utente.roles = utente.roles.filter((r) => r !== ruolo.nomeBreve);
                utente.rolesStateMap[ruolo.nomeBreve] = false;
              } else if (!utente.roles.includes(ruolo.nomeBreve)) {
                utente.roles.push(ruolo.nomeBreve);
                utente.rolesStateMap[ruolo.nomeBreve] = true;
              }
              utente.version = (data.find((bo) => (bo.entityBody as any).id === utente.id).entityBody as Utente).version;
              // Aggiorno la mappa dei ruoli della persona
              persona.rolesStateSummaryMap[ruolo.nomeBreve] = this.getSummaryValueBasedOnAziendaValues(persona, ruolo);
            }
          });
          this.loading = false;
          this.messageService.add({
            severity: "success",
            summary: "Successo",
            detail: `Ruolo ${ruolo.nomeBreve} ${!ruoloAlreadyFilled ? "aggiunto" : "rimosso"} per ${
              persona.descrizione
            } in ${nomiAziendeToccate.join(", ")}`,
          });
        })
      );
    }
  }

  // Gestisce il cambio di stato del checkbox nell'espansione
  public onRuoloAziendaleChange(persona: PersonaExtended, utente: UtenteExtended, ruolo: Ruolo, event: CheckboxChangeEvent) {
    this.loading = true;
    utente.bitRuoli = event.checked ? utente.bitRuoli | ruolo.mascheraBit : utente.bitRuoli & ~ruolo.mascheraBit;
    const utenteToUpdate = {
      id: utente.id,
      bitRuoli: utente.bitRuoli,
      version: utente.version,
    } as Utente;
    this.subscriptions.push(
      this.utenteService.patchHttpCall(utenteToUpdate, utente.id).subscribe((data) => {
        console.log("data", data);
        // Aggiorno la mappa dei ruoli
        if (event.checked) {
          utente.roles.push(ruolo.nomeBreve);
        } else {
          utente.roles = utente.roles.filter((r) => r !== ruolo.nomeBreve);
        }
        utente.rolesStateMap[ruolo.nomeBreve] = event.checked;
        utente.version = data.version;
        // Aggiorno la mappa dei ruoli della persona
        persona.rolesStateSummaryMap[ruolo.nomeBreve] = this.getSummaryValueBasedOnAziendaValues(persona, ruolo);
        this.loading = false;
        this.messageService.add({
          severity: "success",
          summary: "Successo",
          detail: `Ruolo ${ruolo.nomeBreve} ${event.checked ? "aggiunto" : "rimosso"} per ${persona.descrizione} in ${
            utente.idAzienda.nome
          }`,
        });
      })
    );
  }

  private getSummaryValueBasedOnAziendaValues(persona: PersonaExtended, ruolo: Ruolo): boolean | "indeterminate" {
    const utenti = persona.utenteList;
    if (utenti.every((u) => u.roles.includes(ruolo.nomeBreve))) return true;
    if (utenti.some((u) => u.roles.includes(ruolo.nomeBreve))) return "indeterminate";
    return false;
  }

  private isRuoloFilledBasedOnLoggedUserRolesAziendaManager(persona: PersonaExtended, ruolo: Ruolo): boolean {
    const utenti = persona.utenteList.filter(
      (u) =>
        this.loggedUserIdAziende.includes(u.idAzienda.id) && this.loggedUserRolesAziendaManager[u.idAzienda.id][ruolo.nomeBreve]
    );
    if (utenti.every((u) => u.roles.includes(ruolo.nomeBreve))) return true;
    return false;
  }

  // Gestisce il lock della riga, questa verrà possizionata in alto nella tabella
  public toggleLock(data: PersonaExtended, frozen: boolean, index: number) {
    if (frozen) {
      this.lockedPersone = this.lockedPersone.filter((c, i) => i !== index);
      this.unlockedPersone.push(data);
    } else {
      this.unlockedPersone = this.unlockedPersone.filter((c, i) => i !== index);
      this.lockedPersone.push(data);
    }

    this.unlockedPersone.sort((val1, val2) => {
      return val1.id < val2.id ? -1 : 1;
    });
  }
}
