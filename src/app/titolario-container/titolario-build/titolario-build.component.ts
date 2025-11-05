import { ConfirmationService, MessageService, TreeNode } from "primeng/api";
import { ChangeDetectorRef, Component, ElementRef, OnInit, ViewChild } from "@angular/core";
import { ActivatedRoute, ParamMap } from "@angular/router";
import { Subscription } from "rxjs";
import {
  BaseUrlType,
  BaseUrls,
  ENTITIES_STRUCTURE,
  OperazioneRegistroCreazione,
  RegistroCreazione,
  Titolo,
  Versione,
  VersioneService,
} from "@bds/internauta-model";
import {
  BatchOperation,
  BatchOperationTypes,
  FILTER_TYPES,
  FilterDefinition,
  FiltersAndSorts,
  NextSdrEntity,
} from "@bds/next-sdr";
import { Messaggi, Receivers, TipiAlbero, TitolarioSharedService, VerificaCoerenzaResult } from "../titolario-shared.service";
import { HttpErrorResponse } from "@angular/common/http";
import { GenericTreeBds } from "@bds/common-tools";
import { JwtLoginService } from "@bds/jwt-login";
import { Popover } from "primeng/popover";

@Component({
  selector: "app-titolario-build",
  templateUrl: "./titolario-build.component.html",
  styleUrls: ["./titolario-build.component.scss"],
  standalone: false,
})
export class TitolarioBuildComponent implements OnInit {
  @ViewChild("alberoTitoliCorrente", { read: ElementRef }) elemento!: ElementRef;
  @ViewChild("overlayPanel") op!: Popover;
  @ViewChild("button") myButton: ElementRef;
  public subscriptions: Subscription[] = [];
  public idAzienda: number;
  public versioneCorrente: Versione;

  public selectedNodesAlberoCorrente: TreeNode[];
  public selectedTitoloCorrente: Titolo;
  public selectedTitoloBozza: Titolo;

  public originTreeId: string;
  public versioneBozzaOStarting: Versione;
  public coerenzaTitolarioDialogVisible: boolean = false;
  public avviaTitolarioDialogVisible: boolean = false;
  public verificaCoerenzaResult: VerificaCoerenzaResult = {} as VerificaCoerenzaResult;
  public today: Date = new Date();
  public minDateCalendarAvvio: Date = new Date(this.today.setDate(this.today.getDate() + 1));
  public dateAvvioTitolario: Date = new Date(new Date().getFullYear() + 1 + "-01-01");
  public tipoAlberoBozza: TipiAlbero = TipiAlbero.buildBozza;
  public tipoAlberoChiusi: TipiAlbero = TipiAlbero.buildChiusi;
  public tipoAlberoCorrente: TipiAlbero = TipiAlbero.buildCorrente;
  public tipiAlberoEnum = TipiAlbero;
  public isOperazioneBloccanteInCorso: boolean = false;

  public nodiSorgenteConvergenzaDiramazione = [];
  public showDialogScegliTitoloDaAlberoBozza = true;
  public modalitaScegliTitoloPerConvergenza: boolean = false;
  public modalitaScegliTitoliPerDiramazione: boolean = false;
  public faseStarting: boolean = false;
  public oggettiTitoliSelezionatiDiramazione: { nodoTitoloDiramazione; isPrincipale }[] = [];
  public highlightedRow = {};
  public fadeOutRow = {};
  public infoNoteVisibili: boolean = false;

  constructor(
    private loginService: JwtLoginService,
    private changeDetector: ChangeDetectorRef,
    private route: ActivatedRoute,
    public titolarioSharedService: TitolarioSharedService,
    private versioneTitolarioSerivce: VersioneService,
    private messageService: MessageService,
    public confirmationService: ConfirmationService,
    private genericTreeBds: GenericTreeBds
  ) {}

  public selectedTitoloCorrenteReceived(titolo: Titolo) {
    this.selectedTitoloCorrente = titolo;
  }
  public selectedNodesAlberoCorrenteReceived(selectionCorrente) {
    this.selectedNodesAlberoCorrente = selectionCorrente;
  }
  public selectedTitoloBozzaReceived(titolo: Titolo) {
    this.selectedTitoloBozza = titolo;
  }

  ngOnInit(): void {
    this.subscriptions.push(
      this.route.paramMap.subscribe((params: ParamMap) => {
        this.idAzienda = +params.get("idazienda");

        this.initializeVersioneCorrente();
        this.initializeVersioneBozzaOStarting();
      })
    );

    this.subscriptions.push(
      this.titolarioSharedService.getMessage().subscribe((message: any) => {
        if (message.receiver == "titolario-build") {
          switch (message.key) {
            case Messaggi.annullaSceltaDestinazioneBozza:
              this.modalitaScegliTitoloPerConvergenza = false;
              this.modalitaScegliTitoliPerDiramazione = false;
              break;
            case Messaggi.avviaControlliEAttivaModalitaScegliPerConvergenza:
              if (message.object.length < 1) {
                this.toastFeedback("warn", "", "E' necessario selezionare almeno un titolo");
              } else {
                this.avviaControlloGiaChiusiPrimaDiConvergiODirama("convergi", message.object);
              }
              break;
            case Messaggi.avviaControlliEAttivaModalitaScegliPerDiramazione:
              if (message.object.length < 1) {
                this.toastFeedback("warn", "", "E' necessario selezionare almeno un titolo");
              } else {
                this.avviaControlloGiaChiusiPrimaDiConvergiODirama("dirama", message.object);
              }
              break;
            case Messaggi.confermaSceltaDestinazioneConvergenza:
              this.concludiConvergiTitoli(this.nodiSorgenteConvergenzaDiramazione, message.object);
              break;
            case Messaggi.avviaChiudiNodo:
              this.chiudiNodo(message.object);
              break;
            case Messaggi.riapriNodo:
              this.riapriNodi(message.object.nodiDaRiaprire, message.object.ancheFigli);
              break;
            case Messaggi.avviaCopiaNodo:
              //ricevo questo messaggio quando avviene click su icona 'copia' di un nodo singolo dell'albero corrente
              this.controllaNodiGiaPresentiEAvviaCopia(message.object);
              break;
            case Messaggi.attivaModalitaSecgliDiramazione:
              this.attivaModalitaScegliDiramazione();
              break;
            case Messaggi.aggiungiSelezioneDiramazione:
              let isPrincipale = false;
              let indexGiaPresente = this.oggettiTitoliSelezionatiDiramazione.findIndex((oggettoTrovato) => {
                return oggettoTrovato.nodoTitoloDiramazione.data.object.id == message.object.data.object.id;
              });

              let indexDaEvidenziare;

              if (this.oggettiTitoliSelezionatiDiramazione.length == 0) {
                isPrincipale = true;
              }
              const oggettoDiramazione = { nodoTitoloDiramazione: message.object, isPrincipale: isPrincipale };

              if (indexGiaPresente >= 0) {
                indexDaEvidenziare = indexGiaPresente;
                oggettoDiramazione.isPrincipale = this.oggettiTitoliSelezionatiDiramazione[indexDaEvidenziare].isPrincipale;
                this.oggettiTitoliSelezionatiDiramazione.splice(indexGiaPresente, 1, oggettoDiramazione);
              } else {
                this.oggettiTitoliSelezionatiDiramazione.push(oggettoDiramazione);

                // Ottiengo l'indice dell'ultima riga
                indexDaEvidenziare = this.oggettiTitoliSelezionatiDiramazione.length - 1;
              }
              // Imposto la riga appena aggiunta come evidenziata
              this.highlightedRow = indexDaEvidenziare;

              // Rimuovo l'evidenziazione dopo 2 secondi
              setTimeout(() => {
                this.fadeOutRow = indexDaEvidenziare;
                this.highlightedRow = null;
              }, 300);

              // Rimuovo la classe di sfumatura dopo 3 secondi (tempo per il fade-out)
              setTimeout(() => {
                this.fadeOutRow = null;
              }, 1000);
              break;
          }
        }
      })
    );

    //tengo aggiornato isOperazioneBloccante in corso
    this.subscriptions.push(
      this.titolarioSharedService.getIsOperazioneBloccanteInCorso().subscribe((res) => {
        this.isOperazioneBloccanteInCorso = res;
      })
    );
  }

  public initializeVersioneCorrente() {
    const filtersAndSorts = new FiltersAndSorts();

    filtersAndSorts.addFilter(new FilterDefinition("idAzienda", FILTER_TYPES.not_string.equals, this.idAzienda));
    //filtersAndSorts.addSort(new SortDefinition("dataInizio", SORT_MODES.desc));
    filtersAndSorts.addFilter(new FilterDefinition("stato", FILTER_TYPES.not_string.equals, "CURRENT"));

    this.subscriptions.push(
      this.versioneTitolarioSerivce.getData(null, filtersAndSorts, null).subscribe((res: { results: any[] }) => {
        if (res && res.results && res.results[0]) {
          this.versioneCorrente = res.results[0];
        } else {
          this.versioneCorrente = null;
        }
      })
    );
  }

  public initializeVersioneBozzaOStarting() {
    const filtersAndSorts = new FiltersAndSorts();

    filtersAndSorts.addFilter(new FilterDefinition("idAzienda", FILTER_TYPES.not_string.equals, this.idAzienda));
    //filtersAndSorts.addSort(new SortDefinition("dataInizio", SORT_MODES.desc));
    filtersAndSorts.addFilter(new FilterDefinition("stato", FILTER_TYPES.not_string.equals, "NEW"));
    filtersAndSorts.addFilter(new FilterDefinition("stato", FILTER_TYPES.not_string.equals, "STARTING"));

    this.subscriptions.push(
      this.versioneTitolarioSerivce.getData(null, filtersAndSorts, null).subscribe((res: { results: any[] }) => {
        if (res && res.results && res.results[0]) {
          this.versioneBozzaOStarting = res.results[0];

          this.faseStarting = this.versioneBozzaOStarting.stato == "STARTING";
          this.changeDetector.detectChanges();
        } else {
          this.versioneBozzaOStarting = null;
        }
      })
    );
  }

  /************  SEZ. COPIA  ***********/

  /*
   * Avvia la copia dei nodi. Se i nodi passati come parametri
   * hanno figli chiede all'utente se vuole copiare anche i figli.
   * La copia continuerà nelle funzioni procediCopiaNod() e concludiCopiaNodi()
   */
  private controllaNodiGiaPresentiEAvviaCopia(
    nodiDaCopiare: TreeNode[],
    posizioneIniziale?: number,
    nodoDentroCuiCopiare?: TreeNode
  ) {
    //sistemo i titoli selezionati perchè non ci può essere tra i padri selezionati il figlio di uno dei padri selezionati:

    this.subscriptions.push(
      this.titolarioSharedService.getNodiGiaPresentiBozza(nodiDaCopiare, this.idAzienda, false, false, false).subscribe((res) => {
        if (res) {
          if (res.listaNodiSpesi && res.listaNodiSpesi.length > 0) {
            const listaBellaNodiGiaSpesi = this.titolarioSharedService.creaListaTitoliCarinaPerMessaggioUtente(
              this.genericTreeBds.castToPrimengTreeNodeList(res.listaNodiSpesi)
            );
            const messaggio =
              "I seguenti titoli verranno esclusi dalla copia perchè sono già stati 'spesi' nel titolario bozza:<br>" +
              listaBellaNodiGiaSpesi;

            // tolgo dalla lista dei nodi da copiare quelli che sono già spesi e chiedo se si vuole procedere alla copia dei rimanenti
            for (const nodoGiaSpeso of res.listaNodiSpesi) {
              const indexTrovato = nodiDaCopiare.findIndex((nodoDaCopiare) => {
                return nodoDaCopiare.key == nodoGiaSpeso.key;
              });
              if (indexTrovato > -1) {
                nodiDaCopiare.splice(indexTrovato, 1);
              }
            }
            this.showConfirmDialogGiaPresentiInBozzaCopia(messaggio, nodiDaCopiare, posizioneIniziale, nodoDentroCuiCopiare);
          } else {
            this.controllaSePresentiFigliEAvviaCopiaNodi(nodiDaCopiare, posizioneIniziale, nodoDentroCuiCopiare);
          }
        }
      })
    );
  }

  private controllaSePresentiFigliEAvviaCopiaNodi(
    nodiDaCopiare: TreeNode[],
    posizioneIniziale?: number,
    nodoDentroCuiCopiare?: TreeNode
  ) {
    //controllo se sono presenti figli e in caso chiedo all'utente se vuole copiare anche i figli
    for (const nodoDaCopiare of nodiDaCopiare) {
      if (Array.isArray(nodoDaCopiare.children) && nodoDaCopiare.children.length > 0) {
        this.showConfirmDialogCopiaAncheFigli(nodiDaCopiare, posizioneIniziale, nodoDentroCuiCopiare);
        return;
      }
    }

    //se sono qua vuol dire che non ci sono nodi figli
    this.controllaSeGiaChiusiEProcediCopiaNodi(nodiDaCopiare, posizioneIniziale, nodoDentroCuiCopiare);
  }

  /*
   * Funzione che procede con la copia dei nodi (la copia viene prima avviata nella funzione avviaCopiaNodi()),
   * se uno o più nodi sono presenti tra i chiusi, allora chiedo se si vuole ripristinare, altrimenti concludo la copia
   */
  private controllaSeGiaChiusiEProcediCopiaNodi(
    listaNodi: TreeNode[],
    posizioneIniziale?: number,
    nodoDentroCuiCopiare?: TreeNode
  ) {
    this.subscriptions.push(
      this.titolarioSharedService.getTitoliGiaChiusi(listaNodi, this.idAzienda).subscribe((res) => {
        let nodiGiaChiusi = this.genericTreeBds.castToPrimengTreeNodeList(res);
        if (nodiGiaChiusi && nodiGiaChiusi.length > 0) {
          let messaggio = "";
          messaggio = "I seguenti titoli sono già chiusi, vuoi ripristinarli e proseguire con la copia?";
          messaggio =
            messaggio +
            this.titolarioSharedService.creaListaTitoliCarinaPerMessaggioUtente(
              this.titolarioSharedService.getListaNodiAppiattitaFromTreeNodeList(nodiGiaChiusi, true)
            );
          this.showConfirmDialogRipristinaTitoliCopia(
            listaNodi,
            nodiGiaChiusi,
            messaggio,
            posizioneIniziale,
            nodoDentroCuiCopiare
          );
        } else {
          this.concludiCopiaNodi(listaNodi, posizioneIniziale, nodoDentroCuiCopiare);
        }
      })
    );
  }

  /*
   * Ripristina una lista di nodi dai titoli chiusi e procede con la copia dgli stessi nell'albero bozza
   */
  private ripristinaEConcludiCopia(
    nodiDaCopiare: TreeNode[],
    nodiDaripristinare: TreeNode[],
    posizioneIniziale?: number,
    nodoDentroCuiCopiare?: TreeNode
  ) {
    this.subscriptions.push(
      this.titolarioSharedService.ripristinaTitoliChiusi(nodiDaripristinare, this.idAzienda, true).subscribe((res) => {
        //refresho l'albero chiusi
        this.titolarioSharedService.sendMessage(TipiAlbero.buildChiusi, Messaggi.refreshAlbero);
        //concludo copia titoli
        this.concludiCopiaNodi(nodiDaCopiare, posizioneIniziale, nodoDentroCuiCopiare);
      })
    );
  }

  /*
   * Conclude la copia dei titoli (iniziata nelle funzioni avviaCopiaNodi() e procediCopiaNodi())
   * Quando la copia è conclusa mostra all'utente il toast message
   */
  public concludiCopiaNodi(nodiDaCopiare: TreeNode[], posizioneIniziale?: number, nodoDentroCuiCopiare?: TreeNode) {
    this.titolarioSharedService.sendMessage(Receivers.buildBozza, Messaggi.setIsRefreshingTrue);
    if (nodiDaCopiare && nodiDaCopiare.length > 0) {
      //se sono qui almeno uno dei titoli è da copiare
      //chiamo la funzione che esegue la copia dei titoli
      this.subscriptions.push(
        this.titolarioSharedService
          .copiaNodiToAlberoBozzaEscludendoGiaPresenti(nodiDaCopiare, this.idAzienda, posizioneIniziale, nodoDentroCuiCopiare)
          .subscribe((res: any) => {
            const listaPiattaNodiEsclusi = this.titolarioSharedService.getListaNodiAppiattitaFromTreeNodeList(
              this.genericTreeBds.castToPrimengTreeNodeList(res.listaNodiEsclusiDallaCopia),
              true
            );
            const listaNodiPadriCopiati = this.genericTreeBds.castToPrimengTreeNodeList(res.listaNodiPadriCopiati);
            const listaPiattaNodiDaCopiare = this.titolarioSharedService.getListaNodiAppiattitaFromTreeNodeList(
              nodiDaCopiare,
              true
            );

            this.titolarioSharedService.sendMessage(TipiAlbero.buildBozza, Messaggi.refreshAlbero, {
              nodeToSelectAndReveal: listaNodiPadriCopiati[listaNodiPadriCopiati.length - 1],
            });
            this.titolarioSharedService.sendMessage(TipiAlbero.buildCorrente, Messaggi.refreshAlbero);
            this.titolarioSharedService.sendMessage(Receivers.buildBozza, Messaggi.setIsRefreshingFalse);
            if (listaPiattaNodiEsclusi.length > 0) {
              if (listaPiattaNodiEsclusi.length == listaPiattaNodiDaCopiare.length) {
                let messaggio = "";
                if (nodiDaCopiare.length == 1) {
                  messaggio =
                    "Il titolo selezionato era già presente nell'albero bozza, quindi non è stata eseguita alcuna copia (idem per i titoli figli)";
                } else {
                  messaggio =
                    "I titoli selezionati erano già presenti nell'albero bozza, quindi non è stata eseguita alcuna copia (idem per i titoli figli)";
                }
                this.toastFeedback("warn", "Copia titolo/i", messaggio);
              } else {
                this.toastFeedback(
                  "success",
                  "Copia titolo/i",
                  "Alcuni titoli erano già presenti nell'albero bozza, dunque sono stati copiati solo quelli mancanti"
                );
              }
            } else {
              this.toastFeedback("success", "Copia titolo/i", "Tutti i titoli selezionati sono stati copiati nell'albero bozza");
            }
          })
      );
    } else {
      this.titolarioSharedService.sendMessage(Receivers.buildBozza, Messaggi.setIsRefreshingFalse);
      this.toastFeedback("success", "Copia titolo/i", "Nessun titolo è stato copiato");
    }
  }

  donwloadCSVFileDialog() {
    // TODO: Commentare, mettere public o private e mettere spazi tra funzioni
    this.titolarioSharedService.donwloadCSVFileDialog(this.versioneBozzaOStarting, this.idAzienda);
  }

  public checkAskAndAvviaTitolario() {
    this.checkTitolario(() => {
      this.avviaTitolarioDialogVisible = true;
    });
  }

  /*********** SEZ. COVENRGI / DIRAMA ********/

  public attivaModalitaScegliDiramazione() {
    this.modalitaScegliTitoliPerDiramazione = true;
    this.oggettiTitoliSelezionatiDiramazione = [];
  }

  /*
   * attivo la modalità grafica per l'operazione convergenza
   */
  private attivaModalitaScegliPerConvergenza(nodiSorgente) {
    this.nodiSorgenteConvergenzaDiramazione = nodiSorgente;

    //dico anche a titolario-build di attivare la modalità seleziona-destinazione, che
    //oscura e disattiva alcune zone del componente
    this.modalitaScegliTitoloPerConvergenza = true;
    //dico all'albero bozza di procede alla scelta del tit su cui convergere, passandogli i nodi selezionati
    this.titolarioSharedService.sendMessage(TipiAlbero.buildBozza, Messaggi.procediASceltaTitoloPerConvergenza, nodiSorgente);
  }

  /*
   * attivo la modalità grafica per l'operazione diramazione
   */
  private attivaModalitaScegliPerDiramazione(nodoSorgente: TreeNode) {
    this.nodiSorgenteConvergenzaDiramazione = [];
    this.nodiSorgenteConvergenzaDiramazione.push(nodoSorgente);
    //pre-popolo la lista dei titoli su cui è diramare il titolo, con le diramazioni già presenti
    this.subscriptions.push(
      this.titolarioSharedService
        .getRegistriCreazioneDiramazioneByIdTitolo(nodoSorgente.data.object.id, this.idAzienda, this.versioneBozzaOStarting.id)
        .subscribe((res: any) => {
          if (res) {
            this.oggettiTitoliSelezionatiDiramazione = [];
            if (res.results.length > 0) {
              const registriDiramazionePreEsistenti: RegistroCreazione[] = res.results;
              for (let registroDiramazionePreesistente of registriDiramazionePreEsistenti) {
                const isPrincipale =
                  registroDiramazionePreesistente.operazione == OperazioneRegistroCreazione.DIRAMAZIONE_PRINCIPALE;
                // let nodoDiramazionePreesistente: TreeNode = ;
                // nodoDiramazionePreesistente.data = { object: registroDiramazionePreesistente.idTitoloDestinazione };
                this.oggettiTitoliSelezionatiDiramazione.push({
                  nodoTitoloDiramazione: { data: { object: registroDiramazionePreesistente.idTitoloDestinazione } },
                  isPrincipale: isPrincipale,
                });
              }
            }
            //dico anche a titolario-build di attivare la modalità seleziona-destinazione, che
            //oscura e disattiva alcune zone del componente
            this.modalitaScegliTitoliPerDiramazione = true;
          }
        })
    );
  }

  private avviaControlloGiaSpesiPrimaDiConvergiODirama(tipoOperazione: "convergi" | "dirama", nodiSorgente: TreeNode[]) {
    const nodiCoinvoltiOperazioneListaPiatta = this.titolarioSharedService.getListaNodiAppiattitaFromTreeNodeList(
      nodiSorgente,
      false
    );
    if (nodiSorgente.length > 0) {
      //CONTROLLO se i nodi sono già stati spesi

      this.subscriptions.push(
        this.titolarioSharedService
          .getNodiGiaPresentiBozza(nodiCoinvoltiOperazioneListaPiatta, this.idAzienda, false)
          .subscribe((res) => {
            if (res && res.listaNodiSpesi.length > 0) {
              let listaPiattaNodiGiaSpesi = this.genericTreeBds.castToPrimengTreeNodeList(res.listaNodiSpesi);
              //se sto diramando escludo le diramazioni perchè mi va bene che ce ne siano già
              if (tipoOperazione == "dirama") {
                if (res.listaNodiSpesiDiramazione) {
                  const listaPiattaNodiSpesiDiramazione = this.genericTreeBds.castToPrimengTreeNodeList(
                    res.listaNodiSpesiDiramazione
                  );
                  for (let nodoSpesoDiramazione of listaPiattaNodiSpesiDiramazione) {
                    const index = listaPiattaNodiGiaSpesi.findIndex((nodoSpeso) => {
                      return nodoSpeso.data.object.id == nodoSpesoDiramazione.data.object.id;
                    });
                    if (index >= 0) {
                      listaPiattaNodiGiaSpesi.splice(index, 1);
                    }
                  }
                }
              }
              const listaGiaSpesiMessaggio = this.titolarioSharedService.creaListaTitoliCarinaPerMessaggioUtente(
                this.titolarioSharedService.getListaNodiAppiattitaFromTreeNodeList(listaPiattaNodiGiaSpesi, false)
              );
              if (listaPiattaNodiGiaSpesi.length == nodiCoinvoltiOperazioneListaPiatta.length) {
                this.toastFeedback(
                  "warn",
                  "Operazione non possibile",
                  "I titoli selezionati sono già stati 'spesi' nell'albero bozza"
                );
              } else if (tipoOperazione == "convergi") {
                const messaggio =
                  "Attenzione: proseguendo, i seguenti titoli verranno esclusi dall'operazione in quanto sono già stati spesi nell'albero bozza:</br></br>" +
                  listaGiaSpesiMessaggio;
                this.showConfirmDialogGiaSpesiInBozza(messaggio, tipoOperazione, nodiSorgente);
              } else if (tipoOperazione == "dirama") {
                this.attivaModalitaScegliPerDiramazione(nodiSorgente[0]);
              }
            } else {
              if (tipoOperazione == "dirama") {
                this.attivaModalitaScegliPerDiramazione(nodiSorgente[0]);
              } else if (tipoOperazione == "convergi") {
                this.attivaModalitaScegliPerConvergenza(nodiSorgente);
              }
            }
          })
      );
    } else {
      //commento
      // const azione = tipoOperazione == "dirama" ? "diramare" : "convergere";
      // this.toastFeedback("warn", "", "Nessun titolo da " + azione);
    }
  }

  private avviaControlloGiaChiusiPrimaDiConvergiODirama(tipoOperazione: "convergi" | "dirama", nodiSorgente: TreeNode[]) {
    this.subscriptions.push(
      this.titolarioSharedService
        .getTitoliGiaChiusi(
          this.titolarioSharedService.getListaNodiAppiattitaFromTreeNodeList(nodiSorgente, false),
          this.idAzienda
        )
        .subscribe((res) => {
          let nodiGiaChiusi = this.genericTreeBds.castToPrimengTreeNodeList(res);
          if (nodiGiaChiusi && nodiGiaChiusi.length > 0) {
            let messaggio = "";
            messaggio = "I seguenti titoli sono già chiusi, vuoi ripristinarli e proseguire con l'operazione?</br></br>";
            messaggio =
              messaggio +
              this.titolarioSharedService.creaListaTitoliCarinaPerMessaggioUtente(
                this.titolarioSharedService.getListaNodiAppiattitaFromTreeNodeList(nodiGiaChiusi, true)
              );
            this.showConfirmDialogRipristinaTitoliConvergiDirama(tipoOperazione, nodiSorgente, nodiGiaChiusi, messaggio);
          } else {
            this.avviaControlloGiaSpesiPrimaDiConvergiODirama(tipoOperazione, nodiSorgente);
          }
        })
    );
  }

  private concludiConvergiTitoli(nodiSorgente: TreeNode[], nodoDestinazione: TreeNode) {
    //chiamo funzione condivisa che crea le convergenze (copia anche le tipologie ecc)
    this.subscriptions.push(
      this.titolarioSharedService
        .convergiTitoliListSuTitoloBozza(
          this.genericTreeBds.castToGenericTreeList(nodiSorgente, null, false),
          this.genericTreeBds.castToGenericTreeSingleTreeNode(nodoDestinazione),
          this.idAzienda
        )
        .subscribe((res) => {
          if (res) {
            this.modalitaScegliTitoloPerConvergenza = false;
            // this.titolarioSharedService.sendMessage(TipiAlbero.buildBozza, Messaggi.refreshAlbero, {
            //   nodeToSelectAndReveal: this.genericTreeBds.castToPrimengSingleTreeNode(res),
            // });
            this.titolarioSharedService.sendMessage(Receivers.buildBozza, Messaggi.stopModalitaSelezioneConvergenzaDiramazione);
            this.titolarioSharedService.sendMessage(TipiAlbero.buildBozza, Messaggi.refreshAlbero, {
              nodeToSelectAndReveal: this.genericTreeBds.castToPrimengSingleTreeNode(res),
            });
            this.titolarioSharedService.sendMessage(TipiAlbero.buildCorrente, Messaggi.refreshAlbero);
            //Avviso utente convergenza ok
            this.toastFeedback("success", "Operazione completata", "Convergenza registrata con successo");
          }
        })
    );
  }

  public concludiDiramazioneTitoli() {
    if (this.oggettiTitoliSelezionatiDiramazione.length < 2) {
      this.toastFeedback(
        "error",
        "Operazione non possibile",
        "E' necessario scegliere almeno 2 titoli per effettuare la diramazione"
      );
      return;
    }
    let nodiDestinazione = [];
    let nodoDiramazionePrincipale;
    for (const oggettoDestinazione of this.oggettiTitoliSelezionatiDiramazione) {
      nodiDestinazione.push(oggettoDestinazione.nodoTitoloDiramazione);
      if (oggettoDestinazione.isPrincipale) {
        nodoDiramazionePrincipale = oggettoDestinazione.nodoTitoloDiramazione;
      }
    }
    if (!nodoDiramazionePrincipale) {
      this.toastFeedback("error", "Operazione non possibile", "E' necessario impostare una diramazione come 'principale'");
      return;
    }

    this.subscriptions.push(
      this.titolarioSharedService
        .diramaTitoloSuTitoliBozza(
          this.genericTreeBds.castToGenericTreeSingleTreeNode(this.nodiSorgenteConvergenzaDiramazione[0]),
          this.genericTreeBds.castToGenericTreeList(nodiDestinazione),
          this.genericTreeBds.castToGenericTreeSingleTreeNode(nodoDiramazionePrincipale),
          this.idAzienda
        )
        .subscribe((res) => {
          if (res) {
            this.modalitaScegliTitoloPerConvergenza = false;
            this.titolarioSharedService.sendMessage(TipiAlbero.buildBozza, Messaggi.refreshAlbero, {
              nodeToSelectAndReveal: this.genericTreeBds.castToPrimengSingleTreeNode(res),
            });
            this.titolarioSharedService.sendMessage(TipiAlbero.buildCorrente, Messaggi.refreshAlbero);
            //Avviso utente diramazione ok
            this.toastFeedback("success", "Operazione completata", "Diramazione registrata con successo");
            this.modalitaScegliTitoliPerDiramazione = false;
          }
        })
    );
  }

  private annullaChiusuraEProcediOperazione(
    tipoOperazione: "convergi" | "dirama",
    nodiSorgente: TreeNode[],
    nodiDaRipristinare: TreeNode[],
    ancheFigli = false,
    mostraFeedback: boolean = false
  ) {
    this.subscriptions.push(
      this.titolarioSharedService.ripristinaTitoliChiusi(nodiDaRipristinare, this.idAzienda, ancheFigli).subscribe((res) => {
        if (mostraFeedback) {
          this.toastFeedback("success", "", "Operazione effettuata con successo");
        }
        this.titolarioSharedService.sendMessage(TipiAlbero.buildChiusi, Messaggi.refreshAlbero);
        this.avviaControlloGiaSpesiPrimaDiConvergiODirama(tipoOperazione, nodiSorgente);
      })
    );
  }

  /******* SEZ. CHIUDI TITOLI *************/

  private chiudiNodo(nodoCheVoglioChiudere: TreeNode) {
    this.titolarioSharedService.setIsOperazioneBloccanteInCorso(true);

    const nodiDaChiudere = [];
    nodiDaChiudere.push(nodoCheVoglioChiudere);
    //devo chiudere anche i figli e i nipoti. Su tutti i titoli faccio il controllo per capire se possono andare nell'albero chiusi
    this.controllaSePossibileChiudereTitoli(nodiDaChiudere);
  }
  /*
   *  Un titolo per essere chiuso non deve essere già nell'albero bozza. Questa funzione controlla e nel caso trovi dei titoli già usati
   *  nell'albero bozza mostra un dialog per avvisare l'utente, altrimenti procede all'aggiunta dei titoli nell'albero chiusi
   */
  public controllaSePossibileChiudereTitoli(nodiDaChiudere: TreeNode[]) {
    const listaPiattaNodiDaChiudere = this.titolarioSharedService.getListaNodiAppiattitaFromTreeNodeList(nodiDaChiudere, true);

    this.subscriptions.push(
      this.titolarioSharedService.getNodiGiaPresentiBozza(nodiDaChiudere, this.idAzienda, true).subscribe((res: any) => {
        if (res && res.listaNodiSpesi?.length > 0) {
          let nodiGiaSpesi: TreeNode[] = this.genericTreeBds.castToPrimengTreeNodeList(res.listaNodiSpesi);
          const listaPiattaNodiGiaSpesi = this.titolarioSharedService.getListaNodiAppiattitaFromTreeNodeList(nodiGiaSpesi, true);
          //se sono TUTTI stati spesi, toast message
          if (listaPiattaNodiGiaSpesi.length == listaPiattaNodiDaChiudere.length) {
            this.toastFeedback(
              "warn",
              "Operazione non possibile",
              "I titoli selezionati sono già stati 'spesi' nell'albero bozza"
            );
            //riattivo l'icona chiudi
            this.titolarioSharedService.setIsOperazioneBloccanteInCorso(false);
            //l'operazione di chiusura termina qui
            return;
          }
          //se qualcuno è stato speso, dialog message
          //creo messaggio utente
          let messaggio =
            "Attenzione: i seguenti titoli verranno esclusi dall'operazione in quanto sono già stati 'spesi' albero bozza: <br><br>";
          messaggio = messaggio + this.titolarioSharedService.creaListaTitoliCarinaPerMessaggioUtente(listaPiattaNodiGiaSpesi);
          listaPiattaNodiGiaSpesi.forEach((nodoGiaPresente) => {
            const index = listaPiattaNodiDaChiudere.findIndex((nodoDaChiudere) => {
              return nodoDaChiudere.key == nodoGiaPresente.key;
            });
            listaPiattaNodiDaChiudere.splice(index, 1);
          });
          this.showConfirmDialogGiaPresentiInBozzaChiudi(messaggio, listaPiattaNodiDaChiudere);
        } else {
          this.portaTitoliInChiusura(listaPiattaNodiDaChiudere);
        }
      })
    );
  }

  /*
   * Salva a db registri creazione con operazione CHIUSURA, in questo modo i corrispondenti titoli compariranno tra i titoli in chiusura
      TODO: Qua forse bisognava fare una batch e non serviva usare un controller custom.
   */
  public portaTitoliInChiusura(listaPiattaNodiDaChiudere: TreeNode[]) {
    const titoliDaChiudere: Titolo[] = this.titolarioSharedService.getListaPiattaTitoliContenutiDentroListaNodi(
      listaPiattaNodiDaChiudere,
      false
    );
    //creo lista registri creaz da salvare
    let registriCreazioneDaSalvare: RegistroCreazione[] = [];
    let idAzienda = this.route.snapshot.queryParamMap.get("idAzienda");
    this.loginService.loggedUser$.subscribe((a: any) => {
      const persona = a.utente.idPersona;
      titoliDaChiudere.forEach((t) => {
        const registroCreazione = {
          operazione: OperazioneRegistroCreazione.CHIUSURA,
          idTitoloSorgente: t,
          idTitoloDestinazione: null,
          idVersione: t.idVersione,
          idAzienda: t.idAzienda,
        } as RegistroCreazione;
        registriCreazioneDaSalvare.push(registroCreazione);
      });
      //salvo la lista
      this.subscriptions.push(
        this.titolarioSharedService.saveRegistroCreazioneList(registriCreazioneDaSalvare, this.idAzienda).subscribe((res) => {
          console.log(res);
          this.toastFeedback("success", "", "Operazione effettuata con successo");
          //invio messaggio all'albero dei chiusi di refreshare
          this.titolarioSharedService.sendMessage(TipiAlbero.buildChiusi, Messaggi.refreshAlbero);
          this.titolarioSharedService.sendMessage(TipiAlbero.buildCorrente, Messaggi.refreshAlbero);
          this.titolarioSharedService.setIsOperazioneBloccanteInCorso(false);
        })
      );
    });
  }

  /**
   * Si occupa di rimuovere l'operazione di chiusura dal nodo selezionato e dagli eventuali figli e nipoti
   * @param nodiDaRiaprire
   */
  private riapriNodi(nodiDaRiaprire: TreeNode[], ancheFigli = false) {
    this.subscriptions.push(
      this.titolarioSharedService.ripristinaTitoliChiusi(nodiDaRiaprire, this.idAzienda, ancheFigli).subscribe((res) => {
        this.toastFeedback("success", "", "Operazione effettuata con successo");
        this.titolarioSharedService.sendMessage(TipiAlbero.buildChiusi, Messaggi.refreshAlbero);
        this.titolarioSharedService.sendMessage(TipiAlbero.buildCorrente, Messaggi.refreshAlbero);
      })
    );
  }

  /********** SEZ. CONFIRM DIALOGS ***********/

  /*
   * Mostra il confirm dialog per avvisare della presenza nell'albero bozza di alcuni titoli che si vogliono copiare
   */
  private showConfirmDialogGiaPresentiInBozzaCopia(
    messaggio: string,
    nodiDaCopiare: TreeNode[],
    posizioneIniziale?: number,
    nodoDentroCuiCopiare?: TreeNode
  ) {
    this.confirmationService.confirm({
      key: "titoliGiaPresentiBozzaDialogKey",
      message: messaggio,
      header: "Conferma azione",
      icon: "pi pi-exclamation-triangle",
      accept: () => {
        this.controllaSePresentiFigliEAvviaCopiaNodi(nodiDaCopiare, posizioneIniziale, nodoDentroCuiCopiare);
      },
      reject: () => {},
    });
  }
  /*
   * Mostra il confirm dialog per chiedere se si vuole copiare i figli
   */
  private showConfirmDialogCopiaAncheFigli(
    nodiDaCopiare: TreeNode[],
    posizioneIniziale?: number,
    nodoDentroCuiCopiare?: TreeNode
  ) {
    this.confirmationService.confirm({
      key: "copiaAncheFigliDialogKey",
      message: "Vuoi copiare anche i titoli figli?",
      header: "Copia Titolo",
      icon: "pi pi-exclamation-triangle",
      accept: () => {
        //  se tra i nodi selezionati c'è un nodo e, contemporaneamente, il padre o il nonno di quel nodo, interrompo l'operazione, perchè
        // verrebbe copiato due volte o comunque in maniera non corretta (facciamo così per semplicità)
        if (this.titolarioSharedService.isNodoPresentePiuVolteCompresiFigli(nodiDaCopiare)) {
          this.toastFeedback(
            "error",
            "Operazione non possibile",
            "Non è possibile effettuare l'operazione in quanto hai selezionato un titolo e, contemporaneamente, un suo figlio o nipote. Rimuovi dalla selezione uno dei due titoli."
          );
          return;
        }
        this.controllaSeGiaChiusiEProcediCopiaNodi(nodiDaCopiare, posizioneIniziale, nodoDentroCuiCopiare);
      },
      reject: () => {
        nodiDaCopiare = this.svuotaFigliTreeNodeList(nodiDaCopiare);
        this.controllaSeGiaChiusiEProcediCopiaNodi(nodiDaCopiare, posizioneIniziale, nodoDentroCuiCopiare);
      },
    });
  }

  /*
   * Funzione che chiama il dialog che chiede se ripristinare figli chiusi primma di fare una copia
   */
  private showConfirmDialogRipristinaTitoliCopia(
    nodiDaCopiare: TreeNode[],
    nodiDaRipristinare: TreeNode[],
    messaggio: string,
    posizioneIniziale?: number,
    nodoDentroCuiCopiare?: TreeNode
  ) {
    this.confirmationService.confirm({
      key: "ripristinaTitoliChiusiInCopiaDialogKey",
      message: messaggio,
      header: "Conferma azione",
      icon: "pi pi-exclamation-triangle",
      accept: () => {
        this.ripristinaEConcludiCopia(nodiDaCopiare, nodiDaRipristinare, posizioneIniziale, nodoDentroCuiCopiare);
      },
      reject: () => {
        nodiDaRipristinare.forEach((nodoDaRipristinare) => {
          const index = nodiDaCopiare.findIndex((nodoDaCopiare) => {
            return nodoDaCopiare.key == nodoDaRipristinare.key;
          });
          nodiDaCopiare.splice(index, 1);
        });
        this.concludiCopiaNodi(nodiDaCopiare, posizioneIniziale, nodoDentroCuiCopiare);
      },
    });
  }
  /*
   * Funzione che chiama il dialog che chiede se ripristinare figli chiusi primma di fare convergi o dirama
   */
  private showConfirmDialogRipristinaTitoliConvergiDirama(
    tipoOperazione: "convergi" | "dirama",
    nodiSorgente: TreeNode[],
    nodiDaRipristinare: TreeNode[],
    messaggio: string
  ) {
    this.confirmationService.confirm({
      key: "ripristinaTitoliChiusiInCopiaDialogKey",
      message: messaggio,
      header: "Conferma azione",
      icon: "pi pi-exclamation-triangle",
      accept: () => {
        this.annullaChiusuraEProcediOperazione(tipoOperazione, nodiSorgente, nodiDaRipristinare, false);
      },
      reject: () => {
        nodiDaRipristinare.forEach((nodoDaRipristinare) => {
          const index = nodiSorgente.findIndex((nodoDaCopiare) => {
            return nodoDaCopiare.key == nodoDaRipristinare.key;
          });
          nodiSorgente.splice(index, 1);
        });
        this.avviaControlloGiaSpesiPrimaDiConvergiODirama(tipoOperazione, nodiSorgente);
      },
    });
  }

  /*
   * Mostra il confirm dialog per avvisare della presenza nell'albero bozza di alcuni titoli che si vogliono mettere nell'albero dei titoli chiusi
   */
  private showConfirmDialogGiaSpesiInBozza(
    messaggio: string,
    tipoOperazione: "convergi" | "dirama",
    nodiSorgente: TreeNode[],
    nodiGiaSpesiDiramazione?: TreeNode[]
  ) {
    this.confirmationService.confirm({
      key: "titoliGiaSpesiDuringConvergiKey",
      message: messaggio,
      header: "Conferma azione",
      icon: "pi pi-exclamation-triangle",
      accept: () => {
        if (tipoOperazione == "convergi") {
          this.attivaModalitaScegliPerConvergenza(nodiSorgente);
        } else if (tipoOperazione == "dirama") {
          this.attivaModalitaScegliPerDiramazione(nodiSorgente[0]);
        }
      },
      reject: () => {},
    });
  }
  /*
   * Mostra il confirm dialog per avvisare della presenza nell'albero bozza di alcuni titoli che si vogliono mettere nell'albero dei titoli chiusi
   */
  private showConfirmDialogGiaPresentiInBozzaChiudi(messaggio: string, listaPiattaNodiDaChiudere: TreeNode[]) {
    this.confirmationService.confirm({
      key: "titoliGiaPresentiBozzaDialogKey",
      message: messaggio,
      header: "Conferma azione",
      icon: "pi pi-exclamation-triangle",
      accept: () => {
        this.portaTitoliInChiusura(listaPiattaNodiDaChiudere);
      },
      reject: () => {
        this.titolarioSharedService.setIsOperazioneBloccanteInCorso(false);
        this.titolarioSharedService.sendMessage(Receivers.buildChiusi, Messaggi.refreshAlbero, {
          nodeToSelectAndReveal: this.selectedNodesAlberoCorrente[this.selectedNodesAlberoCorrente.length - 1],
        });
        //to do lastSelectedNode
      },
    });
  }
  public toastFeedback(severity: "error" | "success" | "warn" | "info", summary: string, detail: string) {
    this.messageService.add({
      key: "toastFeedback",
      severity: severity,
      summary: summary,
      detail: detail,
    });
  }

  public avviaTitolario() {
    this.titolarioSharedService.avviaTitolario(this.versioneBozzaOStarting.id, this.dateAvvioTitolario).subscribe(
      (res: Versione) => {
        this.faseStarting = true;
        this.toastFeedback(
          "success",
          "Avvio titolario",
          `La richiesta di avvio titolario è stata presa in carico. Il titolario verrà avviato in data ${this.dateAvvioTitolario.toLocaleDateString()}`
        );
        this.versioneBozzaOStarting = res;
      },
      (error: HttpErrorResponse) => {
        this.toastFeedback(
          "error",
          "Avvio titolario",
          `La richiesta di avvio titolario non è stata presa in carico. Contattare babelcare.`
        );
      }
    );
  }

  public annullaAvviamentoTitolario(): void {
    this.confirmationService.confirm({
      key: "titoliGiaSpesiDuringConvergiKey",
      message: "Proseguendo, il titolario non verrà avviato. Sei sicuro di voler annullare l'avvio del titolario?",
      header: "Conferma azione",
      icon: "pi pi-exclamation-triangle",
      accept: () => {
        this.titolarioSharedService.annullaAvviamentoTitolario(this.versioneBozzaOStarting.id).subscribe(
          (res: Versione) => {
            this.toastFeedback(
              "success",
              "Avvio titolario",
              `La richiesta di annullamento è andata a buon fine. L'avvio del titolario è stato annullato.`
            );
            this.versioneBozzaOStarting = res;
            this.faseStarting = false;
          },
          (error: HttpErrorResponse) => {
            this.toastFeedback(
              "error",
              "Annulla avviamento titolario",
              `La richiesta di annullamento dell'avvio titolario non è andata a buon fine. Contattare babelcare.`
            );
          }
        );
      },
      reject: () => {},
    });
  }

  /************  SEZ. EVENTI  ************/

  public onClickStarIconOperazionenDiramazionePopup(item) {
    for (let oggettoLista of this.oggettiTitoliSelezionatiDiramazione) {
      if (oggettoLista.nodoTitoloDiramazione.data.object.id == item.nodoTitoloDiramazione.data.object.id) {
        oggettoLista.isPrincipale = true;
      } else {
        oggettoLista.isPrincipale = false;
      }
    }
  }

  public onClickRemoveDiramazioneDaElencoPopupDiramazione(item) {
    // if (item.isPrincipale) {
    //   this.toastFeedback(
    //     "error",
    //     "Operazione non consentita",
    //     "Non è possibile rimuovere la diramazione principale (si ricorda che è possibile cambiare la diramazione principale attraverso l'apposita icona) "
    //   );
    //   return;
    // }
    const index = this.oggettiTitoliSelezionatiDiramazione.findIndex((itemTrovato) => {
      return itemTrovato.nodoTitoloDiramazione.data.object.id == item.nodoTitoloDiramazione.data.object.id;
    });
    this.oggettiTitoliSelezionatiDiramazione.splice(index, 1);
  }

  public onClickCopiaIcon() {
    // this.titolarioSharedService.sendMessage(TipiAlbero.buildCorrente, Messaggi.copiaTitoliSelezionati);

    if (this.selectedNodesAlberoCorrente.length > 0) {
      this.controllaNodiGiaPresentiEAvviaCopia(this.selectedNodesAlberoCorrente);
    } else {
      this.toastFeedback("warn", "", "Devi selezionare almeno un titolo");
    }
  }

  public onClickAggiungiNuovoTitoloGenericIcon() {
    this.titolarioSharedService.sendMessage(TipiAlbero.buildBozza, Messaggi.aggiungiNuovoTitolo);
  }

  public onNodeDragStart(event: any) {
    const treeId = (event.currentTarget as HTMLElement).id;
    this.originTreeId = treeId;
    this.changeDetector.detectChanges();
  }

  private svuotaFigliTreeNodeList(treeNodeList: TreeNode[]): TreeNode[] {
    let listaSenzaFigli: TreeNode[] = [];
    treeNodeList.forEach((nodo) => {
      listaSenzaFigli.push(this.svuotaFigliSingleTreeNode(nodo));
    });

    return listaSenzaFigli;
  }

  public svuotaFigliSingleTreeNode(node: TreeNode): TreeNode {
    let copiaNodoSenzaFigli: TreeNode = { ...node } as TreeNode;
    copiaNodoSenzaFigli.children = [];
    return copiaNodoSenzaFigli;
  }

  public onClickAnnullaOperazioneDiramazione() {
    this.modalitaScegliTitoliPerDiramazione = false;
  }

  public onClickConvergiMultiIcon() {
    this.titolarioSharedService.sendMessage(Receivers.buildCorrente, Messaggi.convergiTitoliSelezionati);
  }

  public onClicDiramaHeaderIcon() {
    this.titolarioSharedService.sendMessage(Receivers.buildCorrente, Messaggi.diramaTitoloSelezionato);
  }

  public checkTitolario(exeIfCoerenzaIsOk?: () => void) {
    this.titolarioSharedService
      .verificaCoerenzaTitolarioBozza(this.versioneBozzaOStarting.id)
      .subscribe((res: VerificaCoerenzaResult) => {
        console.log(res);
        if (exeIfCoerenzaIsOk && res.verificaSuperata) {
          exeIfCoerenzaIsOk();
        } else {
          this.verificaCoerenzaResult = res;
          this.coerenzaTitolarioDialogVisible = true;
        }
      });
  }

  public salvaNote(event: any, note: string): void {
    const batchOperations: BatchOperation[] = [];
    batchOperations.push({
      operation: BatchOperationTypes.UPDATE,
      entityPath: BaseUrls.get(BaseUrlType.Titolario) + "/" + ENTITIES_STRUCTURE.titolario.versione.path,
      id: this.versioneBozzaOStarting.id,
      entityBody: {
        id: this.versioneBozzaOStarting.id,
        note: note,
        version: this.versioneBozzaOStarting.version,
      } as NextSdrEntity,
    } as BatchOperation);
    this.versioneTitolarioSerivce.batchHttpCall(batchOperations).subscribe((res) => {
      this.versioneBozzaOStarting.note = res.results[0].note;
      this.infoNoteVisibili = false;
    });
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach((s) => s.unsubscribe());
    this.subscriptions = [];
  }
}
