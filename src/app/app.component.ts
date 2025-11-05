import { Component, OnInit } from "@angular/core";
import { JwtLoginService, UtenteUtilities, UtilityFunctions } from "@bds/jwt-login";
import { getInternautaUrl, BaseUrlType } from "@bds/internauta-model";
import { IntimusClientService, PRIMENG_ITA_TRANSALATION } from "@bds/common-tools";
import { PopupMessaggiService, HeaderFeaturesConfig } from "@bds/common-components";
import { Params, ActivatedRoute, Router } from "@angular/router";
import { BABORG_ROUTE, LOGIN_ROUTE, APPLICATION } from "src/environments/app-constants";
import { Subscription } from "rxjs";
import { ApplicazioniService } from "./services/applicazioni.service";
import { PrimeNG } from "primeng/config";
import { GestioneRibaltoneComponent } from "./gestione-ribaltone/gestione-ribaltone.component";

@Component({
  selector: "app-root",
  templateUrl: "./app.component.html",
  styleUrls: ["./app.component.scss"],
  standalone: false,
})
export class AppComponent implements OnInit {
  title = "app";
  loggedUtenteUtilites: UtenteUtilities;
  debugMode = true; // se true vedo informazioni su utente loggato e ruoli nella parte destra dell'header

  public headerFeaturesConfig: HeaderFeaturesConfig;

  private subscriptions: Subscription[] = [];
  public utenteConnesso: UtenteUtilities;
  public appName = "";

  /*public headerFeaturesParams: HeaderFeaturesParams = {
    showCambioUtente: false,
    showLogOut: true,
    showUserFullName: true,
    showUserMenu: true,
    showManuale: true,
    showProfilo: true,
    logoutRedirectRoute: BABORG_ROUTE
  };*/

  constructor(
    public loginService: JwtLoginService,
    private config: PrimeNG,
    private route: ActivatedRoute,
    private router: Router,
    private intimusClient: IntimusClientService,
    private popupMessaggiService: PopupMessaggiService,
    private applicazioniService: ApplicazioniService
  ) {}

  ngOnInit() {
    this.config.setTranslation(PRIMENG_ITA_TRANSALATION);
    this.headerFeaturesConfig = new HeaderFeaturesConfig();
    this.headerFeaturesConfig.showCambioUtente = true;
    this.headerFeaturesConfig.showLogOut = true;
    this.headerFeaturesConfig.showUserFullName = true;
    this.headerFeaturesConfig.showUserMenu = true;
    this.headerFeaturesConfig.showManuale = true;
    this.headerFeaturesConfig.showProfilo = true;
    this.headerFeaturesConfig.logoutRedirectRoute = "/" + BABORG_ROUTE;
    this.headerFeaturesConfig.logoutIconPath = "assets/images/signout.svg";

    // configurazione login
    this.loginService.setLoginUrl(getInternautaUrl(BaseUrlType.Login));
    this.loginService.setImpostazioniApplicazioniUrl(getInternautaUrl(BaseUrlType.ConfigurazioneImpostazioniApplicazioni));
    this.loginService.setPassTokenGeneratorURL(getInternautaUrl(BaseUrlType.PassTokenGenerator));

    this.subscriptions.push(
      this.loginService.loggedUser$.subscribe((utente: UtenteUtilities) => {
        if (utente) {
          this.utenteConnesso = utente;
          const intimusUrl = getInternautaUrl(BaseUrlType.Intimus);
          this.intimusClient.start(
            intimusUrl,
            APPLICATION,
            this.utenteConnesso.getUtente().idPersona.id,
            this.utenteConnesso.getUtente().aziendaLogin.id,
            this.utenteConnesso.getUtente().aziende.map((a) => a.id)
          );
          // if (!this.onTimeOutWarningSubscribbed) {
          // this.subscriptions.push(this.sessionManager.onTimeOutWarning.subscribe(
          //   (countdown: number) => {
          //     this.logoutCountdown = countdown;
          //     this.messageService.clear("logoutWarning");
          //     this.messageService.add({
          //       severity: "warn",
          //       summary: "Attenzione",
          //       detail: `Uscita tra ${this.logoutCountdown} secondi...`,
          //       key: "logoutWarning",
          //       sticky: true,
          //       closable: true
          //     });
          //   }));
          //   this.subscriptions.push(this.sessionManager.onIdleEnd.subscribe(
          //     () => {
          //       this.messageService.clear("logoutWarning");
          //   }));
          //   this.onTimeOutWarningSubscribbed = true;
          // }
        }
      })
    );

    this.subscriptions.push(
      this.applicazioniService.appNameEvent.subscribe((appName: string) => {
        this.appName = appName;
      })
    );
    this.route.queryParams.subscribe((params: Params) =>
      UtilityFunctions.manageChangeUserLogin(params, this.loginService, this.router, "/" + LOGIN_ROUTE)
    );
    /* this.route.queryParams.subscribe((params: Params) => {
      this.loginService.loggedUser.subscribe(user => {
        if(params.hasOwnProperty('impersonatedUser'))
        {
          this.loginService.login(LoginType.Sso, params['impersonatedUser']).then(result => {
            if(result)
            {
              this.router.navigate([HOME_ROUTE]);
            }
            else
              window.close();
          });
        }
      });
    }); */
  }
}
