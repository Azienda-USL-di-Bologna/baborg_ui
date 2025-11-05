import { ChangeDetectorRef, Component, Input, OnChanges, OnInit, SimpleChanges } from "@angular/core";
import { LancioRibaltoneAutomaticoComponent } from "./lancio-ribaltone-automatico/lancio-ribaltone-automatico.component";
import { BaborgCommonModule } from "src/app/baborg-common.module";
import { Azienda, CODICI_RUOLO, ConfigurazioneService, RibaltoneDataConfiguration } from "@bds/internauta-model";
import { JwtLoginService, UtenteUtilities } from "@bds/jwt-login";
import { ConfigRibaltoneView } from "../gestione-ribaltone-shared-service.service";
import { LancioRibaltoneManualeComponent } from "./lancio-ribaltone-manuale/lancio-ribaltone-manuale.component";
import { CommonModule } from "@angular/common";
import { TabsModule } from "primeng/tabs";
import { SplitterModule } from "primeng/splitter";
import { StoricoRibaltoniComponent } from "./storico-ribaltoni/storico-ribaltoni.component";

@Component({
  selector: "app-lancia-ribaltone",
  imports: [
    BaborgCommonModule,
    LancioRibaltoneAutomaticoComponent,
    LancioRibaltoneManualeComponent,
    CommonModule,
    TabsModule,
    SplitterModule,
    StoricoRibaltoniComponent,
  ],
  templateUrl: "./lancia-ribaltone.component.html",
  styleUrl: "./lancia-ribaltone.component.scss",
})
export class LanciaRibaltoneComponent implements OnInit {
  public _selectedAzienda: Azienda;
  public _idAziendeSceglibili: number[];
  public ribaltoneConf: ConfigRibaltoneView = {} as ConfigRibaltoneView;
  public _comboAziendaEnabled: boolean = true;

  private loggedUtenteUtilities: UtenteUtilities;
  private subscriptions: any[] = [];

  @Input() set selectedAzienda(value: Azienda) {
    this._selectedAzienda = value;
    this.getRibaltoneConf();
  }
  get selectedAzienda(): Azienda {
    return this._selectedAzienda;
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
  public activeIndex: number = 0;

  constructor(
    private changeDetector: ChangeDetectorRef,
    private configurazioneService: ConfigurazioneService,
    private loginService: JwtLoginService
  ) {}

  // public onAziendaChange(azienda: Azienda) {
  //   if (azienda && azienda !== this.selectedAzienda) {
  //     this.selectedAzienda = azienda;
  //     this.getRibaltoneConf();
  //   }
  // }

  ngOnInit() {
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
            if (!this.selectedAzienda) {
              this.selectedAzienda = azienda;
              // this.onAziendaChange(azienda);
            }
          }
        });

        if (this._idAziendeSceglibili.length === 0) {
          // Lancio eccezione, l'utnte non può vedere il ribaltone
          throw new Error("L'utente non ha accesso a questa sezione di BabOrg");
        }
      })
    );
  }

  private getRibaltoneConf() {
    //get ribaltoneConf

    this.subscriptions.push(
      this.configurazioneService
        .getParametriAziende("ribaltoneConf", ["ribaltorg"], [this.selectedAzienda.id])
        .subscribe((valoreParametro: any) => {
          this.ribaltoneConf = JSON.parse(valoreParametro[0].valore);
        })
    );
  }

  onTabChange(tabValue: any) {
    this.ribaltoneConf = {} as ConfigRibaltoneView;
    this.getRibaltoneConf();
  }
  ngOnDestroy(): void {
    this.subscriptions.forEach((s) => s.unsubscribe());
    this.subscriptions = [];
  }
}
