import { Injectable } from "@angular/core";
import {
  Azienda,
  AziendaService,
  BaseUrlType,
  getInternautaUrl,
  Massimario,
  OperazioneRegistroCreazione,
  RegistroCreazione,
  RegistroCreazioneService,
  Titolo,
  Versione,
} from "@bds/internauta-model";
import { BehaviorSubject, Observable, Subject, Subscription } from "rxjs";
import { ManageCsvService } from "../services/manage-csv.service";
import { Utils } from "../utils/utils";
import { BackendUtilityService, GenericTreeBds } from "@bds/common-tools";
import { JwtLoginService } from "@bds/jwt-login";
import { HttpClient, HttpParams } from "@angular/common/http";
import { ActivatedRoute } from "@angular/router";
import { MessageService, TreeNode } from "primeng/api";
import { FILTER_TYPES, FilterDefinition, FiltersAndSorts } from "@bds/next-sdr";
@Injectable({
  providedIn: "root",
})
export class TitolarioSharedService {
  constructor(
    protected http: HttpClient,
    private registroCreazioneService: RegistroCreazioneService,
    private loginService: JwtLoginService,
    private manageCsvService: ManageCsvService,
    private messageService: MessageService,
    private backendUtilityService: BackendUtilityService,
    private aziendaService: AziendaService,
    private genericTreeBds: GenericTreeBds
  ) {}

  public livelliAssociabiliAMassimarioParametroAzienda: number[] = [];
  public showTipologieDocumentali: boolean = false;

  private versione = new BehaviorSubject<Versione>(null);
  currentValueVersione$ = this.versione.asObservable();

  private idAzienda;

  public subscriptions: Subscription[] = [];

  private route: ActivatedRoute;
  private selectedTitolo = new BehaviorSubject<Titolo>(null);
  currentValueSelectedTitolo$ = this.selectedTitolo.asObservable();

  private selectedTitoloBozza = new BehaviorSubject<Titolo>(null);
  currentValuSelectedTitoloBozza$ = this.selectedTitoloBozza.asObservable();

  private titoloError = new BehaviorSubject<boolean>(null);
  currentValueTitoloError$ = this.titoloError.asObservable();

  private isOperazioneBloccanteInCorso = new BehaviorSubject<boolean>(null);
  isOperazioneBloccanteInCorso$ = this.isOperazioneBloccanteInCorso.asObservable();

  // private isTreeCorrenteRefreshing = new BehaviorSubject<boolean>(null);
  // currentValueIsTreeCorrenteRefreshing$ = this.isTreeCorrenteRefreshing.asObservable();

  // private isTreeBozzaRefreshing = new BehaviorSubject<boolean>(null);
  // currentValueIsTreeBozzaRefreshing$ = this.isTreeCorrenteRefreshing.asObservable();

  // private isTreeChiusiRefreshing = new BehaviorSubject<boolean>(null);
  // currentValueIsTreeChiusiRefreshing$ = this.isTreeCorrenteRefreshing.asObservable();

  private isTreeCorrenteRefreshing = new Subject<boolean>();

  private isTreeBozzaRefreshing = new Subject<boolean>();

  private isTreeChiusiRefreshing = new Subject<boolean>();

  private messageSubject = new Subject<string>();

  public tipiAlberoEnum = TipiAlbero;

  public operazioniEnum = OperazioneRegistroCreazione;

  // Observable per l'abbonamento
  message$ = this.messageSubject.asObservable();

  // Metodo per inviare dati
  sendMessage(receiver: string, key: string, object?: any) {
    this.messageSubject.next({ receiver: receiver, key: key, object: object } as any);
  }
  // Metodo per ricevere i dati come Observable
  getMessage() {
    return this.messageSubject.asObservable();
  }
  //titoloError

  public setTitoloError(value: boolean) {
    this.titoloError.next(value);
  }

  public getTitoloError() {
    return this.currentValueTitoloError$;
  }

  // isOperazioneBloccante

  public setIsOperazioneBloccanteInCorso(value: boolean) {
    this.isOperazioneBloccanteInCorso.next(value);
  }

  public getIsOperazioneBloccanteInCorso() {
    return this.isOperazioneBloccanteInCorso$;
  }

  //isTreeCorrenteRefreshing

  public setIsTreeCorrenteRefreshing(value: boolean) {
    this.isTreeCorrenteRefreshing.next(value);
  }

  public getIsTreeCorrenteRefreshing() {
    return this.isTreeCorrenteRefreshing.asObservable();
  }

  //isTreeBozzaRefreshing

  public setIsTreeBozzaRefreshing(value: boolean) {
    this.isTreeBozzaRefreshing.next(value);
  }

  public getIsTreebozzaRefreshing() {
    return this.isTreeBozzaRefreshing.asObservable();
  }

  //isTreeChiusiRefreshing

  public setIsTreeChiusiRefreshing(value: boolean) {
    this.isTreeChiusiRefreshing.asObservable();
  }

  public getIsTreeChiusiRefreshing() {
    return this.isTreeChiusiRefreshing.asObservable();
  }

  public donwloadCSVFileDialog(versioneSelezionata: Versione, idAzienda: number) {
    this.manageCsvService.downloadCsvTitolario(idAzienda, versioneSelezionata.id).subscribe(async (response) => {
      let data;
      await this.backendUtilityService.newDate(getInternautaUrl(BaseUrlType.Tools)).then((dataInt) => {
        data = dataInt;
      });
      const mes = data.getMonth() + 1;
      const mese = (mes > 9 ? "" : "0") + mes;
      const giorno = (data.getDate() > 9 ? "" : "0") + data.getDate();
      Utils.downLoadFile(
        response,
        "text/csv",
        "titolario.csv",
        /* data.getFullYear().toString() +
          "-" +
          mese.toString() +
          +"-" +
          giorno.toString() +
          "_" +
          data.getHours().toString() +
          "-" +
          data.getMinutes().toString() +
          "-" +
          data.getSeconds().toString() +
          ".csv", */
        false
      );
    });
  }

  public isLivelloAssociabileDirettamenteTipologieDocumentali(livello: number, idSelectedAzienda: number): boolean {
    let res = false;
    this.getLivelliAssociabiliAMassimarioParametroAzienda(idSelectedAzienda).forEach((currentValue: number) => {
      if (currentValue == livello) {
        res = true;
      }
    });
    return res;
  }

  public getLivelliAssociabiliAMassimarioParametroAzienda(idSelectedAzienda: number): number[] {
    let livelliAssociabiliAMassimarioParametroAzienda = [];
    this.loginService.loggedUser$.subscribe((a: any) => {
      const aziendaUtente: Azienda = a.utente.aziendeAttive.find((azienda) => {
        return azienda.id === idSelectedAzienda;
      });
      livelliAssociabiliAMassimarioParametroAzienda = JSON.parse(
        aziendaUtente.parametriAzienda.livelliTitolarioAssociabiliAMassimario
      );
    });

    return livelliAssociabiliAMassimarioParametroAzienda;
  }

  public saveRegistroCreazione(registroCreazioneDaSalvare: RegistroCreazione): Observable<any> {
    return this.registroCreazioneService.postHttpCall(registroCreazioneDaSalvare) as Observable<any>;
  }

  public saveRegistroCreazioneList(registroCreazioneDaSalvare: RegistroCreazione[], idAzienda: number): Observable<any> {
    const params: HttpParams = new HttpParams().set("idAzienda", idAzienda);
    return this.http.post(
      getInternautaUrl(BaseUrlType.Titolario) + "/" + "saveRegistroCreazioneList",
      registroCreazioneDaSalvare,
      { params: params }
    ) as Observable<any>;
  }

  public deleteRegistroCreazioneByIdTitoliAndOperazione(idTitoli: number[], operazione: string): Observable<any> {
    const params: HttpParams = new HttpParams().set("operazione", operazione);
    return this.http.post(
      getInternautaUrl(BaseUrlType.Titolario) + "/" + "deleteRegistroCreazioneByIdTitoliAndOperazione",
      { idTitoli: idTitoli },
      { params: params }
    ) as Observable<any>;
  }

  public hasTipologieDocumentaliAssociate(titolo: Titolo): boolean {
    const listaTipologieDocumentali: Massimario[] = titolo.idMassimarioTitolo;
    return listaTipologieDocumentali.length > 1;
  }

  public getSelectedAzienda(): Observable<any> {
    const idAzienda: number = +this.route.firstChild.snapshot.params["idazienda"];
    return this.aziendaService.getByIdHttpCall(idAzienda) as Observable<any>;
  }

  /*
   * Chiama funzione backend che, a partire dalla lista di titoli passati come parametro, torna solo
   * quelli che sono già presenti in versione bozza
   */
  public getNodiGiaPresentiBozza(
    nodiDaControllare: TreeNode[],
    idAzienda: number,
    includiFiglo: boolean,
    escludiDiramazioni: boolean = false,
    escludiConvergenze: boolean = false
  ): Observable<any> {
    const params: HttpParams = new HttpParams()
      .set("idAzienda", idAzienda)
      .set("includiFigli", includiFiglo)
      .set("escludiDiramazioni", escludiDiramazioni)
      .set("escludiConvergenze", escludiConvergenze);

    return this.http.post(
      getInternautaUrl(BaseUrlType.Titolario) + "/" + "getNodiGiaSpesiInAlberoBozzaFromArray",
      this.genericTreeBds.castToGenericTreeList(nodiDaControllare),
      { params: params }
    ) as Observable<any>;
  }

  /*
   * Chiama funzione backend che, a partire dalla da un titolo corrente passato come parametro, torna
   * le sue diramazioni verso l'albero bozza
   */
  public getRegistriCreazioneDiramazioneByIdTitolo(idTitolo: number, idAzienda: number, idVersione: number): Observable<any> {
    const filterAndSorts: FiltersAndSorts = new FiltersAndSorts();
    filterAndSorts.addFilter(new FilterDefinition("idTitoloSorgente", FILTER_TYPES.not_string.equals, idTitolo));
    filterAndSorts.addFilter(
      new FilterDefinition("operazione", FILTER_TYPES.not_string.equals, OperazioneRegistroCreazione.DIRAMAZIONE_PRINCIPALE)
    );
    filterAndSorts.addFilter(
      new FilterDefinition("operazione", FILTER_TYPES.not_string.equals, OperazioneRegistroCreazione.DIRAMAZIONE_SECONDARIA)
    );
    filterAndSorts.addFilter(new FilterDefinition("idAzienda", FILTER_TYPES.not_string.equals, idAzienda));
    filterAndSorts.addFilter(new FilterDefinition("idVersione", FILTER_TYPES.not_string.equals, idVersione));

    return this.registroCreazioneService.getData(
      "RegistroCreazioneWithIdTitoloDestinazioneAndIdTitoloSorgente",
      filterAndSorts
    ) as Observable<any>;
  }

  /*
   * Chiama funzione backend che, a partire dalla lista di titoli passati come parametro, torna solo
   * quelli che sono già presenti in chiusi
   */
  public getTitoliGiaChiusi(titoliDaControllare: TreeNode[], idAzienda: number): Observable<any> {
    const params: HttpParams = new HttpParams().set("idAzienda", idAzienda);
    return this.http.post(
      getInternautaUrl(BaseUrlType.Titolario) + "/" + "getTitoliGiaPresentiInAlberoChiusiFromList",
      this.genericTreeBds.castToGenericTreeList(titoliDaControllare),
      { params: params }
    ) as Observable<any>;
  }
  /*
   * Chiama funzione backend che aggiorna la classificazione, i livelli e i padri dei
   * titoli contenuti nell'albero passato come parametro
   */
  public updateAlberoTitoliHttpCall(genericTree: any, idAzienda: number): Observable<any> {
    const apiUrl = getInternautaUrl(BaseUrlType.Titolario) + "/" + "saveCambiamentiAlberoPostDragAndDrop";
    const params: HttpParams = new HttpParams().set("idAzienda", idAzienda);
    return this.http.post(apiUrl, genericTree, {
      params: params,
    }) as Observable<any>;
  }
  /*
   * Chiama funzione backend che converge uno o più titoli correnti su un titolo bozza
   */
  public convergiTitoliListSuTitoloBozza(
    nodiSorgente: TreeNode[],
    nodoDestinazione: TreeNode,
    idAzienda: number
  ): Observable<any> {
    const apiUrl = getInternautaUrl(BaseUrlType.Titolario) + "/" + "convergiTitoliList";
    const params: HttpParams = new HttpParams().set("idAzienda", idAzienda);
    return this.http.post(
      apiUrl,
      { nodiSorgente: nodiSorgente, nodoDestinazione: nodoDestinazione },
      {
        params: params,
      }
    ) as Observable<any>;
  }
  /*
   * Chiama funzione backend che dirama uno o più titoli correnti su un titolo bozza
   */
  public diramaTitoloSuTitoliBozza(
    nodoSorgente: TreeNode,
    nodiDestinazione: TreeNode[],
    nodoDiramazionePrincipale: TreeNode[],
    idAzienda: number
  ): Observable<any> {
    const apiUrl = getInternautaUrl(BaseUrlType.Titolario) + "/" + "diramaTitolo";
    const params: HttpParams = new HttpParams().set("idAzienda", idAzienda);
    return this.http.post(
      apiUrl,
      {
        nodoSorgente: nodoSorgente,
        nodiDestinazione: nodiDestinazione,
        nodoDiramazionePrincipale: nodoDiramazionePrincipale,
      },
      {
        params: params,
      }
    ) as Observable<any>;
  }

  /*
   * Chiama funzione backend che torna l'albero di titoli. A seconda del
   * tipo albero, chiama una diversa funzione che quindi torna un diverso tipo di albero
   */
  public getAlberoTitoliHttpCall(tipoAlbero: TipiAlbero, idAzienda: number, versione: Versione): Observable<any> {
    //in base alla tipologia di albero che sto mostrando stabilisco la funzione da chiamare sul controller
    let functionNameToCall = "";
    if (tipoAlbero == TipiAlbero.buildCorrente || tipoAlbero == TipiAlbero.view) {
      if (versione.stato === "OLD") {
        functionNameToCall = "getAlberoTitoliByVersione";
      } else {
        functionNameToCall = "getAlberoTitoliCorrente";
      }
    } else if (tipoAlbero == TipiAlbero.buildBozza) {
      functionNameToCall = "getAlberoTitoliBozza";
    } else if (tipoAlbero == TipiAlbero.buildChiusi) {
      functionNameToCall = "getAlberoTitoliChiusi";
    }
    const params: HttpParams = new HttpParams().set("idAzienda", idAzienda.toString()).set("idVersione", versione.id.toString());
    return this.http.get(getInternautaUrl(BaseUrlType.Titolario) + "/" + functionNameToCall, {
      params: params,
    }) as Observable<any>;
  }

  /*
   * Chiama funzione backend che ripristina i titoli da chiusi a corrente
   */
  public ripristinaTitoliChiusi(nodiDaRipristinare: TreeNode[], idAzienda: number, ancheFigli = false): Observable<any> {
    const apiUrl = getInternautaUrl(BaseUrlType.Titolario) + "/" + "ripristinaTitoli";
    const params: HttpParams = new HttpParams().set("idAzienda", idAzienda).set("ancheFigli", ancheFigli);
    return this.http.post(apiUrl, this.genericTreeBds.castToGenericTreeList(nodiDaRipristinare), {
      params: params,
    }) as Observable<any>;
  }

  /*
   * Chiama funzione backend che apre un nuovo titolo in
   * versione bozza, creando anche la riga nella tabella registrocreazione
   */
  public apriNuovoTitoloBozza(idAzienda: number, posizione: number = 0, nodoPadre?: TreeNode) {
    const apiUrl = getInternautaUrl(BaseUrlType.Titolario) + "/" + "apriNuovoTitoloBozza";
    const params: HttpParams = new HttpParams().set("idAzienda", idAzienda).set("posizione", posizione);
    const titPadre = nodoPadre ? this.genericTreeBds.castToGenericTreeSingleTreeNode(nodoPadre) : null;
    return this.http.post(apiUrl, titPadre, {
      params: params,
    }) as Observable<any>;
  }

  /*
   * Chiama funzione backend che copia una lista di titoli e li salva in versione bozza. Vengono create
   * anche le corrispondenti righe di apertura nella tabella registrocreazione
   */
  public copiaNodiToAlberoBozzaEscludendoGiaPresenti(
    nodiDaCopiare: any,
    idAzienda: number,
    posizioneIniziale?: number,
    nodoBozzaDentroCuiCopiare?: TreeNode
  ): Observable<any> {
    const apiUrl = getInternautaUrl(BaseUrlType.Titolario) + "/" + "copiaTitoliAndReturnPadriNodeList";
    const params: HttpParams = new HttpParams().set("idAzienda", idAzienda);
    return this.http.post(
      apiUrl,
      {
        listaNodiDaCopiare: this.genericTreeBds.castToGenericTreeList(nodiDaCopiare),
        nodoDentroCuiCopiare: nodoBozzaDentroCuiCopiare
          ? this.genericTreeBds.castToGenericTreeSingleTreeNode(nodoBozzaDentroCuiCopiare)
          : null,
        posizioneIniziale: posizioneIniziale,
      },
      {
        params: params,
      }
    ) as Observable<any>;
  }

  /**
   * Verifica la coerenza del titolario bozza.
   *
   * @param idVersioneTitolarioBozza - The ID of the draft titolario version to verify.
   * @returns An observable that emits the result of the coherence verification.
   */
  public verificaCoerenzaTitolarioBozza(idVersioneTitolarioBozza: number): Observable<VerificaCoerenzaResult> {
    const apiUrl = getInternautaUrl(BaseUrlType.Titolario) + "/" + "verificaCoerenzaTitolarioBozza";
    const params: HttpParams = new HttpParams().set("idVersioneTitolarioBozza", idVersioneTitolarioBozza);
    return this.http.get(apiUrl, {
      params: params,
    }) as Observable<VerificaCoerenzaResult>;
  }

  public avviaTitolario(idVersioneTitolarioBozza: number, dataAvvio: Date): Observable<Versione> {
    const apiUrl = getInternautaUrl(BaseUrlType.Titolario) + "/" + "avviaTitolario";
    const params: HttpParams = new HttpParams().set("idVersioneTitolarioBozza", idVersioneTitolarioBozza);
    return this.http.post(
      apiUrl,
      { dataAvvio: dataAvvio },
      {
        params: params,
      }
    ) as Observable<Versione>;
  }

  public annullaAvviamentoTitolario(idVersioneTitolarioBozza: number): Observable<Versione> {
    const apiUrl = getInternautaUrl(BaseUrlType.Titolario) + "/" + "annullaAvviamentoTitolario";
    const params: HttpParams = new HttpParams().set("idVersioneTitolarioBozza", idVersioneTitolarioBozza);
    return this.http.get(apiUrl, {
      params: params,
    }) as Observable<Versione>;
  }

  /*
   * Torna un booleano che indica se il nodo passato come parametro è
   * presente all'interno dei figli e nipoti di un altro nodo, compreso il nodo padre
   */
  public isPresenteSingoloNodoDentroAltroNodoConFigli(nodoDaCercare: TreeNode, nodoDentroCuiCercare: TreeNode): boolean {
    if (nodoDentroCuiCercare.data.object.id == nodoDaCercare.data.object.id) {
      return true;
    }
    if (nodoDentroCuiCercare.children && Array.isArray(nodoDentroCuiCercare.children)) {
      for (const nodoFiglioDentroCuiCercare of nodoDentroCuiCercare.children) {
        return this.isPresenteSingoloNodoDentroAltroNodoConFigli(nodoDaCercare, nodoFiglioDentroCuiCercare);
      }
    }
    return false;
  }

  public creaListaTitoliCarinaPerMessaggioUtente(listaNodi: TreeNode[]): string {
    let listaMessaggio = "";
    listaNodi.forEach((nodo) => {
      // let compresiFigli = "";
      // if (Array.isArray(nodo.children) && nodo.children.length > 0) {
      //   compresiFigli = " (compresi titoli figli)";
      // }

      listaMessaggio =
        listaMessaggio +
        "<span><li><label>[" +
        nodo.data.object.classificazione +
        "]</label> " +
        nodo.data.object.nome +
        "</li></span>";
    });
    return listaMessaggio;
  }
  /*
   * Controlla se se tutti  gli elementi dell'array passato come parametro sono presenti o meno anche tra i figli degli elementi stessi
   */
  public isNodoPresentePiuVolteCompresiFigli(arrayDaControllare: TreeNode[]) {
    let nodiFigli = [];
    for (const nodo of arrayDaControllare) {
      if (nodo.children && Array.isArray(nodo.children)) {
        for (const nodoFiglio of nodo.children) {
          nodiFigli.push(nodoFiglio);
        }
      }
    }
    let mappaPiattaFigli = this.getMapPiattaFromTreeNodeArray(arrayDaControllare);
    for (const nodo of arrayDaControllare) {
      if (mappaPiattaFigli.has(nodo.data.object.id)) {
        return true;
      }
    }
    return false;
  }

  private getMapPiattaFromTreeNodeArray(nodi: TreeNode[], primoGiro: boolean = true): Map<number, number> {
    let mappaPiatta = new Map();
    for (const nodo of nodi) {
      if (!primoGiro) {
        mappaPiatta.set(nodo.data.object.id, nodo.data.object.livello);
      }
      if (nodo.children && Array.isArray(nodo.children)) {
        mappaPiatta = new Map([...mappaPiatta].concat([...this.getMapPiattaFromTreeNodeArray(nodo.children, false)]));
      }
    }
    return mappaPiatta;
  }

  /*
   * funzione ricorsiva che restituisce l'array di tutti titoli contenuti in un nodo, tenendo conto volendo anche dei figli e dei nipoti, a partire dal nodo stesso (todo: esternalizzare funzione)
   */
  public getTitoliContenutiDentroNodoCompresiFigliNipoti(node: TreeNode, ancheFigli: boolean): Titolo[] {
    //titolo del nodo principale
    let listaTitoliContenuti = [];
    listaTitoliContenuti.push(node.data.object);
    let listaTitoliContenutiFigli = [];
    //titoli dei figli
    if (ancheFigli && Array.isArray(node.children)) {
      node.children.forEach((nodoChild) => {
        listaTitoliContenutiFigli = [...this.getTitoliContenutiDentroNodoCompresiFigliNipoti(nodoChild, ancheFigli)];
        listaTitoliContenuti = [...listaTitoliContenuti, ...listaTitoliContenutiFigli];
      });
    }
    return [...listaTitoliContenuti];
  }

  public getListaPiattaTitoliContenutiDentroListaNodi(nodi: TreeNode[], ancheFigli: boolean) {
    let listaFinaleTitoli = [];
    nodi.forEach((nodo) => {
      const titoliNodo = this.getTitoliContenutiDentroNodoCompresiFigliNipoti(nodo, ancheFigli);
      listaFinaleTitoli = [...listaFinaleTitoli, ...titoliNodo];
    });
    return listaFinaleTitoli;
  }

  public getListaNodiAppiattitaFromTreeNodeList(listaTreeNode: TreeNode[], ancheFigli: boolean) {
    let listaFinale = [];
    listaTreeNode.forEach((nodo) => {
      listaFinale = [...listaFinale, ...this.getListaAppiattitaFromSingleNode(nodo, ancheFigli)];
    });
    return listaFinale;
  }

  public getListaAppiattitaFromSingleNode(node: TreeNode, ancheFigli: boolean): Titolo[] {
    //titolo del nodo principale
    let listaNodiContenuti = [];
    let listaNodiContenutiFigli = [];
    let copiaNodo = { ...node } as TreeNode;
    if (!ancheFigli) {
      copiaNodo.children = [];
    }
    listaNodiContenuti.push(copiaNodo);
    if (ancheFigli) {
      //titoli dei figli
      if (Array.isArray(node.children)) {
        node.children.forEach((nodoChild) => {
          listaNodiContenutiFigli = [...this.getListaAppiattitaFromSingleNode(nodoChild, ancheFigli)];
          listaNodiContenuti = [...listaNodiContenuti, ...listaNodiContenutiFigli];
        });
      }
    }
    return [...listaNodiContenuti];
  }
}
export enum TipiAlbero {
  view = "view",
  buildCorrente = "build-corrente",
  buildBozza = "build-bozza",
  buildChiusi = "build-chiusi",
}

export enum Receivers {
  view = "view",
  buildCorrente = "build-corrente",
  buildBozza = "build-bozza",
  buildChiusi = "build-chiusi",
  titolarioBuild = "titolario-build",
}

export enum Messaggi {
  attivaModalitaSecgliDiramazione = "attivaModalitaSecgliDiramazione",
  aggiungiSelezioneDiramazione = "aggiungiSelezioneDiramazione",
  refreshAlbero = "refreshAlbero",
  aggiungiNuovoTitolo = "aggiungiNuovoTitolo",
  riapriNodo = "  annullaChiusuraNodo",
  avviaCopiaNodo = "avviaCopiaNodo",
  avviaChiudiNodo = "avviaChiudiNodo",
  convergiTitoliSelezionati = "convergiTitoliSelezionati",
  diramaTitoloSelezionato = "diramaTitoloSelezionato",
  avviaControlliEAttivaModalitaScegliPerConvergenza = "avviaControlliEAttivaModalitaScegliPerConvergenza",
  avviaControlliEAttivaModalitaScegliPerDiramazione = "avviaControlliEAttivaModalitaScegliPerDiramazione",
  annullaSceltaDestinazioneBozza = "annullaSceltaDestinazioneBozza",
  confermaSceltaDestinazioneConvergenza = "confermaSceltaDestinazioneConvergenza",
  confermaSceltaDestinazioneDiramazione = "confermaSceltaDestinazioneDiramazione",
  procediASceltaTitoloPerConvergenza = "procediASceltaTitoloPerConvergenza",
  procediASceltaTitoloPerDiramazione = "procediASceltaTitoloPerDiramazione",
  stopModalitaSelezioneConvergenzaDiramazione = "stopModalitaSelezioneConvergenzaDiramazione",
  setIsRefreshingTrue = "setIsRefreshingTrue",
  setIsRefreshingFalse = "setIsRefreshingFalse",
  getTitoliSelezionatiAlbero = "getTitoliSelezionatiAlbero",
  setTitoliSelezionatiAlbero = "setTitoliSelezionatiAlbero",
}

export enum CriteriDiCoerenza {
  verificaSuperata = "verificaSuperata",
  titoliSenzaDestinazione = "titoliSenzaDestinazione",
  classificazioniMancanti = "classificazioniMancanti",
  classificazioniDoppie = "classificazioniDoppie",
  nomiDoppi = "nomiDoppi",
  titoliUtilizzatiPiuVolte = "titoliUtilizzatiPiuVolte",
  titoliConPiuOrigini = "titoliConPiuOrigini",
}

export interface MiniTitolo {
  id: number;
  classificazione: string;
  nome: string;
}

type VerificaCoerenzaResultType = {
  [K in CriteriDiCoerenza]: MiniTitolo[];
};

export interface VerificaCoerenzaResult extends VerificaCoerenzaResultType {}
