import { Component, Input, OnInit } from "@angular/core";
import { TabsModule } from "primeng/tabs";
import { ApplicazioniService } from "../services/applicazioni.service"; // Adjust the path as needed
import { LanciaRibaltoneComponent } from "./lancia-ribaltone/lancia-ribaltone.component";
import { ImportazioneCsvComponent } from "./importazione-csv/importazione-csv.component";
import { Azienda, CODICI_RUOLO } from "@bds/internauta-model";
import { JwtLoginService, UtenteUtilities } from "@bds/jwt-login";

import { BaborgCommonModule } from "../baborg-common.module";
import { GestioneRibaltoneSharedService, TabToSelect } from "./gestione-ribaltone-shared-service.service";

@Component({
  selector: "app-gestione-ribaltone",
  standalone: true,
  imports: [BaborgCommonModule, TabsModule, LanciaRibaltoneComponent, ImportazioneCsvComponent],
  templateUrl: "./gestione-ribaltone.component.html",
  styleUrl: "./gestione-ribaltone.component.scss",
})
export class GestioneRibaltoneComponent implements OnInit {
  public _selectedAzienda: Azienda;
  public _idAziendeSceglibili: number[];
  private loggedUtenteUtilities: UtenteUtilities;
  private subscriptions: any[] = [];
  public _comboAziendaEnabled: boolean = true;
  public _tabItems: any[];
  public selectedTab = null;
  public tabToSelect = TabToSelect;

  @Input() set tabItems(value: any[]) {
    this._tabItems = value;
  }

  get tabItems() {
    return this._tabItems;
  }

  get selectedAzienda(): Azienda {
    return this._selectedAzienda;
  }

  @Input() set selectedAzienda(value: Azienda) {
    this._selectedAzienda = value;
  }

  @Input() set comboAziendaEnabled(value: boolean) {
    this._comboAziendaEnabled = value;
  }

  get comboAziendaEnabled(): boolean {
    return this._comboAziendaEnabled;
  }
  @Input() set idAziendeSceglibili(value: number[]) {
    this._idAziendeSceglibili = value;
  }

  get idAziendeSceglibili(): number[] {
    return this._idAziendeSceglibili;
  }
  constructor(
    private loginService: JwtLoginService,
    private sharedService: GestioneRibaltoneSharedService,
    private applicazioniService: ApplicazioniService
  ) {}

  ngOnInit() {
    this.applicazioniService.appNameSelection("Baborg - Gestione ribaltoni");
    this._idAziendeSceglibili = [];

    this.subscriptions.push(
      this.loginService.loggedUser$.subscribe((utenteUtilities: UtenteUtilities) => {
        this.loggedUtenteUtilities = utenteUtilities;
        const aziendeAttiveUtente: Azienda[] = this.loggedUtenteUtilities.getUtente().aziendeAttive;

        // Popolo idAziendeSceglibili, cioè l'elenco di aziende su cui l'utente ha ruolo per lavorare
        aziendeAttiveUtente.forEach((azienda) => {
          if (
            this.loggedUtenteUtilities.hasRole(CODICI_RUOLO.SD) ||
            this.loggedUtenteUtilities.hasRole(CODICI_RUOLO.CA, azienda.codice) ||
            this.loggedUtenteUtilities.hasRole(CODICI_RUOLO.AG, azienda.codice)
          ) {
            this._idAziendeSceglibili.push(azienda.id);
            //popolo default azienda
            if (!this.selectedAzienda) {
              this.onAziendaChange(azienda);
            }
          }
        });

        if (this._idAziendeSceglibili.length === 0) {
          // Lancio eccezione, l'utnte non può vedere il ribaltone
          throw new Error("L'utente non ha accesso a questa sezione di BabOrg");
        }
      })
    );

    this.tabItems = Object.entries(TabToSelect).map(([key, value]) => ({
      label: value,
      value: value,
    }));

    if (this.selectedTab === null) {
      this.selectedTab = { value: TabToSelect.LANCIA };
    }
  }

  public onAziendaChange(azienda: Azienda) {
    if (azienda && azienda !== this.selectedAzienda) {
      this.selectedAzienda = azienda;
    }
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach((s) => s.unsubscribe());
    this.subscriptions = [];
  }
}
