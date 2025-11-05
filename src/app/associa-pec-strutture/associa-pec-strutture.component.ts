import { Component, OnInit } from "@angular/core";
import { Azienda, Struttura, UtenteStruttura, CODICI_RUOLO, AziendaService } from "@bds/internauta-model";
import { ActivatedRoute } from "@angular/router";
import { FiltersAndSorts, FilterDefinition, FILTER_TYPES } from "@bds/next-sdr";
import { JwtLoginService } from "@bds/jwt-login";
import { MessageService } from "primeng/api";
import { ApplicazioniService } from "src/app/services/applicazioni.service";

@Component({
    selector: "app-associa-pec-strutture",
    templateUrl: "./associa-pec-strutture.component.html",
    styleUrls: ["./associa-pec-strutture.component.scss"],
    standalone: false
})
export class AssociaPecStruttureComponent implements OnInit {
  private componentDefinition = "AssociaPecStruttureComponent";

  public _aziendaSelezionata: Azienda;
  public _strutturaSelezionata: Struttura;
  public _utenteStrutturaSelezionatoDaCombo: UtenteStruttura;
  // devo fare un oggetto che mi passi sia azienda che struttura
  // perchè devo basare l'ngIf del componente figlio sull'unico oggetto
  // che cambia e che quando leggo fa scattare il caricamento
  // se no c'è il rischio che uno dei due dati non sia ancora settato quando scatta il caricamento
  // TODO: Provare con gli observable. Questo mi sembra un po un accrocchio
  public _aziendaAndStruttura: any;

  constructor(
    private route: ActivatedRoute,
    private aziendaService: AziendaService,
    private messageService: MessageService,
    private applicazioniService: ApplicazioniService
  ) {}

  ngOnInit() {
    this.applicazioniService.appNameSelection("Baborg - Associa Pec-Strutture");

    const idAzienda = this.route.snapshot.queryParams["idAzienda"];
    if (idAzienda) {
      const filter: FiltersAndSorts = new FiltersAndSorts();
      filter.addFilter(new FilterDefinition("id", FILTER_TYPES.not_string.equals, idAzienda));
      this.aziendaService.getData(null, filter).subscribe((data) => {
        this._aziendaSelezionata = data.results[0];
      });
    }
  }

  public aziendaSelezionataRecived(event: Azienda) {
    this._aziendaSelezionata = event;
    console.log("aziendaSelezionataRecived", this._aziendaSelezionata);
    // se non metto questo if mi dà l'errore ExpressionChangedAfterItHasBeenCheckedError
    // perchè _strutturaSelezionata è in un ngIf
    if (this._strutturaSelezionata) {
      this._strutturaSelezionata = null;
    }
  }

  public strutturaSelezionataRecived(event: Struttura) {
    // se non metto questo setTimeout mi dà l'errore ExpressionChangedAfterItHasBeenCheckedError
    // perchè _aziendaAndStruttura è in un ngIf
    // Aggiungo anche un controllo perchè per ora i pool non si possono associare.
    console.log(this.componentDefinition, "strutturaSelezionataRecived", event);
    if (event.ufficio !== true) {
      this._strutturaSelezionata = event;
      this._aziendaAndStruttura = {
        azienda: this._aziendaSelezionata,
        struttura: this._strutturaSelezionata,
      };
    } else {
      this.messageService.add({
        severity: "warn",
        summary: "Attenzione",
        detail: "Non è possibile associare una pec a una struttura pool",
      });
    }
  }
}
