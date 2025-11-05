import { Component, OnInit, ViewChild, ElementRef, AfterViewChecked } from "@angular/core";
import { ApplicazioniService } from "src/app/services/applicazioni.service";
import { UfficiService } from "./uffici.service";
import { Azienda, CODICI_RUOLO, Struttura, TipologiaStruttura, TipologiaStrutturaService } from "@bds/internauta-model";
import { JwtLoginService, UtenteUtilities } from "@bds/jwt-login";
import { filter, first, Subscription } from "rxjs";

@Component({
  selector: "app-uffici",
  templateUrl: "./uffici.component.html",
  styleUrls: ["./uffici.component.scss"],
  standalone: false,
})
export class UfficiComponent implements OnInit, AfterViewChecked {
  @ViewChild("leftSlider") private leftSlider: ElementRef;
  @ViewChild("ufficiContainer") private ufficiContainer: ElementRef;
  @ViewChild("ufficiList") private ufficiList: ElementRef;
  public tipologie: TipologiaStruttura[] = [];
  public azienda: Azienda;
  public utenteConnesso: UtenteUtilities;
  public predicatiUtente: string[];
  private subscriptions: Subscription[] = [];
  private MIN_X_MAIL_FOLDER: number = 10;
  private MAX_X_MAIL_FOLDER: number = 40;
  private MIN_X_RIGHTSIDE: number = 10;
  private MAX_X_RIGHTSIDE: number = 70;

  constructor(
    private applicazioniService: ApplicazioniService,
    private tipologiaStrutturaService: TipologiaStrutturaService,
    private ufficiService: UfficiService,
    private loginService: JwtLoginService
  ) {}

  ngOnInit() {
    this.applicazioniService.appNameSelection("Baborg - Gestione Pool");
    this.subscriptions.push(
      this.loginService.loggedUser$
        .pipe(
          filter((user) => user !== null && user !== undefined),
          first()
        )
        .subscribe((utente: UtenteUtilities) => {
          if (utente) {
            this.utenteConnesso = utente;
          }
        })
    );
    this.subscriptions.push(
      this.ufficiService.aziendaEvent.subscribe((azienda: Azienda) => {
        this.azienda = azienda;
      })
    );
    this.subscriptions.push(
      this.tipologiaStrutturaService.getData().subscribe((tipologie) => {
        this.tipologie = [];
        if (tipologie) {
          //this.predicatiUtente = this.utenteConnesso.getFluxPermissionByAzienda(this.azienda.codice);
          console.log("questi sono i miei predicati: ", this.predicatiUtente);

          // gus, commento tutto perché il controllo su quali tipologie può selezionare l'utente è nell'interceptor, quindi quelle che arrivano sono già giuste
          this.tipologie = tipologie.results;

          // if (this.utenteConnesso.isCA() == true || this.utenteConnesso.isSD() == true) {
          //   this.tipologie = tipologie.results;
          // } else {
          //   tipologie.results.forEach((tipologia: TipologiaStruttura) => {
          //     if (tipologia.predicati) {
          //       tipologia.predicati.forEach((predicato) => {
          //         if (
          //           this.predicatiUtente.some((predUtente) => predUtente == predicato) &&
          //           !this.tipologie.some((t) => t.id === tipologia.id)
          //         ) {
          //           this.tipologie.push(tipologia);
          //         }
          //       });
          //     }
          //     if (tipologia.ruoli) {
          //       tipologia.ruoli.forEach((ruolo) => {
          //         if (
          //           this.utenteConnesso.isResponsabile() /* ex: this.utenteConnesso.hasRole(CODICI_RUOLO.R) == true */ &&
          //           /*
          //             gus:
          //             NB: Di seguito uso ancora il ruolo "R" nonostante il ruolo R non esista più.
          //             Per correggere dovrei aggiungere una colonna alla tabella tipologia_struttura per scriverci dentro la parola RESPONSABILE.
          //             Ma allora, tanto vale usare l'attuale colonna dato che è usata solo per questo scopo, e cioè solo per indicare se quella tipologia di pool è visibile al responsabile.
          //             Quindi, per ora, lascio il codice come è. non credo lo cambieremo mai.
          //           */
          //           tipologia.ruoli.some((ruolo) => ruolo === "R") &&
          //           !this.tipologie.some((t) => t.id === tipologia.id)
          //         ) {
          //           this.tipologie.push(tipologia);
          //         }
          //       });
          //     }
          //   });
          // }
          // this.tipologie = tipologie;
        } else {
          this.tipologie = null;
        }
      })
    );
  }

  ngAfterViewChecked() {
    this.setSlider();
  }

  ngOnDestroy() {
    this.subscriptions.forEach((s) => s.unsubscribe());
    this.subscriptions = [];
  }

  private setSlider() {
    const that = this;
    this.leftSlider.nativeElement.onmousedown = function (event: MouseEvent) {
      event.preventDefault();
      const totalX = that.ufficiContainer.nativeElement.offsetWidth;
      const offsetLeftSide = event.clientX - that.ufficiList.nativeElement.offsetWidth;
      document.onmouseup = function () {
        document.onmousemove = null;
        document.onmouseup = null;
      };
      document.onmousemove = function (e: MouseEvent) {
        e.preventDefault();
        const xLeft = e.clientX - offsetLeftSide;
        const ufficiListWidth = (xLeft * 100) / totalX;
        if (ufficiListWidth >= that.MIN_X_MAIL_FOLDER && ufficiListWidth < that.MAX_X_MAIL_FOLDER) {
          that.ufficiList.nativeElement.style.width = ufficiListWidth + "%";
        }
      };
    };
  }
}
