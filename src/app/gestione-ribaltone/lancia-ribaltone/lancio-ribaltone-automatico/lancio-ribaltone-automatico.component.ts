import { Component, Input, OnInit } from "@angular/core";
import { SharedComponentsRibaltoneComponent } from "../shared-components-ribaltone/shared-components-ribaltone.component";
import { Azienda, RibaltoneDataConfiguration } from "@bds/internauta-model";
import { UsersMultipleAutocompleteComponent } from "@bds/common-components";
import { ConfigRibaltoneView, GestioneRibaltoneSharedService } from "../../gestione-ribaltone-shared-service.service";
import { AutoCompleteModule } from "primeng/autocomplete";
import { FormsModule } from "@angular/forms";
import { Checkbox, CheckboxModule } from "primeng/checkbox";
import { SliderModule } from "primeng/slider";
import { ToggleSwitchModule } from "primeng/toggleswitch";
import { ButtonModule } from "primeng/button";
import { MessageService } from "primeng/api";
import { ToastModule } from "primeng/toast";

@Component({
  selector: "app-lancio-ribaltone-automatico",
  imports: [
    ButtonModule,
    ToggleSwitchModule,
    SharedComponentsRibaltoneComponent,
    FormsModule,
    CheckboxModule,
    SliderModule,
    ToastModule,
  ],
  templateUrl: "./lancio-ribaltone-automatico.component.html",
  styleUrl: "./lancio-ribaltone-automatico.component.scss",
})
export class LancioRibaltoneAutomaticoComponent implements OnInit {
  private _ribaltoneConf: ConfigRibaltoneView = {} as ConfigRibaltoneView;
  private ribaltoneConfIniziale: ConfigRibaltoneView = {} as ConfigRibaltoneView; //copia di ribaltoneConf che mi servirà per sapere se vengono fatte modifiche da salvare
  public selectedIdFonte: string = null;
  private _azienda: Azienda;
  public configRibaltoneView: ConfigRibaltoneView[] = [];
  public subscriptions: any[] = [];
  public selectedCodiciEnti: string[] = [];
  public selectedIdPersoneNotifica: number[] = [];
  public selectedIndirizziMailDaNotificare: string[] = [];
  public ciSonoModificheNonSalvate: boolean = false;
  public isRibaltoneAttivo: boolean = false;

  @Input() set azienda(value: Azienda) {
    this._azienda = value;
  }

  get azienda(): Azienda {
    return this._azienda;
  }

  @Input() set ribaltoneConf(value: ConfigRibaltoneView) {
    this._ribaltoneConf = value;

    //salvo una copia che mi servirà per sapere se vengono fatte modifiche da salvare
    this.ribaltoneConfIniziale = { ...value } as ConfigRibaltoneView;
  }

  get ribaltoneConf(): ConfigRibaltoneView {
    return this._ribaltoneConf;
  }

  constructor(private messageService: MessageService, private gestioneRibaltoneService: GestioneRibaltoneSharedService) {}

  ngOnInit() {}

  //evento che scatta quando cambio la posizione dello switch attiva/disattiva
  public onSwitchAttivaDisattivaChange(event: any) {
    let message = "";
    if (event.checked) {
      message = "Ribaltone automatico attivato con successo";
    } else {
      message = "Ribaltone automatico disattivato con successo";
    }
    this.ribaltoneConf.attivo = event.checked;

    //
    this.salvaModifiche(message);
  }

  //funzione per usare toastMessage più velocemente nel codice
  public toastFeedback(severity: "error" | "success" | "warn" | "info", summary: string, detail: string) {
    this.messageService.add({
      key: "toastFeedback",
      severity: severity,
      summary: summary,
      detail: detail,
    });
  }

  clickSalva() {
    this.salvaModifiche("Modifiche salvate con successo");
  }

  //funzione che intercetta i cambiamenti di ribaltoneConf, provenienti anche dai componenti figli
  public onRibaltoneConfChange() {
    //aggiorno la variabile che mi dice se ci sono modifiche non salvate
    this.setPresentiModificheNonSalvate();
  }

  //metodo che aggiorna la variabile che mi dice se ci sono modifiche non salvate
  private setPresentiModificheNonSalvate() {
    this.ciSonoModificheNonSalvate = !this.gestioneRibaltoneService.areObjectsEqual(
      this.ribaltoneConf,
      this.ribaltoneConfIniziale
    );
  }

  //funzione che annulla le modifiche fatte al ribaltoneConf
  public annullaModifiche() {
    this.ribaltoneConf = { ...this.ribaltoneConfIniziale } as ConfigRibaltoneView;
    this.ciSonoModificheNonSalvate = false;
  }

  //funzione che salva le modifiche fatte al ribaltoneConf
  public salvaModifiche(successToastMessage: string) {
    if (this.ribaltoneConf && this.azienda) {
      this.gestioneRibaltoneService.updateRibaltoneConf(this.ribaltoneConf, this.azienda.id).subscribe((ribaltoneConfSaved) => {
        if (ribaltoneConfSaved) {
          this.ciSonoModificheNonSalvate = false;
          this.toastFeedback("success", successToastMessage, null);
        }
      });
    }
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach((s) => s.unsubscribe());
    this.subscriptions = [];
  }
}
