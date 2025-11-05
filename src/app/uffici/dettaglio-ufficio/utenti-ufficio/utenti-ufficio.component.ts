import { DatePipe } from "@angular/common";
import { Component, OnInit } from "@angular/core";
import {
  AfferenzaStruttura,
  Azienda,
  ENTITIES_STRUCTURE,
  Struttura,
  Utente,
  UtenteStruttura,
  UtenteStrutturaService,
  AfferenzaStrutturaService,
} from "@bds/internauta-model";
import { buildLazyEventFiltersAndSorts } from "@bds/primeng-plugin";
import { FilterDefinition, FiltersAndSorts, FILTER_TYPES, PagingConf, SortDefinition, SORT_MODES } from "@bds/next-sdr";
import { ConfirmationService, LazyLoadEvent, MessageService } from "primeng/api";
import { Subscription } from "rxjs";
import { UfficiService } from "src/app/uffici/uffici.service";
import { DataOrganigrammaMode } from "@bds/common-components";

@Component({
  selector: "utenti-ufficio",
  templateUrl: "./utenti-ufficio.component.html",
  styleUrls: ["./utenti-ufficio.component.scss"],
  standalone: false,
})
export class UtentiUfficioComponent implements OnInit {
  public cols: any[];
  public utentiUfficio: UtenteStruttura[];
  public afferenze: AfferenzaStruttura[];
  public afferenzaUfficio: AfferenzaStruttura;
  public afferenzeNonUfficio: AfferenzaStruttura[];
  public additionalFilterComboUtenti: FilterDefinition[];
  public totalRecords: number;
  public loadingUsers: boolean = false;
  public displayDialog = false;
  public aziendaSelezionata: Azienda;
  public utenteSelezionatoCombo: UtenteStruttura;
  private subscriptions: Subscription[] = [];
  private initialFiltersAndSorts: FiltersAndSorts = new FiltersAndSorts();
  private lazyLoadFiltersAndSorts: FiltersAndSorts = new FiltersAndSorts();
  public dataOrganigrammaMode = DataOrganigrammaMode.NOW;

  constructor(
    private utenteStrutturaService: UtenteStrutturaService,
    private ufficiService: UfficiService,
    private afferenzaStrutturaService: AfferenzaStrutturaService,
    private messageService: MessageService,
    private confirmationService: ConfirmationService,
    private datepipe: DatePipe
  ) {}

  ngOnInit() {
    this.utenteSelezionatoCombo = null;
    this.cols = [
      {
        field: "idUtente.idPersona.cognome",
        header: "Cognome",
        filterMatchMode: FILTER_TYPES.string.containsIgnoreCase,
        class: "column-class-cognome",
      },
      {
        field: "idUtente.idPersona.nome",
        header: "Nome",
        filterMatchMode: FILTER_TYPES.string.containsIgnoreCase,
        class: "column-class-nome",
      },
      {
        field: "idUtente.idPersona.codiceFiscale",
        header: "Codice Fiscale",
        filterMatchMode: FILTER_TYPES.string.containsIgnoreCase,
        class: "column-class-cf",
      },
      {
        field: "idStrutturaVeicolante.nome",
        header: "Struttura",
        class: "column-class-struttura",
      },
      /* { field: "", header: "Ruolo" } */
    ];
    this.subscriptions.push(
      this.ufficiService.aziendaEvent.subscribe((azienda) => {
        this.aziendaSelezionata = azienda;
      })
    );
    this.subscriptions.push(
      this.ufficiService.ufficioSelezionatoEvent.subscribe((ufficioSelezionato) => {
        if (ufficioSelezionato) {
          this.loadLazy(null);
        }
      })
    );
    setTimeout(() => {
      this.subscriptions.push(
        this.afferenzaStrutturaService.getData().subscribe((res) => {
          this.afferenze = res.results;
          this.afferenzaUfficio = this.afferenze.filter((aff) => aff.codice === "UFFICIO")[0];
          this.afferenzeNonUfficio = this.afferenze.filter((aff) => aff.codice !== "UFFICIO");
          this.additionalFilterComboUtenti = this.afferenzeNonUfficio.map(
            (aff) => new FilterDefinition("idAfferenzaStruttura.id", FILTER_TYPES.not_string.equals, aff.id)
          );
        })
      );
    }, 0);
  }

  public handleEvent(nome: string, event) {
    switch (nome) {
      case "onLazyLoad":
        this.loadLazy(event);
        break;
    }
  }

  private loadLazy(event: LazyLoadEvent) {
    this.loadData(event);
  }

  private loadData(event: LazyLoadEvent) {
    this.loadingUsers = true;

    this.lazyLoadFiltersAndSorts = buildLazyEventFiltersAndSorts(event, this.cols, this.datepipe);

    if (this.ufficiService.ufficioSelected) {
      this.initialFiltersAndSorts = this.buildInitialFiltersAndSorts(); // non so se è corretto metterlo qui o forse nel set strutturaSelezionata
      const pageConfNoLimit: PagingConf = {
        conf: {
          page: 0,
          size: 999999,
        },
        mode: "PAGE",
      };
      console.log(
        "ENTITIES_STRUCTURE.baborg.utentestruttura.customProjections.UtenteStrutturaExpandedCustom",
        ENTITIES_STRUCTURE.baborg.utentestruttura.customProjections.UtenteStrutturaExpandedCustom
      );
      this.unsubscribeAll();
      this.subscriptions.push(
        this.utenteStrutturaService
          .getData(
            ENTITIES_STRUCTURE.baborg.utentestruttura.customProjections.UtenteStrutturaExpandedCustom,
            this.initialFiltersAndSorts,
            this.lazyLoadFiltersAndSorts,
            pageConfNoLimit
          )
          .subscribe((data) => {
            this.utentiUfficio = [];
            this.totalRecords = 0;
            if (data && data.results && data.page) {
              this.utentiUfficio = <UtenteStruttura[]>data.results;
              this.totalRecords = data.page.totalElements;
            }
            this.loadingUsers = false;
          })
      );
    } else {
      // se non ho nessuna struttura selezionata svuoto i dati della tabella,
      // se non lo facevo, al cambio azienda prendevo la selezione della struttura ma in tabella mi rimanevano i vecchi utenti
      this.utentiUfficio = null;
    }
  }

  private buildInitialFiltersAndSorts(): FiltersAndSorts {
    const initialFiltersAndSorts = new FiltersAndSorts();
    initialFiltersAndSorts.addFilter(
      new FilterDefinition("idStruttura.id", FILTER_TYPES.not_string.equals, this.ufficiService.ufficioSelected.id)
    );
    initialFiltersAndSorts.addFilter(new FilterDefinition("attivo", FILTER_TYPES.not_string.equals, "true"));
    initialFiltersAndSorts.addSort(new SortDefinition("idUtente.idPersona.cognome", SORT_MODES.asc));
    initialFiltersAndSorts.addSort(new SortDefinition("idUtente.idPersona.nome", SORT_MODES.asc));
    // initialFiltersAndSorts.rows = NO_LIMIT;

    return initialFiltersAndSorts;
  }

  private unsubscribeAll() {
    if (this.subscriptions && this.subscriptions.length > 0) {
      this.subscriptions.forEach((element) => {
        element.unsubscribe();
      });
      this.subscriptions = [];
    }
  }

  public showDialogToAdd() {
    this.displayDialog = true;
  }

  public aggiungiUtente(utenteStruttura: UtenteStruttura) {
    if (this.utentiUfficio.findIndex((u) => u.idUtente.idPersona.id === utenteStruttura.idUtente.idPersona.id) >= 0) {
      this.messageService.add({
        key: "t-utenti-uficio",
        severity: "warn",
        summary: "Utente Presente",
        detail: "L'utente selezionato è già presente",
      });
    } else {
      this.confirmationService.confirm({
        message: "Sei sicuro di voler aggiungere <b>" + utenteStruttura.idUtente.idPersona.descrizione + "</b>?",

        accept: () => {
          const utenteStrutturaToInsert: UtenteStruttura = new UtenteStruttura();
          utenteStrutturaToInsert.idUtente = {
            id: utenteStruttura.idUtente.id,
          } as Utente;
          utenteStrutturaToInsert.idStruttura = {
            id: this.ufficiService.ufficioSelected.id,
          } as Struttura;
          //utenteStrutturaToInsert.bitRuoli = 0;
          utenteStrutturaToInsert.idAfferenzaStruttura = {
            id: this.afferenzaUfficio.id,
          } as AfferenzaStruttura;
          utenteStrutturaToInsert.attivo = true;
          /**Gli metto null sennò di default gli metterebbe now e sarebbe spento*/
          utenteStrutturaToInsert.attivoAl = null;
          utenteStrutturaToInsert.idStrutturaVeicolante = {
            id: utenteStruttura.idStruttura.id,
          } as Struttura;
          this.utenteStrutturaService
            .postHttpCall(
              utenteStrutturaToInsert,
              ENTITIES_STRUCTURE.baborg.utentestruttura.customProjections.UtenteStrutturaExpandedCustom
            )
            .subscribe(
              (res) => {
                this.messageService.add({
                  key: "t-insert",
                  severity: "success",
                  summary: "Utente Inserimento",
                  detail: "Operazione andata a buon fine",
                });
                this.utentiUfficio.unshift(res);
                this.utenteSelezionatoCombo = null;
                setTimeout(() => {
                  this.utenteSelezionatoCombo = undefined;
                }, 0);
              },
              (error) => {
                this.messageService.add({
                  key: "t-insert",
                  severity: "error",
                  summary: "Errore Inserimento Utente",
                  detail: "Errore aggiornamento dati",
                });
              }
            );
        },
      });
    }
  }

  public rimuoviUtente(utenteStruttura: UtenteStruttura) {
    this.confirmationService.confirm({
      message: "Sei sicuro di voler eliminare utente <b>" + utenteStruttura.idUtente.idPersona.descrizione + "</b>?",
      accept: () => {
        const utenteStrutturaToUpdate = new UtenteStruttura();
        utenteStrutturaToUpdate.id = utenteStruttura.id;
        utenteStrutturaToUpdate.attivo = false;
        utenteStrutturaToUpdate.version = utenteStruttura.version;
        const now = new Date();
        if (utenteStruttura.attivoDal.toLocaleDateString() === now.toLocaleDateString()) {
          this.utenteStrutturaService.deleteHttpCall(utenteStruttura.id).subscribe({
            next: () => this.removeUtenteStrutturaFromUtentiUfficio(utenteStruttura.id),
            error: () => {
              this.messageService.add({
                key: "t-insert",
                severity: "error",
                summary: "Utente Rimozione ",
                detail: "Errore aggiornamento dati",
              });
            },
          });
        } else {
          this.utenteStrutturaService.patchHttpCall(utenteStrutturaToUpdate, utenteStruttura.id).subscribe((res) => {
            if (res) {
              this.removeUtenteStrutturaFromUtentiUfficio(utenteStruttura.id);
            }
          }),
            (error) => {
              this.messageService.add({
                key: "t-insert",
                severity: "error",
                summary: "Utente Rimozione ",
                detail: "Errore aggiornamento dati",
              });
            };
        }
      },
    });
  }

  private removeUtenteStrutturaFromUtentiUfficio(idUtenteStrutturaDeleted: number) {
    const index: number = this.utentiUfficio.findIndex((us) => us.id === idUtenteStrutturaDeleted);
    if (index >= 0) {
      this.utentiUfficio.splice(index, 1);
    }
    this.messageService.add({
      key: "t-insert",
      severity: "success",
      summary: "Utente Rimozione ",
      detail: "Operazione andata a buon fine",
    });
  }
}
