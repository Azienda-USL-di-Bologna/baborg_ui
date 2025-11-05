import { AfterViewChecked, ElementRef, OnDestroy, ViewChild } from "@angular/core";
import { filter, first, Observable, Subscription } from "rxjs";
import { UfficiService } from "../../uffici/uffici.service";
import { Component, OnInit } from "@angular/core";
import {
  Azienda,
  Struttura,
  TipologiaStruttura,
  AttributiStruttura,
  StrutturaService,
  TipologiaStrutturaService,
  KrintFilterOptions,
  PermessoEntitaStoredProcedure,
  CODICI_RUOLO,
  KRINT_TIPO_OGGETTO,
} from "@bds/internauta-model";
import { Confirmation, ConfirmationService, MessageService } from "primeng/api";
import { AdditionalDataDefinition } from "@bds/next-sdr";
import { JwtLoginService, UtenteUtilities } from "@bds/jwt-login";
import { Input } from "@angular/core";
import { Abilitazione } from "@bds/common-tools";
import { DataOrganigrammaMode } from "@bds/common-components";

@Component({
  selector: "dettaglio-ufficio",
  templateUrl: "./dettaglio-ufficio.component.html",
  styleUrls: ["./dettaglio-ufficio.component.scss"],
  standalone: false,
})
export class DettaglioUfficioComponent implements OnInit, OnDestroy, AfterViewChecked {
  public showLogs = false;
  public krintFilterOptions: KrintFilterOptions;
  public _tooltip: string;
  public _strutturaSelezionata: Struttura;
  public tipologiaSelezionata: TipologiaStruttura;
  public dataOrganigrammaMode = DataOrganigrammaMode.NOW;

  //public roles: string[] = ["R"];
  public permessiUtente: PermessoEntitaStoredProcedure[];
  private subscriptions: Subscription[] = [];
  @Input() tipologie: TipologiaStruttura[] = [];
  @Input() azienda: Azienda;
  @Input() utenteConnesso: UtenteUtilities;
  //@Input() predicatiUtente: string[];
  @ViewChild("slider") private slider: ElementRef;
  @ViewChild("gridContainer") private gridiContainer: ElementRef;
  @ViewChild("utentiGrid") private utentiGrid: ElementRef;
  private MIN_X: number = 20;
  private MAX_X: number = 80;
  public abilitazioni: Abilitazione[] = [
    Abilitazione.RESPONSABILE_UTENTE_STRUTTURA,
    Abilitazione.APPARTENENTE_A_POOL_DI_SEGRETERIA,
  ];

  constructor(
    public ufficiService: UfficiService,
    private strutturaService: StrutturaService,
    private tipologiaStrutturaService: TipologiaStrutturaService,
    private loginService: JwtLoginService,
    private messageService: MessageService,
    private confirmationService: ConfirmationService
  ) {
    this.subscriptions.push(
      this.ufficiService.aziendaEvent.subscribe((azienda: Azienda) => {
        this.azienda = azienda;
      })
    );
    this.subscriptions.push(
      this.loginService.loggedUser$.subscribe((utente: UtenteUtilities) => {
        if (utente) {
          this.utenteConnesso = utente;
        }
      })
    );
    this.subscriptions.push(
      this.tipologiaStrutturaService.getData().subscribe((tipologie) => {
        if (tipologie) {
          this.tipologie = tipologie.results;
          // this.predicatiUtente = this.utenteConnesso.getFluxPermissionByAzienda(this.azienda.codice);
          // console.log("questi sono i miei predicati: ", this.predicatiUtente);
          // if (this.utenteConnesso.isCA() == true || this.utenteConnesso.isSD() == true) {
          //   this.tipologie = tipologie.results;
          // } else {
          //   tipologie.results.forEach((tipologia: TipologiaStruttura) => {
          //     tipologia.predicati.forEach((predicato) => {
          //       if (this.predicatiUtente.some((predUtente) => predUtente == predicato)) {
          //         this.tipologie.push(tipologia);
          //       }
          //     });
          //     tipologia.ruoli.forEach((ruolo) => {
          //       if (
          //         this.utenteConnesso.isResponsabile() /* ex: this.utenteConnesso.hasRole(CODICI_RUOLO.R) == true */ &&
          //         /*
          //             gus:
          //             NB: Di seguito uso ancora il ruolo "R" nonostante il ruolo R non esista più.
          //             Per correggere dovrei aggiungere una colonna alla tabella tipologia_struttura per scriverci dentro la parola RESPONSABILE.
          //             Ma allora, tanto vale usare l'attuale colonna dato che è usata solo per questo scopo, e cioè solo per indicare se quella tipologia di pool è visibile al responsabile.
          //             Quindi, per ora, lascio il codice come è. non credo lo cambieremo mai.
          //           */
          //         tipologia.ruoli.some((ruolo) => ruolo === "R")
          //       ) {
          //         this.tipologie.push(tipologia);
          //       }
          //     });
          //   });
          // }
          // this.tipologie = tipologie;
        } else {
          this.tipologie = null;
        }
      })
    );
  }

  ngOnInit() {
    this.subscriptions.push(
      this.ufficiService.ufficioSelezionatoEvent.subscribe((ufficioSelezionato) => {
        this.showLogs = false;
        if (ufficioSelezionato) {
          this._strutturaSelezionata = ufficioSelezionato.idStrutturaPadre;
          this.tipologiaSelezionata = ufficioSelezionato.attributiStruttura
            ? ufficioSelezionato.attributiStruttura.idTipologiaStruttura
            : null;
        }
      })
    );
  }

  ngOnDestroy() {
    this.subscriptions.forEach((s) => s.unsubscribe());
    this.subscriptions = [];
  }

  ngAfterViewChecked() {
    if (this.slider) {
      this.setSlider();
    }
  }

  private setSlider() {
    const that = this;
    this.slider.nativeElement.onmousedown = function (event: MouseEvent) {
      event.preventDefault();
      const totalX = that.gridiContainer.nativeElement.offsetWidth;
      const offsetLeftSide = event.clientX - that.utentiGrid.nativeElement.offsetWidth;
      document.onmouseup = function () {
        document.onmousemove = null;
        document.onmouseup = null;
      };
      document.onmousemove = function (e: MouseEvent) {
        e.preventDefault();
        const xLeft = e.clientX - offsetLeftSide;
        const ufficiListWidth = (xLeft * 100) / totalX;
        if (ufficiListWidth >= that.MIN_X && ufficiListWidth < that.MAX_X) {
          that.utentiGrid.nativeElement.style.width = ufficiListWidth + "%";
        }
      };
    };
  }

  public handleTipologiaChange(event) {
    console.log("tipologia", event.value);
    const tipologia: TipologiaStruttura = event.value;
    if (
      this.ufficiService.ufficioSelected.attributiStruttura &&
      this.ufficiService.ufficioSelected.attributiStruttura.idTipologiaStruttura &&
      !!this.ufficiService.ufficioSelected.attributiStruttura.idTipologiaStruttura.associaStrutture &&
      tipologia.associaStrutture === false
    ) {
      this.confirmationService.confirm({
        message:
          "Stai inserendo una tipologia che non comprende l'associazione alle strutture, se prosegui le associazioni attuali andranno perse, vuoi proseguire?",
        accept: () => {
          this.salvaTipologia(tipologia);
        },
        reject: () => {
          this.tipologiaSelezionata = this.ufficiService.ufficioSelected.attributiStruttura.idTipologiaStruttura;
        },
      } as Confirmation);
    } else {
      this.salvaTipologia(tipologia);
    }
  }

  private salvaTipologia(tipologia: TipologiaStruttura) {
    let attributiStruttura: AttributiStruttura = this.ufficiService.ufficioSelected.attributiStruttura;
    if (!attributiStruttura) {
      attributiStruttura = new AttributiStruttura();
      this.ufficiService.ufficioSelected.attributiStruttura = attributiStruttura;
    }
    attributiStruttura.idTipologiaStruttura = {
      id: tipologia.id,
      version: tipologia.version,
    } as TipologiaStruttura;
    const ufficioDaAggiornare = {
      id: this.ufficiService.ufficioSelected.id,
      version: this.ufficiService.ufficioSelected.version,
      attributiStruttura: attributiStruttura,
    } as Struttura;
    let obs: Observable<any> = null;
    // se metto una tipologia che non prevede le associazioni alle strutture, allora svuoto le attuali associazioni
    if (!tipologia.associaStrutture) {
      const additionalData = new AdditionalDataDefinition("OperationRequested", "SvuotaStruttureConnesseUfficio");
      obs = this.strutturaService.patchHttpCall(
        ufficioDaAggiornare,
        this.ufficiService.ufficioSelected.id,
        this.ufficiService.selectdProjection,
        [additionalData]
      );
    } else {
      obs = this.strutturaService.patchHttpCall(
        ufficioDaAggiornare,
        this.ufficiService.ufficioSelected.id,
        this.ufficiService.selectdProjection,
        null
      );
    }
    this.subscriptions.push(
      obs.subscribe((ufficioSalvato) => {
        Object.assign(this.ufficiService.ufficioSelected, ufficioSalvato);
        this.ufficiService.manageUfficioSelection(ufficioSalvato);
        console.log("ufficioSalvatoSalvaTipologia:", ufficioSalvato);
      })
    );
  }

  public svuotaStruttura() {
    this.confirmationService.confirm({
      message: "Sei sicuro di voler svuotare la struttura?",
      accept: () => {
        this._strutturaSelezionata = null;
        this.salvaPadreUfficio(null);
      },
    });
  }

  public salvaPadreUfficio(event: any) {
    console.log("salvaPadreUfficio", event);
    if (event != null) {
      this._strutturaSelezionata = event;
      this.confirmationService.confirm({
        message: "Sei sicuro di voler assegnare il pool alla struttura <b>" + this._strutturaSelezionata.nome + "</b>?",
        accept: () => {
          const ufficioDaSalvare: Struttura = new Struttura();
          this._tooltip = this._strutturaSelezionata.nome;
          //Object.assign(ufficioDaSalvare, this.ufficiService.ufficioSelected);
          ufficioDaSalvare.id = this.ufficiService.ufficioSelected.id;
          ufficioDaSalvare.version = this.ufficiService.ufficioSelected.version;
          ufficioDaSalvare.idStrutturaPadre = {
            id: this._strutturaSelezionata.id,
            version: this._strutturaSelezionata.version,
          } as Struttura;
          this.subscriptions.push(
            this.strutturaService
              .patchHttpCall(ufficioDaSalvare, ufficioDaSalvare.id, this.ufficiService.selectdProjection, null)
              .subscribe(
                (ufficioSalvato) => {
                  Object.assign(this.ufficiService.ufficioSelected, ufficioSalvato);
                  console.log("ufficioSalvatoRitorno:", ufficioSalvato);
                  this.ufficiService.manageUfficioSelection(ufficioSalvato);
                  this.messageService.add({
                    key: "t-permessi",
                    severity: "success",
                    summary: "Struttura di appartenenza aggiornata",
                    detail: "Operazione andata a buon fine",
                  });
                },
                (err) => {
                  this.messageService.add({
                    key: "t-permessi",
                    severity: "error",
                    summary: "Errore in Struttura di appartenenza aggiornata",
                    detail: "Errore aggiornamento dati",
                  });
                }
              )
          );
        },
        reject: () => {
          this._strutturaSelezionata = this.ufficiService.ufficioSelected.idStrutturaPadre;
        },
      } as Confirmation);
    } else {
      this._strutturaSelezionata = null;
      const ufficioDaSalvare: Struttura = new Struttura();
      ufficioDaSalvare.id = this.ufficiService.ufficioSelected.id;
      ufficioDaSalvare.version = this.ufficiService.ufficioSelected.version;
      //Object.assign(ufficioDaSalvare, this.ufficiService.ufficioSelected);
      ufficioDaSalvare.idStrutturaPadre = null;
      this.subscriptions.push(
        this.strutturaService
          .patchHttpCall(ufficioDaSalvare, ufficioDaSalvare.id, this.ufficiService.selectdProjection, null)
          .subscribe((ufficioSalvato) => {
            Object.assign(this.ufficiService.ufficioSelected, ufficioSalvato);
            this.ufficiService.manageUfficioSelection(ufficioSalvato);
            console.log("ufficioSalvatoRitorno:", ufficioSalvato);
          })
      );
    }
  }

  public loadLogs() {
    this.krintFilterOptions = {
      codiciOperazioni: null,
      idOggetto: null,
      tipoOggetto: null,
      idUtente: null,
      idOggettoContenitore: this.ufficiService.ufficioSelected.id,
      tipoOggettoContenitore: KRINT_TIPO_OGGETTO.BABORG_UFFICIO,
      dataDa: null,
      dataA: null,
    } as KrintFilterOptions;
    this.showLogs = true;
  }

  public removeZoneFromTime(date: string): string {
    return date.replace(/\[\w+\/\w+\]$/, "");
  }

  public stamparoba(event) {
    console.log("ufficioSalvato:", this.ufficiService.ufficioSelected);
    console.log("tipologie:", this.tipologie);
    console.log("tipologiaSelezionata:", this.tipologiaSelezionata);
  }
}
