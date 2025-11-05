import { Component, EventEmitter, Input, OnInit, Output } from "@angular/core";
import {
  Azienda,
  CODICI_RUOLO,
  ConfigurazioneService,
  RibaltoneDaLanciare,
  RibaltoneDaLanciareService,
  Utente,
} from "@bds/internauta-model";
import { JwtLoginService, UtenteUtilities } from "@bds/jwt-login";
import { ConfirmationService, MessageService } from "primeng/api";
import { Subscription } from "rxjs";

@Component({
  selector: "dialog-lancio-ribaltoni",
  templateUrl: "./dialog-lancio-ribaltoni.component.html",
  styleUrls: ["./dialog-lancio-ribaltoni.component.scss"],
  standalone: false,
})
export class DialogLancioRibaltoniComponent implements OnInit {
  public ribaltamento: RibaltoneDaLanciare = new RibaltoneDaLanciare();
  public configurazioneArgo: boolean = false;
  public configurazioneInternauta: boolean = false;
  public gruAperto = false;
  public ribaltoneGruGiaEffettuato = false;
  public attenzione: boolean = false;
  public originalFonteRibaltone;
  public _aziendaSelezionata: Azienda;
  public refreshStoricoLanci = null;
  public _popupLanciaRibaltorgVisible: boolean = false;
  private _ribaltaInternauta: boolean;
  private _ribaltaArgo: boolean;
  public _lancioFast: boolean = false;
  public j = JSON;
  public showAvviso: boolean = false;
  public header: string = "Lancia ribaltone";
  public loggeuserIsSD: boolean = false;
  private subscriptions: Subscription[] = [];
  private loggedUtenteUtilities: UtenteUtilities;
  public canCALanciareRibaltone: boolean = false;

  @Input() set popupLanciaRibaltorgVisible(value: boolean) {
    this._popupLanciaRibaltorgVisible = value;
  }

  @Input() set ribaltaInternauta(value: boolean) {
    if (!this.loggeuserIsSD) {
      this._ribaltaInternauta = false;
      this.ribaltamento.ribaltaInternauta = false;
    } else {
      this._ribaltaInternauta = value;
      this.ribaltamento.ribaltaInternauta = value;
    }
  }

  @Input() set ribaltaArgo(value: boolean) {
    this._ribaltaArgo = value;
    this.ribaltamento.ribaltaArgo = this._ribaltaArgo;
  }

  @Input() set azienda(value: Azienda) {
    if (value) {
      const aziendaObj = new Azienda();
      aziendaObj.id = value.id;
      aziendaObj.version = value.version;
      this.ribaltamento.idAzienda = aziendaObj;
      this._aziendaSelezionata = value;
      this.aziendaSelezionataRecived(value);
    }
  }

  @Input() set utente(value: Utente) {
    const utenteObj = new Utente();
    utenteObj.id = value.id;
    utenteObj.version = value.version;
    this.ribaltamento.idUtente = utenteObj;
  }

  @Input() set lancioFast(value: boolean) {
    this._lancioFast = value;
    if (this._lancioFast) {
      this.header += " per rendere effettivi i permessi appena modificati";
    }
  }

  @Output() closeDialogLancioRibaltoni = new EventEmitter<boolean>();

  constructor(
    private ribaltoneDaLanciareService: RibaltoneDaLanciareService,
    private configurazioneService: ConfigurazioneService,
    private confirmationService: ConfirmationService,
    private messageService: MessageService,
    private loginService: JwtLoginService
  ) {
    this.subscriptions.push(
      this.loginService.loggedUser$.subscribe((utenteUtilities: UtenteUtilities) => {
        this.loggedUtenteUtilities = utenteUtilities;

        this.loggeuserIsSD = this.loggedUtenteUtilities.hasRole(CODICI_RUOLO.SD);
        if (!this.loggeuserIsSD) {
          this._ribaltaInternauta = false;
          this.ribaltamento.ribaltaInternauta = false;
        }
      })
    );
  }

  ngOnInit(): void {
    this.ribaltamento.stato = "DA_LANCIARE";
    this.ribaltamento.ribaltaRubriche = false;
    this.ribaltamento.ribaltaInternauta = false;
    this.ribaltamento.ribaltaArgo = this._lancioFast ? true : false;
  }

  public aziendaSelezionataRecived(aziendaSelezionata: Azienda) {
    console.log("aziendaSelezionata", aziendaSelezionata);
    this.ribaltamento.idAzienda = aziendaSelezionata;
    this.ribaltamento.codiceAzienda = aziendaSelezionata != null ? aziendaSelezionata.codice : null;

    //per ora li commento perche penso di passare al componente sempre il fatto che debba ribaltare argo o internauta o entrambi
    if (!this._lancioFast) {
      this.ribaltamento.ribaltaInternauta = aziendaSelezionata != null ? aziendaSelezionata.ribaltaInternauta : false;
      this.ribaltamento.ribaltaArgo = aziendaSelezionata != null ? aziendaSelezionata.ribaltaArgo : false;
    } else {
      this.ribaltamento.ribaltaArgo = true;
    }

    this.configurazioneArgo = aziendaSelezionata != null ? aziendaSelezionata.ribaltaArgo : null;
    this.configurazioneInternauta = aziendaSelezionata != null ? aziendaSelezionata.ribaltaInternauta : null;
    console.log("cArgo", this.configurazioneArgo);
    console.log("cInt", this.configurazioneInternauta);

    if (aziendaSelezionata != null) {
      this.getFonteRibaltoneConfigurata();
    }
    if (this.ribaltamento.idAzienda) {
      this.configurazioneService
        .getParametriAziende("lancioRibaltoneDaInterfaccia", ["ribaltorg"], [this.ribaltamento.idAzienda.id])
        .subscribe((res) => {
          this.canCALanciareRibaltone = JSON.parse(res[0].valore);
          this.canCALanciareRibaltone = this.canCALanciareRibaltone || this.loggeuserIsSD;
        });
    } else {
      if (this.loggeuserIsSD) {
        this.canCALanciareRibaltone = true;
      }
    }
  }

  public setOpenCloseDialogAndEmitValue(value: boolean) {
    this._popupLanciaRibaltorgVisible = value;
    this.closeDialogLancioRibaltoni.emit(value);
  }

  public getFonteRibaltoneConfigurata() {
    this.configurazioneService
      .getParametriAziende("fonte_ribaltone", ["ribaltorg"], [this._aziendaSelezionata.id])
      .subscribe((res) => {
        this.ribaltamento.fonteRibaltone = JSON.parse(res[0].valore);
        this.originalFonteRibaltone = this.ribaltamento.fonteRibaltone;
        console.log("fonte_ribaltone", this.originalFonteRibaltone);
      });
    this.configurazioneService
      .getParametriAziende("gru_aperto", ["ribaltorg"], [this._aziendaSelezionata.id])
      .subscribe((res) => {
        this.gruAperto = JSON.parse(res[0].valore);
        console.log("gru_aperto", this.gruAperto);
      });
    this.ribaltoneGruGiaEffettuato = null;
    this.configurazioneService
      .getParametriAziende("primo_ribaltamento_da_schema_gru_effettuato", ["ribaltorg"], [this._aziendaSelezionata.id])
      .subscribe((res) => {
        console.log("gia fatto ", res);
        if (res.length > 0) {
          this.ribaltoneGruGiaEffettuato = true;
        } else {
          this.ribaltoneGruGiaEffettuato = false;
        }
      });
  }

  public onChangeCheck(da: string) {
    console.log(da);
    if (da === "onArgo") {
      if (this.ribaltamento.ribaltaArgo !== this.configurazioneArgo) {
        this.attenzione = true;
      }
    } else {
      if (this.ribaltamento.ribaltaInternauta !== this.configurazioneInternauta) {
        this.attenzione = true;
      }
    }
  }

  public lanciaRibaltone() {
    if (!this.attenzione) {
      if (!this.isDataRibaltoneOk()) return;
      if (this.ribaltamento.fonteRibaltone !== this.originalFonteRibaltone && this.ribaltamento.ribaltaInternauta === true) {
        this.confirmationService.confirm({
          message: "Hai scelto una fonte del ribaltone diversa da quella di default, sei sicuro di voler procedere?",
          header: "Conferma fonte del ribaltone",
          icon: "pi pi-exclamation-triangle",
          accept: () => {
            this.eseguiLancioRibaltone();
          },
          reject: () => {},
        });
      } else {
        this.eseguiLancioRibaltone();
      }
    } else {
      // this.popupAttenzione = this.attenzione;
      console.log("richiamo ribaltaMo");
      this.ribaltaMo();
    }
    this.setOpenCloseDialogAndEmitValue(false);
  }

  private isDataRibaltoneOk() {
    let ok = true;
    const errors = [];
    if (this.ribaltamento.idAzienda == null) {
      errors.push({
        severity: "warn",
        summary: "Attenzione",
        detail: "E' necessario selezionare l'azienda",
      });
      ok = false;
    }
    if (this.ribaltamento.email == null || this.ribaltamento.email === "") {
      errors.push({
        severity: "warn",
        summary: "Attenzione",
        detail: "E' necessario inserire l'indirizzo e-mail",
      });
      ok = false;
    } else if (!this.isEmail(this.ribaltamento.email)) {
      errors.push({
        severity: "warn",
        summary: "Attenzione",
        detail: "L'indirizzo e-mail non è valido",
      });
      ok = false;
    }
    if (!ok) {
      this.messageService.addAll(errors);
    }
    return ok;
  }

  private eseguiLancioRibaltone() {
    this.ribaltamento.trasforma = this.ribaltamento.ribaltaInternauta;
    this.ribaltoneDaLanciareService.avviaTrasformatore(this.ribaltamento).subscribe((ribaltoneDalanciare) => {
      console.log("ribaltoneDalanciare", ribaltoneDalanciare);
      this.messageService.add({
        severity: "success",
        summary: "Ok",
        detail: "Attivazione del ribaltone editata con successo",
      });
      this.refreshStoricoLanci = {};
    });
    this.popupLanciaRibaltorgVisible = false;
  }

  private ribaltaMo() {
    this.confirmationService.confirm({
      message: "Stai per lanciare il ribaltone in modalità manuale, sei sicuro di voler procedere?",
      header: "Attenzione",
      icon: "pi pi-exclamation-triangle",
      accept: () => {
        this.attenzione = false;
        this.lanciaRibaltone();
      },
      reject: () => {},
    });
  }

  private isEmail(email: string): boolean {
    const regexp = new RegExp(
      /^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/
    );
    return regexp.test(email);
  }
}
