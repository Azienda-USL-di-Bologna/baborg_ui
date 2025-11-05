import { AfterViewInit, Component, OnInit } from "@angular/core";
import { ApplicazioniService } from "../services/applicazioni.service";
import { JwtLoginService, UtenteUtilities } from "@bds/jwt-login";
import { Subscription } from "rxjs";
import { Azienda, CODICI_RUOLO } from "@bds/internauta-model";
import { ActivatedRoute, Router } from "@angular/router";
import { TitolarioSharedService } from "./titolario-shared.service";

@Component({
  selector: "app-titolario-container",
  templateUrl: "./titolario-container.component.html",
  styleUrls: ["./titolario-container.component.scss"],
  standalone: false,
})
export class TitolarioContainerComponent implements OnInit, AfterViewInit {
  public selectButtonItems: SelectButtonItem[];
  public selectedButtonItem: SelectButtonItem;
  public aziendaFiltrabili: Azienda[];
  public aziendaSelezionata: Azienda;
  private subscriptions: Subscription[] = [];
  private loggedUtenteUtilities: UtenteUtilities;
  private idAziendeSceglibiliPerVisualizzaTitolario: number[] = [];
  private idAziendeSceglibiliPerComponiNuovoTitolario: number[] = [];
  public idAziendeSceglibili: number[] = [];

  constructor(
    private titolarioSharedService: TitolarioSharedService,
    private applicazioniService: ApplicazioniService,
    private loginService: JwtLoginService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    // Leggo dall'url se sono nella rotta view o build
    const sottorotta = this.route.firstChild.snapshot.url[0].path;

    this.subscriptions.push(
      this.loginService.loggedUser$.subscribe((utenteUtilities: UtenteUtilities) => {
        this.loggedUtenteUtilities = utenteUtilities;
        const aziendeAttiveUtente: Azienda[] = this.loggedUtenteUtilities.getUtente().aziendeAttive;

        // Popolo idAziendeSceglibili, cioè l'elenco di aziende su cui l'utente ha ruolo per lavorare con titolario
        aziendeAttiveUtente.forEach((azienda) => {
          this.idAziendeSceglibiliPerVisualizzaTitolario.push(azienda.id);
          if (
            this.loggedUtenteUtilities.hasRole(CODICI_RUOLO.SD) ||
            this.loggedUtenteUtilities.hasRole(CODICI_RUOLO.CA, azienda.codice) ||
            this.loggedUtenteUtilities.hasRole(CODICI_RUOLO.AG, azienda.codice)
          ) {
            this.idAziendeSceglibiliPerComponiNuovoTitolario.push(azienda.id);
          }
        });

        if (this.idAziendeSceglibiliPerVisualizzaTitolario.length === 0) {
          // Lancio eccezione, l'utnte non può vedere il titolario
          throw new Error("L'utente non ha accesso a questa sezione di BabOrg");
        }

        // Ora che ho l'utente e le aziende su cui può lavorare, leggo eventualmente l'azienda desidarata dalla rotta e imposto l'azienda

        // faccio però subito un controllo importante: se l'utente non ha il ruolo necessario, non può comporre un nuovo titolario
        if (this.idAziendeSceglibiliPerComponiNuovoTitolario.length === 0 && sottorotta === "build") {
          // Lancio eccezione, l'utente non può comporre un nuovo titolario
          throw new Error("L'utente non ha i permessi per comporre un nuovo titolario");
        }

        // L'array di riferimento dipende dalla rotta in cui mi trovo
        this.idAziendeSceglibili =
          sottorotta === "view"
            ? this.idAziendeSceglibiliPerVisualizzaTitolario
            : this.idAziendeSceglibiliPerComponiNuovoTitolario;

        const idAzienda: number = +this.route.firstChild.snapshot.params["idazienda"];
        if (!idAzienda) {
          // Non c'è l'azienda nella rotta
          if (this.idAziendeSceglibili.some((id) => id === this.loggedUtenteUtilities.getUtente().aziendaLogin.id)) {
            // Metto quella di login dell'utente, purché sceglibile
            this.aziendaSelezionata = this.loggedUtenteUtilities.getUtente().aziendaLogin;
          } else {
            // Metto una azienda tra quelle sceglibili per l'utente (su quella di login l'utente non ha il ruolo)
            this.aziendaSelezionata = {
              id: this.idAziendeSceglibili[0],
            } as Azienda;
          }
        } else {
          // Ho letto l'azienda nella rotta
          if (this.idAziendeSceglibili.some((id) => id === idAzienda)) {
            this.aziendaSelezionata = this.loggedUtenteUtilities.getUtente().aziendeAttive.find((a) => a.id === idAzienda);
          } else {
            // L'azienda nella rotta non è tra quelle che può usare l'utente, ne metto una a caso tra le disponibili
            this.aziendaSelezionata = this.loggedUtenteUtilities
              .getUtente()
              .aziendeAttive.find((a) => a.id === this.idAziendeSceglibili[0]);
          }
        }

        this.buildSelectButtonItems();
      })
    );
  }

  ngAfterViewInit() {
    setTimeout(() => {
      this.applicazioniService.appNameSelection("Baborg - Gestione Titolario");
    }, 0);
  }

  /**
   * Builds the items for the select button component.
   * The select button items include options to view the titolario and compose a new titolario.
   */
  private buildSelectButtonItems(): void {
    this.selectButtonItems = [];
    const optVisualizza = {
      id: TitolarioView.VISUALIZZA,
      label: "Visualizza Titolario",
    };
    const optComponi = {
      id: TitolarioView.COMPONI,
      label: "Componi Nuovo Titolario",
    };
    this.selectButtonItems.push(optVisualizza);
    if (this.idAziendeSceglibiliPerComponiNuovoTitolario.length > 0) {
      this.selectButtonItems.push(optComponi);
    }

    // Leggo dall'url se sono nella rotta view o build
    const sottorotta = this.route.firstChild.snapshot.url[0].path;
    switch (sottorotta) {
      case "view":
        this.selectedButtonItem = optVisualizza;
        break;
      case "build":
        this.selectedButtonItem = optComponi;
        break;
      default:
        this.selectedButtonItem = optVisualizza;
        break;
    }
  }

  /**
   * Handles the event when an Azienda is selected.
   * Updates the aziendaSelezionata property with the selected Azienda,
   * and navigates to the TitolarioView specified by the selectedButtonItem.id.
   *
   * @param event - The selected Azienda.
   */
  public aziendaSelezionataRecived(event: Azienda): void {
    this.aziendaSelezionata = event;
    this.navigateTo(this.selectedButtonItem.id as TitolarioView);
  }

  /**
   * Handles the event when an option is selected from the select button component.
   *
   * @param event - The selected option.
   */
  public onSelectButtonItemSelection(event: any) {
    this.navigateTo(event.option.id);
  }

  /**
   * Navigates to the specified titolario route.
   *
   * @param view - The titolario view to navigate to (view or build).
   */
  private navigateTo(view: TitolarioView) {
    const navigationExtras = { idazienda: this.aziendaSelezionata.id };

    switch (view) {
      case TitolarioView.VISUALIZZA:
        this.router.navigate(["titolario/view", navigationExtras]);
        break;
      case TitolarioView.COMPONI:
        this.router.navigate(["titolario/build", navigationExtras]);
        break;
    }
  }
}

export interface SelectButtonItem {
  label: string;
  title?: string;
  icon?: string;
  routerLink?: string[];
  queryParams?: any;
  id?: string;
  disabled?: boolean;
}

export enum TitolarioView {
  VISUALIZZA = "VISUALIZZA",
  COMPONI = "COMPONI",
}
