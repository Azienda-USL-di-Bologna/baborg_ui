import { Component, OnInit, Output, EventEmitter } from "@angular/core";
import {
  Azienda,
  RibaltoneDaLanciare,
  Utente,
  CODICI_RUOLO,
  ConfigurazioneService,
  MODULI_RUOLO,
  RibaltoneDaLanciareService,
} from "@bds/internauta-model";
import { JwtLoginService, UtenteUtilities } from "@bds/jwt-login";
import { MessageService, ConfirmationService } from "primeng/api";
import { Subscription } from "rxjs";
import { Router, ActivatedRoute } from "@angular/router";

@Component({
  selector: "app-ribaltorg",
  templateUrl: "./ribaltorg.component.html",
  styleUrls: ["./ribaltorg.component.css"],
  providers: [MessageService],
  standalone: false,
})
export class RibaltorgComponent implements OnInit {
  public popupLanciaRibaltorgVisible: boolean = false;
  // public popupAttenzione: boolean = false;
  public confermaMo: boolean = false;
  public attenzione: boolean = false;
  public configurazioneArgo: boolean = false;
  public configurazioneInternauta: boolean = false;
  public _aziendaSelezionata: Azienda;
  public ribaltamento: RibaltoneDaLanciare = new RibaltoneDaLanciare();
  public gruAperto = false;
  private subscriptions: Subscription[] = [];
  private loggedUtenteUtilities: UtenteUtilities;
  public refreshStoricoLanci = null;
  public refreshStatoAttivazioni = null;
  public ribaltoneGruGiaEffettuato;
  public originalFonteRibaltone;
  public ribaltaFast = false;

  constructor(
    private ribaltoneDaLanciareService: RibaltoneDaLanciareService,
    private loginService: JwtLoginService,
    private messageService: MessageService,
    private confirmationService: ConfirmationService,
    private router: Router,
    private route: ActivatedRoute,
    private configurazioneService: ConfigurazioneService
  ) {
    this.subscriptions.push(
      this.loginService.loggedUser$.subscribe((utenteUtilities: UtenteUtilities) => {
        this.loggedUtenteUtilities = utenteUtilities;
        this.preparaRibaltamento();
        console.log("loggeduser", this.loggedUtenteUtilities);
      })
    );
  }

  ngOnInit() {}

  public preparaRibaltamento() {
    this._aziendaSelezionata = null;
    this.ribaltamento = new RibaltoneDaLanciare();
    const utenteObj = new Utente();
    utenteObj.id = this.loggedUtenteUtilities.getUtente().id;
    utenteObj.version = this.loggedUtenteUtilities.getUtente().version;
    this.ribaltamento.idUtente = utenteObj;
    this.ribaltamento.stato = "DA_LANCIARE";
    if (!this.loggedUtenteUtilities.hasRole(CODICI_RUOLO.SD)) {
      if (this.loggedUtenteUtilities.hasRole(CODICI_RUOLO.CA)) {
        console.log(
          this.loggedUtenteUtilities.getUtente().ruoliUtentiPersona[CODICI_RUOLO.CA][MODULI_RUOLO.GENERALE],
          this.loggedUtenteUtilities
        );
        this.aziendaSelezionataRecived(this.loggedUtenteUtilities.getUtente().aziendaLogin);
      }
    }
  }

  public aziendaSelezionataRecived(aziendaSelezionata: Azienda) {
    console.log("aziendaSelezionata", aziendaSelezionata);
    this.ribaltamento.idAzienda = aziendaSelezionata;
    this.ribaltamento.codiceAzienda = aziendaSelezionata != null ? aziendaSelezionata.codice : null;
    this.ribaltamento.ribaltaInternauta = aziendaSelezionata != null ? aziendaSelezionata.ribaltaInternauta : null;
    this.ribaltamento.ribaltaArgo = aziendaSelezionata != null ? aziendaSelezionata.ribaltaArgo : null;
    this.configurazioneArgo = aziendaSelezionata != null ? aziendaSelezionata.ribaltaArgo : null;
    this.configurazioneInternauta = aziendaSelezionata != null ? aziendaSelezionata.ribaltaInternauta : null;
    console.log("cArgo", this.configurazioneArgo);
    console.log("cInt", this.configurazioneInternauta);

    if (aziendaSelezionata != null) {
      this.getFonteRibaltoneConfigurata(aziendaSelezionata);
    }
  }

  public getFonteRibaltoneConfigurata(aziendaSelezionata: Azienda) {
    this.configurazioneService.getParametriAziende("fonte_ribaltone", ["ribaltorg"], [aziendaSelezionata.id]).subscribe((res) => {
      this.ribaltamento.fonteRibaltone = JSON.parse(res[0].valore);
      this.originalFonteRibaltone = this.ribaltamento.fonteRibaltone;
      console.log("fonte_ribaltone", this.originalFonteRibaltone);
    });
    this.configurazioneService.getParametriAziende("gru_aperto", ["ribaltorg"], [aziendaSelezionata.id]).subscribe((res) => {
      this.gruAperto = JSON.parse(res[0].valore);
      console.log("gru_aperto", this.gruAperto);
    });
    this.ribaltoneGruGiaEffettuato = null;
    this.configurazioneService
      .getParametriAziende("primo_ribaltamento_da_schema_gru_effettuato", ["ribaltorg"], [aziendaSelezionata.id])
      .subscribe((res) => {
        console.log("gia fatto ", res);
        if (res.length > 0) {
          this.ribaltoneGruGiaEffettuato = true;
        } else {
          this.ribaltoneGruGiaEffettuato = false;
        }
      });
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
  }

  private eseguiLancioRibaltone() {
    const aziendaObj = new Azienda();
    aziendaObj.id = this.ribaltamento.idAzienda.id;
    aziendaObj.version = this.ribaltamento.idAzienda.version;
    this.ribaltamento.trasforma = true;
    this.ribaltamento.idAzienda = aziendaObj;
    this.ribaltoneDaLanciareService.avviaTrasformatore(this.ribaltamento).subscribe((ribaltoneDalanciare) => {
      console.log("ribaltoneDalanciare", ribaltoneDalanciare);
      this.messageService.add({ severity: "success", summary: "Ok", detail: "Attivazione del ribaltone editata con successo" });
      this.refreshStoricoLanci = {};
    });
    this.popupLanciaRibaltorgVisible = false;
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
  public onTabChange(e) {
    /* e.index = 0 -> tab stato attivazione */
    /* e.index = 1 -> tab storico ribaltoni lanciati */
    if (e.index === 0) {
      this.refreshStatoAttivazioni = {};
    } else if (e.index === 1) {
      this.refreshStoricoLanci = {};
    }
  }

  private isDataRibaltoneOk() {
    let ok = true;
    const errors = [];
    if (this.ribaltamento.idAzienda == null) {
      errors.push({ severity: "warn", summary: "Attenzione", detail: "E' necessario selezionare l'azienda" });
      ok = false;
    }
    if (this.ribaltamento.email == null || this.ribaltamento.email === "") {
      errors.push({ severity: "warn", summary: "Attenzione", detail: "E' necessario inserire l'indirizzo e-mail" });
      ok = false;
    } else if (!this.isEmail(this.ribaltamento.email)) {
      errors.push({ severity: "warn", summary: "Attenzione", detail: "L'indirizzo e-mail non è valido" });
      ok = false;
    }
    if (!ok) {
      this.messageService.addAll(errors);
    }
    return ok;
  }

  private isEmail(email: string): boolean {
    const regexp = new RegExp(
      /^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/
    );
    return regexp.test(email);
  }

  public addUserEmail() {
    if (this.loggedUtenteUtilities.getUtente().emails !== null) {
      this.ribaltamento.email = this.loggedUtenteUtilities.getUtente().emails[0];
    } else {
      this.messageService.add({ severity: "warn", summary: "Attenzione", detail: "Non hai una e-mail personale impostata" });
    }
  }

  onGoToImportaEsportaDatiCsv() {
    this.router.navigate(["../", "upload-csv"], { relativeTo: this.route });
  }

  public mostraPopupLanciaRibaltorgVisible() {
    console.log(this.popupLanciaRibaltorgVisible);
    this.popupLanciaRibaltorgVisible = true;
    console.log(this.popupLanciaRibaltorgVisible);
  }
}
