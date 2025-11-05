import { Component, Input } from "@angular/core";
import { Azienda, Utente } from "@bds/internauta-model";
import { ConfigRibaltoneView, GestioneRibaltoneSharedService, Operations } from "../../gestione-ribaltone-shared-service.service";
import { SharedComponentsRibaltoneComponent } from "../shared-components-ribaltone/shared-components-ribaltone.component";
import { FormsModule } from "@angular/forms";
import { CommonModule } from "@angular/common";
import { InputText } from "primeng/inputtext";
import { TextareaModule } from "primeng/textarea";
import { ButtonModule } from "primeng/button";
import { DialogModule } from "primeng/dialog";
import { BadgeModule } from "primeng/badge";
import { OverlayBadgeModule } from "primeng/overlaybadge";
import { TabsModule } from "primeng/tabs";
import { ProgressSpinnerModule } from "primeng/progressspinner";

@Component({
  selector: "app-lancio-ribaltone-manuale",
  imports: [
    SharedComponentsRibaltoneComponent,
    FormsModule,
    TextareaModule,
    ButtonModule,
    DialogModule,
    BadgeModule,
    OverlayBadgeModule,
    TabsModule,
    CommonModule,
    ProgressSpinnerModule,
  ],
  templateUrl: "./lancio-ribaltone-manuale.component.html",
  styleUrl: "./lancio-ribaltone-manuale.component.scss",
})
export class LancioRibaltoneManualeComponent {
  private _azienda: Azienda;
  private subscriptions: any[] = [];
  private _ribaltoneConf: ConfigRibaltoneView = {} as ConfigRibaltoneView;
  public selectedCodiciEnti: string[] = [];
  public selectedIdFonte: string = null;
  public selectedIdPersoneDaNotificare: number[] = [];
  public note: string = null;
  public ribaltoneInCorso: boolean = false;
  public showPopupLancioRibaltone: boolean = false;
  private idRibaltTree: number = -1;
  public operations: Operations = null;
  public utenteOccupante: Utente = null;
  public errorMessageRibaltone: string = null;
  @Input() set azienda(value: Azienda) {
    this._azienda = value;
  }

  get azienda(): Azienda {
    return this._azienda;
  }

  @Input() set ribaltoneConf(value: ConfigRibaltoneView) {
    this._ribaltoneConf = value;
  }

  get ribaltoneConf(): ConfigRibaltoneView {
    return this._ribaltoneConf;
  }

  constructor(private gestioneRibaltoneSharedService: GestioneRibaltoneSharedService) {}

  //evento che scatta quando cambiano le note
  public onNoteChange(event: any) {
    this.ribaltoneConf.note = this.note;

    //avverto che l'oggetto è cambiato
    this.onRibaltoneConfChange();
  }

  //funzione forse inutile
  public onRibaltoneConfChange() {}

  public onClickAvviaRibaltone() {
    this.operations = null;
    //To do: chiamata per passare this.ribaltoneConf al backend
    console.log(this.ribaltoneConf);
    this.gestioneRibaltoneSharedService.ribaltaAndGetUserReport(this.azienda.codice, this.ribaltoneConf).subscribe(
      (res: any) => {
        //gestione della risposta
        console.log(res);
        if (res && res.status === 226) {
          this.utenteOccupante = res.body as Utente;
          //this.descrizionePersonaOccupante = this.utenteOccupante.idPersona.descrizione;
        } else if (res && res.status === 200) {
          this.operations = res.body.operations;
          this.idRibaltTree = res.body.idRibaltTree;
        }
        this.ribaltoneInCorso = false;
      },
      (error) => {
        //gestione dell'errore
        console.error(error);
        this.errorMessageRibaltone = error.error ? error.error : error.message;
        this.ribaltoneInCorso = false;
      }
    );
  }

  public onClickAnnullaRibaltone() {
    this.operations = null;
    this.gestioneRibaltoneSharedService
      .ribaltaDeleteCache(this.azienda.codice, this.ribaltoneConf.fonteSelezionata, this.idRibaltTree)
      .subscribe(
        (response) => {
          //gestione della risposta
          console.log(response);
          this.ribaltoneInCorso = false;
        },
        (error) => {
          //gestione dell'errore
          console.error(error);
          this.ribaltoneInCorso = false;
        }
      );
    this.idRibaltTree = null;
  }

  public onClickConfermaRibaltone() {
    this.operations = null; // Reset operations before starting a new ribaltone
    this.gestioneRibaltoneSharedService
      .ribaltaPostUserReport(this.azienda.codice, this.ribaltoneConf.fonteSelezionata, this.idRibaltTree)
      .subscribe(
        (response) => {
          //gestione della risposta
          console.log(response);
          this.ribaltoneInCorso = false;
        },
        (error) => {
          //gestione dell'errore
          console.error(error);
          this.ribaltoneInCorso = false;
        }
      );
    this.idRibaltTree = null;
  }

  public getFilterdLengthOperationsStruttura(operations: any) {
    return operations.listOfOperationStruttura.filter((o) => o.azione !== "CAMBIO_PADRE" && o.azione !== "RINOMINA").length;
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach((s) => s.unsubscribe());
    this.subscriptions = [];
  }
}
