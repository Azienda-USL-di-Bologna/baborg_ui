import { OnDestroy, ViewChild } from "@angular/core";
import { Component, OnInit } from "@angular/core";
import {
  Azienda,
  EntitaStoredProcedure,
  ENTITIES_STRUCTURE,
  PermessoEntitaStoredProcedure,
  PermessoStoredProcedure,
  StoricoRelazione,
  StoricoRelazioneService,
  Struttura,
  StrutturaService,
} from "@bds/internauta-model";
import { Abilitazione, OggettoneOperation, OggettonePermessiEntitaGenerator } from "@bds/common-tools";
import { FilterDefinition, FiltersAndSorts, FILTER_TYPES, PagingConf } from "@bds/next-sdr";
import { ConfirmationService, ConfirmEventType, MessageService } from "primeng/api";
import { Listbox } from "primeng/listbox";
import { Subscription } from "rxjs";
import { UfficiService } from "src/app/uffici/uffici.service";
import { GestoriPermessiBlackboxService } from "src/app/services/gestione-permessi-blackbox.service";
import { APPLICATION } from "src/environments/app-constants";
import { JwtLoginService, UtenteUtilities } from "@bds/jwt-login";
import { DataOrganigrammaMode } from "@bds/common-components";

@Component({
  selector: "strutture-ufficio",
  templateUrl: "./strutture-ufficio.component.html",
  styleUrls: ["./strutture-ufficio.component.scss"],
  standalone: false,
})
export class StruttureUfficioComponent implements OnInit, OnDestroy {
  public azienda: Azienda;
  public aziendaLogin: Azienda;
  private subscriptions: Subscription[] = [];
  public dataOrganigrammaMode = DataOrganigrammaMode.NOW;

  //public roles: string[] = ["R"];
  public idStructuresFilteredByRoleArray: number[] = [];
  public deleteNome: string;

  public permessiUfficio: PermessoEntitaStoredProcedure[] = [];
  public permessoUfficio: PermessoEntitaStoredProcedure;

  public strutturaPermessoSelezionata: Struttura;
  public filteredStrutturePerRuolo: Struttura[];
  private loggedUtenteUtilities: UtenteUtilities;
  //public predicatiUtente: string[];
  public abilitazioni: Abilitazione[] = [
    Abilitazione.RESPONSABILE_UTENTE_STRUTTURA,
    Abilitazione.APPARTENENTE_A_POOL_DI_SEGRETERIA,
  ];

  constructor(
    private ufficiService: UfficiService,
    private strutturaService: StrutturaService,
    private permissionManagerService: GestoriPermessiBlackboxService,
    private messageService: MessageService,
    private confirmationService: ConfirmationService,
    private storicoRelazioneService: StoricoRelazioneService,
    private loginService: JwtLoginService
  ) {
    this.subscriptions.push(
      this.loginService.loggedUser$.subscribe((utenteUtilities: UtenteUtilities) => {
        this.loggedUtenteUtilities = utenteUtilities;
        this.aziendaLogin = utenteUtilities.getUtente().aziendaLogin;
        //this.predicatiUtente = utenteUtilities.getFluxPermissionByAzienda(this.aziendaLogin.codice);
      })
    );
  }

  public test(permesso) {
    if (permesso.categorie[0].permessi[0].propaga_soggetto) {
      return permesso.categorie[0].permessi[0].propaga_soggetto;
    } else {
      return false;
    }
  }

  ngOnInit() {
    this.subscriptions.push(
      this.ufficiService.aziendaEvent.subscribe((azienda: Azienda) => {
        this.azienda = azienda;
      })
    );
    this.subscriptions.push(
      this.ufficiService.ufficioSelezionatoEvent.subscribe((ufficio: Struttura) => {
        // Non salvo l'ufficio passato perché uso this.ufficiService.ufficioSelected che è pubblico.
        if (this.ufficiService.ufficioSelected) {
          this.loadStruttureUfficio();
          // this.storicoRelazioneService.getData(
          //   ENTITIES_STRUCTURE.baborg.storicorelazione.standardProjections.StoricoRelazioneWithIdStrutturaFiglia,
          //   this.buildInitialFilterAndSorts(),
          //   null,
          //   this.buildPageConfig())
          //   .subscribe(
          //     res => {
          //       this.filteredStrutturePerRuolo = this.trasformValuesAfterSearch(res.results);
          //       this.filteredStrutturePerRuolo.forEach(struttura => this.idStructuresFilteredByRoleArray.push(struttura.id))
          //       console.log("strutture filtrate", this.idStructuresFilteredByRoleArray)
          //     }
          //   );
        }
      })
    );
    console.log("onInit");
    this.strutturaPermessoSelezionata = null;
  }

  ngOnDestroy() {
    this.subscriptions.forEach((s) => s.unsubscribe());
    this.subscriptions = [];
  }

  private loadStruttureUfficio(): void {
    const projection = ENTITIES_STRUCTURE.baborg.struttura.customProjections.UfficioWithStruttureConnesseCustom;
    const filtersAndSorts: FiltersAndSorts = new FiltersAndSorts();

    filtersAndSorts.addFilter(new FilterDefinition("id", FILTER_TYPES.not_string.equals, this.ufficiService.ufficioSelected.id));
    // filtersAndSorts.addFilter(new FilterDefinition("attiva", FILTER_TYPES.not_string.equals, true));
    this.strutturaService.getData(projection, filtersAndSorts, null, null).subscribe(
      (res) => {
        console.log("res getData", res);
        this.permessiUfficio = [];
        if (res && res["results"] && res["results"][0]["permessiUfficio"]) {
          this.permessiUfficio = res["results"][0]["permessiUfficio"] as PermessoEntitaStoredProcedure[];
          this.permessiUfficio.sort((a, b) =>
            a.soggetto.descrizione > b.soggetto.descrizione ? 1 : b.soggetto.descrizione > a.soggetto.descrizione ? -1 : 0
          );
        }
      },
      (err) => {
        this.messageService.add({
          key: "t-permessi",
          severity: "error",
          summary: "Errore Struttura",
          detail: "Errore nel caricamento delle strutture",
        });
      }
    );
  }

  public updatePermessoUfficio(permesso) {
    this.confirmationService.confirm({
      message:
        "Sei sicuro di voler aggiornare la propagazione per <b>" +
        permesso.soggetto.descrizione.substring(0, permesso.soggetto.descrizione.lastIndexOf(" ")) +
        "</b>?",
      accept: () => {
        this.permissionManagerService.managePermissionsAdvanced(this.permessiUfficio).subscribe(
          (res) => {
            this.messageService.add({
              key: "t-permessi",
              severity: "success",
              summary: "Struttura Propagazione",
              detail: "Propagazione salvata correttamente",
            });
            this.loadStruttureUfficio();
          },
          (err) => {
            this.messageService.add({
              key: "t-permessi",
              severity: "error",
              summary: "Struttura Propagazione",
              detail: "Errore nel salvataggio della propagazione",
            });
          }
        );
      },
      reject: (type) => {
        switch (type) {
          case ConfirmEventType.REJECT:
            this.loadStruttureUfficio();
            break;
          case ConfirmEventType.CANCEL:
            //this.messageService.add({key: "t-permessi", severity:'warn', summary:'Annulla', detail:'Hai cancellato'});
            this.loadStruttureUfficio();
            break;
        }
      },
    });
  }

  public addPermessoUfficio(event) {
    if (this.permessiUfficio?.findIndex((u) => u.soggetto.id_provenienza === event.id) >= 0) {
      this.messageService.add({
        key: "t-utenti-uficio",
        severity: "warn",
        summary: "Struttura Presente",
        detail: "La struttura selezionato è già presente",
      });
      this.strutturaPermessoSelezionata = null;
    } else {
      this.confirmationService.confirm({
        message: "Sei sicuro di voler aggiungere <b>" + event.nome + "</b>?",
        accept: () => {
          const propaga: boolean = true;
          console.log("setPermesso", event);
          const strutturaSoggetto: Struttura = event as Struttura;
          const soggetto: EntitaStoredProcedure = new EntitaStoredProcedure();
          soggetto.id_provenienza = strutturaSoggetto.id;
          soggetto.schema = "baborg";
          soggetto.table = "strutture";
          const oggetto: EntitaStoredProcedure = new EntitaStoredProcedure();
          oggetto.id_provenienza = this.ufficiService.ufficioSelected.id;
          oggetto.schema = "baborg";
          oggetto.table = "strutture";
          const opg: OggettonePermessiEntitaGenerator = new OggettonePermessiEntitaGenerator(null);
          const permesso: PermessoStoredProcedure = opg.buildPermesso(
            "CONNESSO",
            propaga,
            false,
            false,
            APPLICATION.toUpperCase(),
            null,
            null,
            null
          );
          opg.managePermessoOggettone(soggetto, oggetto, "BABORG", "UFFICIO", [permesso], OggettoneOperation.ADD);
          this.permissionManagerService.managePermissionsAdvanced(opg.getPermessiEntita(), opg.getPermessiEntita()).subscribe(
            (res) => {
              this.loadStruttureUfficio();
              this.messageService.add({
                key: "t-permessi",
                severity: "success",
                summary: "Struttura Inserimento",
                detail: "Struttura assegnata correttamente",
              });
              // uso questo trucco perché altrimenti il campo non si svuota
              this.strutturaPermessoSelezionata = null;
              setTimeout(() => {
                this.strutturaPermessoSelezionata = undefined;
              }, 0);
            },
            (err) => {
              this.messageService.add({
                key: "t-permessi",
                severity: "error",
                summary: "Errore Inserimento Struttura",
                detail: "Errore nell'assegnazione della struttura",
              });
            }
          );
          setTimeout(() => {
            this.loadStruttureUfficio;
          }, 0);
        },
      });
    }
  }

  public removePermesso(permesso: PermessoEntitaStoredProcedure) {
    this.confirmationService.confirm({
      message:
        "Sei sicuro di voler rimuovere la struttura <b>" +
        permesso.soggetto.descrizione.substring(0, permesso.soggetto.descrizione.lastIndexOf(" ")) +
        "</b>?",
      accept: () => {
        console.log("permesso", permesso);
        const permessiAttuali: PermessoEntitaStoredProcedure[] = this.permessiUfficio;
        let permessoCopia: PermessoEntitaStoredProcedure[] = [];
        permessoCopia.push(permesso);
        // permessiAttuali = Object.assign(permessiAttuali, this.permessiUfficio);
        // Object.assign(permessoCopia, permesso);
        // this.permessiUfficio = null;
        const opg: OggettonePermessiEntitaGenerator = new OggettonePermessiEntitaGenerator(permessoCopia);
        opg.managePermessoOggettone(
          permessoCopia[0].soggetto,
          permessoCopia[0].oggetto,
          permessoCopia[0].categorie[0].ambito,
          permessoCopia[0].categorie[0].tipo,
          permessoCopia[0].categorie[0].permessi,
          OggettoneOperation.REMOVE
        );
        this.subscriptions.push(
          this.permissionManagerService.managePermissionsAdvanced(opg.getPermessiEntita()).subscribe(
            (res) => {
              this.loadStruttureUfficio();
              this.messageService.add({
                key: "t-permessi",
                severity: "success",
                summary: "Struttura Rimozione",
                detail: "Struttura rimossa correttamente",
              });
            },
            (err) => {
              this.loadStruttureUfficio();
              this.messageService.add({
                key: "t-permessi",
                severity: "error",
                summary: "Errore Rimozione Struttura",
                detail: "Errore nella rimozione della struttura",
              });
            }
          )
        );
      },
    });
  }

  public clearFilter(event) {
    this.resetMethod("cancella");
  }
  // Questo serve a resettare il filtro della listbox quando viene aggiunto una struttura
  @ViewChild("struttureConnesseList") struttureConnesseListComponent: Listbox;

  public resetMethod(nomeStruttura: string) {
    if (nomeStruttura === "cancella") {
      this.struttureConnesseListComponent.filterValue = "";
    } else {
      this.struttureConnesseListComponent.filterValue = nomeStruttura;
    }
  }

  public hasUserThePermission(idStrutturaConnessa: number): boolean {
    // console.log("la struttrura è questa!", idStrutturaConnessa)
    // console.log("l'array è", this.ufficiService.idStructuresFilteredByRoleArray )
    if (
      this.ufficiService.idStructuresFilteredByRoleArray &&
      this.ufficiService.idStructuresFilteredByRoleArray.find((a) => a == idStrutturaConnessa)
    ) {
      return true;
    } else {
      return false;
    }
  }
}
