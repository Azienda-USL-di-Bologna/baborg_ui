import { Azienda, CODICI_RUOLO, AziendaService, MODULI_RUOLO } from "@bds/internauta-model";
import { Component, OnInit } from "@angular/core";
import { ActivatedRoute } from "@angular/router";
import { FiltersAndSorts, FilterDefinition, FILTER_TYPES } from "@bds/next-sdr";
import { JwtLoginService, UtenteUtilities } from "@bds/jwt-login";
import { Subscription } from "rxjs";
import { ApplicazioniService } from "src/app/services/applicazioni.service";

@Component({
  selector: "app-massimario",
  templateUrl: "./massimario.component.html",
  styleUrls: ["./massimario.component.css"],
  standalone: false,
})
export class MassimarioComponent implements OnInit {
  public _aziendaSelezionata: Azienda;
  public _aziendaInput: Azienda;
  public multiAzienda: boolean = false;

  private subscriptions: Subscription[] = [];
  private loggedUtenteUtilities: UtenteUtilities;

  constructor(
    private route: ActivatedRoute,
    private aziendaService: AziendaService,
    private loginService: JwtLoginService,
    private applicazioniService: ApplicazioniService
  ) {
    this.subscriptions.push(
      this.loginService.loggedUser$.subscribe((utenteUtilities: UtenteUtilities) => {
        this.loggedUtenteUtilities = utenteUtilities;
        if (
          this.loggedUtenteUtilities.hasRole(CODICI_RUOLO.SD) ||
          (this.loggedUtenteUtilities.hasRole(CODICI_RUOLO.CA) &&
            this.loggedUtenteUtilities.getUtente().ruoliUtentiPersona[CODICI_RUOLO.CA][MODULI_RUOLO.GENERALE].length > 1)
        ) {
          this.multiAzienda = true;
        }
      })
    );
  }

  ngOnInit() {
    this.applicazioniService.appNameSelection("Baborg - Massimario");
    const idAzienda = this.route.snapshot.queryParams["idAzienda"];
    if (idAzienda) {
      const filter: FiltersAndSorts = new FiltersAndSorts();
      filter.addFilter(new FilterDefinition("id", FILTER_TYPES.not_string.equals, idAzienda));
      this.aziendaService.getData(null, filter).subscribe((data) => {
        this._aziendaInput = data.results[0];
      });
    }
  }

  public aziendaSelezionataRecived(event: Azienda) {
    this._aziendaSelezionata = event;
    // console.log("Azienda: " + this._aziendaSelezionata.descrizione);
  }
}
