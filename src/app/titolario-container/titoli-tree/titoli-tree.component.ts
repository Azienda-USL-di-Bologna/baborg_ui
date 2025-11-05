import { ElementRef, Component, ViewChild, ChangeDetectorRef, OnDestroy, Input, EventEmitter, Output } from "@angular/core";
import { OnInit } from "@angular/core";
import { Titolo, Versione, BaseUrls, BaseUrlType, ENTITIES_STRUCTURE } from "@bds/internauta-model";
import { ConfirmationService, TreeNode, MenuItem, MessageService } from "primeng/api";
import { ContextMenu } from "primeng/contextmenu";
import { HttpClient } from "@angular/common/http";
import { Subscription } from "rxjs";
import { Messaggi, Receivers, TipiAlbero, TitolarioSharedService } from "../titolario-shared.service";
import { TitoloService } from "@bds/internauta-model";
import { GenericTreeBds } from "@bds/common-tools";
import { Tree, TreeNodeContextMenuSelectEvent } from "primeng/tree";
import { BatchOperation, BatchOperationTypes, NextSdrEntity } from "@bds/next-sdr";

@Component({
  selector: "titoli-tree",
  templateUrl: "./titoli-tree.component.html",
  styleUrls: ["./titoli-tree.component.scss"],
  standalone: false,
})
export class TitoliTreeComponent implements OnInit, OnDestroy {
  @ViewChild("inputedit", { static: false }) inputEdit!: ElementRef;
  @ViewChild("xxxx") xxxx!: any;
  @ViewChild("cm") cm!: ContextMenu;
  @ViewChild("treeTitoli", { read: ElementRef }) albertoTitoliElementRef!: ElementRef;
  @ViewChild("overlayPanel", { read: ElementRef }) op!: ElementRef;
  @ViewChild("overlayPanel") op2!: any;
  @ViewChild("treeTitoli") prova!: Tree;

  constructor(
    private titoloService: TitoloService,
    protected http: HttpClient,
    public titolarioSharedService: TitolarioSharedService,
    private genericTreeBds: GenericTreeBds,
    private changeDetector: ChangeDetectorRef,
    public confirmationService: ConfirmationService,
    private messageService: MessageService
  ) {}

  public editMode: boolean = false;
  // public filteredNodes: TreeNode[];
  public alberoTitoli: TreeNode[] = []; //lista dei titoli nell'albero
  private _selectedVersione: Versione;
  private _idAzienda: number;
  public subscriptions: Subscription[] = [];
  public searchResults: TreeNode[] = []; //array con i risultati della ricerca
  public selectedResult: TreeNode;
  public editingNode: TreeNode; //quando rinomino un titolo, questa è la variabile che contiene il titolo in modifica
  public editingNodeOriginal: TreeNode; //quando rinomino un titolo, questa è la variabile che contiene il bacup del titolo prima dela modifica
  public selectedNodeContextMenu: TreeNode; //nodo su cui è aperto il context menu

  public selectionMode: "single" | "multiple" | "checkbox" = "single";
  private _tipoAlbero: TipiAlbero = TipiAlbero.view; // questo componente viene usato per più scopi, il tipoAlbero indentifica quale scopo ha l'istanza in questione

  public hoveredNode: TreeNode; //contiene il nodo su cui è posizionato il mouse
  public itemsContextMenu: MenuItem[] = [];

  private _readOnly: boolean = false;
  private _alwaysReadOnly: boolean = false;

  public trascinamentoInCorso: boolean = false; //TO DO completare il drag and drop tra alberi

  //variabili che regolano la visibilità dei pulsanti nel context menù
  private showNuovoTitoloContextMenu: boolean = false;
  private showDiramaContextMenu: boolean = false;
  private showConvergiContextMenu: boolean = false;
  private showChiudiContextMenu: boolean = false;
  private showEliminaContextMenu: boolean = false;

  //variabili che regolano la visibilità dei pulsanti in-line sul singolo nodo dell'albero
  public showNuovoTitoloInline: boolean = false;
  public showChiudiInline: boolean = false;
  public showCopiaTitoloInline: boolean = false;
  public showEliminaInline: boolean = false;
  public showRinominaInline: boolean = false;
  public showAnnullaChiusura: boolean = false; //solo per albero chiusi

  //variabili che regolano il funzionamento dei drag and drop
  public _draggableNodes: boolean = false;
  public _droppableNodes: boolean = false;
  public _draggableScope: string[] = [];
  public _droppableScope: string[] = [];

  // public selectedAzienda: Azienda;

  private _originDragTreeId: string = "";
  public isOperazioneBloccanteInCorso: boolean = false;

  /*
  devo usare un nome variabile come chiave per la confirmDialog, perché questo componente è presente varie 
  volte nella pagina build-titolario. Se non mettessi un nome diverso per ogni component presente, il messaggio 
  si attiverebbe N volte (una per ogni volta che il componente è presente in interfaccia)
  */
  public confermaTrascinamentoKey: string = "confirmDrag_[caller]";
  public confermaEditNomeDialogKey: string = "confirmEditNome_[caller]";
  public simpleConfirmPopupTitoliTreeKey: string = "simpleConfirmPopupTitoliTreeKey[caller]";
  public confirmPopupSelezionaTitoloBozzaKey: string = "confirmPopupSelezionaTitoloBozzaKey_[caller]";

  public _isTreeRefreshing: boolean = false;
  private selectedTitoloInError: boolean = false;
  public _selection: any = [];
  private lastSelectedNode: TreeNode;
  public temporarySelection: any[];

  public _modalitaScegliTitoloPerConvergenza: boolean = false;
  public _modalitaScegliTitoliPerDiramazione: boolean = false;
  public _faseStarting: boolean = false;
  public oggettiTitoliSelezionatiDiramazione: any = [];
  public showDialogDirama = this._modalitaScegliTitoliPerDiramazione && this.tipoAlbero == TipiAlbero.buildBozza;
  public _disable: boolean = false;

  @Output() titoloSelezionatoEmit = new EventEmitter<Titolo>();
  @Output() nodiSelezionatiEmit = new EventEmitter<Titolo>();

  @Input() set readOnly(readOnly: boolean) {
    this._readOnly = readOnly;
  }
  get readOnly(): any {
    return this._readOnly;
  }

  @Input() set alwaysReadOnly(alwaysReadOnly: boolean) {
    this._alwaysReadOnly = alwaysReadOnly;
  }
  get alwaysReadOnly(): any {
    return this._alwaysReadOnly;
  }

  @Input() set tipoAlbero(tipo: TipiAlbero) {
    this.confermaTrascinamentoKey = this.confermaTrascinamentoKey.replace("[caller]", tipo);
    this.confermaEditNomeDialogKey = this.confermaEditNomeDialogKey.replace("[caller]", tipo);
    this.simpleConfirmPopupTitoliTreeKey = this.simpleConfirmPopupTitoliTreeKey.replace("[caller]", tipo);
    this.confirmPopupSelezionaTitoloBozzaKey = this.confirmPopupSelezionaTitoloBozzaKey.replace("[caller]", tipo);

    this._tipoAlbero = tipo;
  }

  get tipoAlbero(): TipiAlbero {
    return this._tipoAlbero;
  }

  set selection(node: any) {
    if (node) {
      this._selection = node;
      this.temporarySelection = node;

      //se sono l'albero bozza passo i nodi selezionati anche al componente padre
      if (this.tipoAlbero == TipiAlbero.buildCorrente) {
        this.nodiSelezionatiEmit.emit(this._selection);
      }
    }
  }

  get selection(): any {
    return this._selection;
  }

  @Input() set idAzienda(idAzienda: number) {
    this._idAzienda = idAzienda;
  }

  get idAzienda(): number {
    return this._idAzienda;
  }

  @Input() set faseStarting(faseStarting: boolean) {
    this._faseStarting = faseStarting;
  }

  get faseStarting(): boolean {
    return this.faseStarting;
  }

  @Input() set disable(disable: boolean) {
    this._disable = disable;
  }

  get disable(): boolean {
    return this.disable;
  }

  @Input() set modalitaScegliTitoliPerDiramazione(modalitaScegliTitoliPerDiramazione: boolean) {
    this._modalitaScegliTitoliPerDiramazione = modalitaScegliTitoliPerDiramazione;
  }

  get modalitaScegliTitoliPerDiramazione(): boolean {
    return this.modalitaScegliTitoliPerDiramazione;
  }

  @Input() set modalitaScegliTitoloPerConvergenza(modalitaScegliTitoloPerConvergenza: boolean) {
    this._modalitaScegliTitoloPerConvergenza = modalitaScegliTitoloPerConvergenza;
  }

  get modalitaScegliTitoloPerConvergenza(): boolean {
    return this.modalitaScegliTitoloPerConvergenza;
  }
  @Input() set originDragTreeId(originDragTreeId: string) {
    if (originDragTreeId != "") {
      this._originDragTreeId = originDragTreeId;
    }
  }
  get originDragTreeId(): string {
    return this._originDragTreeId;
  }

  @Input() set draggableNodes(draggableNodes: boolean) {
    this._draggableNodes = draggableNodes;
  }
  get draggableNodes(): any {
    return this._draggableNodes;
  }

  @Input() set droppableNodes(droppableNodes: boolean) {
    this._droppableNodes = droppableNodes;
  }
  get droppableNodes(): any {
    return this._droppableNodes;
  }

  @Input() set draggableScope(draggableScope: string[]) {
    this._draggableScope = draggableScope;
  }
  get draggableScope(): any {
    return this._draggableScope;
  }

  @Input() set droppableScope(droppableScope: string[]) {
    this._droppableScope = droppableScope;
  }
  get droppableScope(): any {
    return this._droppableScope;
  }

  @Input() set selectedVersione(selectedVersione: Versione) {
    if (selectedVersione) {
      this._selectedVersione = selectedVersione;
      this.readOnly =
        this._alwaysReadOnly || (this._selectedVersione.stato != "CURRENT" && this._selectedVersione.stato != "NEW");
      //console.log("this.readOnly", this.readOnly);
      this.refreshAlberoTitoli();
    }
  }

  get selectedVersione(): Versione {
    return this._selectedVersione;
  }

  ngOnInit(): void {
    //tengo aggiornato isOperazioneBloccante in corso
    this.subscriptions.push(
      this.titolarioSharedService.getIsOperazioneBloccanteInCorso().subscribe((res) => {
        this.isOperazioneBloccanteInCorso = res;
      })
    );

    //ascolto i messaggi di refresh
    this.subscriptions.push(
      this.titolarioSharedService.getMessage().subscribe((message: any) => {
        if (message.receiver == this.tipoAlbero) {
          switch (message.key) {
            case Messaggi.refreshAlbero:
              let nodoDaSelezionare;
              //se nel messaggio c'è un nodo da rivelare/selezionare lo prendo dal messaggio
              if (message.object && message.object.nodeToSelectAndReveal) {
                nodoDaSelezionare = message.object.nodeToSelectAndReveal;
              }
              this.refreshAlberoTitoli(null, null, nodoDaSelezionare, true);
              break;
            case Messaggi.aggiungiNuovoTitolo:
              this.aggiungiTitoloDentroAlbero(null, this.alberoTitoli.length + 1);
              break;
            case Messaggi.convergiTitoliSelezionati:
              this.titolarioSharedService.sendMessage(
                Receivers.titolarioBuild,
                Messaggi.avviaControlliEAttivaModalitaScegliPerConvergenza,
                this.selection
              );
              break;
            case Messaggi.diramaTitoloSelezionato:
              if (this.selection.length == 0) {
                this.toastFeedback("warn", "", "E' necessario selezionare almeno un titolo");
              }
              if (this.selection.length > 1) {
                this.toastFeedback(
                  "error",
                  "Operazione non possibile",
                  "Non è possibile effettuare la diramazione a partire da più titoli. Selezionare un solo titolo"
                );
                return;
              }
              this.titolarioSharedService.sendMessage(
                Receivers.titolarioBuild,
                Messaggi.avviaControlliEAttivaModalitaScegliPerDiramazione,
                this.selection
              );
              break;
            case Messaggi.procediASceltaTitoloPerConvergenza:
              const nodiSorgenteConvergnza = message.object;
              this.showConfirmDialogModalitaScegliDestinazioneConvergenza(
                "Clicca 'Convergi qui' sul titolo in cui effettuare la convergenza",
                nodiSorgenteConvergnza
              );
              break;
            case Messaggi.setIsRefreshingTrue:
              this.setIsRefreshingTree(true);
              break;
            case Messaggi.setIsRefreshingFalse:
              this.setIsRefreshingTree(false);
              break;
            case Messaggi.stopModalitaSelezioneConvergenzaDiramazione:
              this.confirmationService.close();
          }
        }
      })
    );

    this.setVisibility();
    //opzione contextMenu
    this.itemsContextMenu = [
      {
        label: "Rinomina",
        icon: "pi  pi-pencil",
        command: (event) => this.selectOption("Rinomina"),
      },
    ];

    if (this.showDiramaContextMenu) {
      this.itemsContextMenu.push({
        label: "Dirama",
        icon: "pi  pi-code",
        command: (event) => this.selectOption("Dirama"),
      });
    }

    if (this.showConvergiContextMenu) {
      this.itemsContextMenu.push({
        label: "Convergi",
        icon: "pi  pi-directions",
        command: (event) => this.selectOption("Convergi"),
      });
    }

    if (this.showChiudiContextMenu) {
      this.itemsContextMenu.push({
        label: "Chiudi",
        icon: "pi  pi-lock",
        command: (event) => this.selectOption("Chiudi"),
      });
    }

    if (this.showEliminaContextMenu) {
      this.itemsContextMenu.push({
        label: "Elimina",
        icon: "pi  pi-code",
        command: (event) => this.selectOption("Elimina"),
      });
    }

    if (this.showNuovoTitoloContextMenu) {
      this.itemsContextMenu.push({
        label: "Nuovo titolo",
        icon: "pi  pi-plus",
        command: (event) => this.selectOption("Nuovo titolo", event),
      });
    }

    this.subscriptions.push(
      this.titolarioSharedService.getTitoloError().subscribe(
        (res: boolean) => {
          this.selectedTitoloInError = res;
        },
        (error) => {
          console.error("Error receiving data:", error);
        }
      )
    );

    // this.subscriptions.push(
    //   this.titolarioSharedService.getSelectedAzienda().subscribe((a) => {
    //     this.selectedAzienda = a;
    //   })
    // );
  }

  /*
   * A seconda dello scopo del dettaglio imposta la visibilità dei bottoni
   */
  setVisibility() {
    // A seconda dello scopo del dettaglio imposta la visibilità dei bottoni
    switch (this.tipoAlbero) {
      case TipiAlbero.view:
        this.selectionMode = "single";
        this.showRinominaInline = true;
        break;
      case TipiAlbero.buildCorrente:
        this.selectionMode = "checkbox";
        this.showCopiaTitoloInline = true;
        this.showRinominaInline = true;
        this.showChiudiInline = true;
        this.showDiramaContextMenu = true;
        this.showConvergiContextMenu = true;
        this.showChiudiContextMenu = true;

        break;
      case TipiAlbero.buildBozza:
        this.selectionMode = "single";
        this.showRinominaInline = true;
        this.showNuovoTitoloContextMenu = true;
        this.showNuovoTitoloInline = true;
        this.showEliminaInline = true;
        break;

      case TipiAlbero.buildChiusi:
        this.selectionMode = "single";
        this.showAnnullaChiusura = true;
        break;
    }
  }
  /*
   * funzione per settare isRefreshingTree tenendo allineato il valore nello shared service
   */
  setIsRefreshingTree(value: boolean) {
    this._isTreeRefreshing = value;
    this.titolarioSharedService.setIsTreeCorrenteRefreshing(value);
  }

  /*
   * funzione per settare in error il titolo selezionato tenendo allineato il valore nello shared service
   */
  public setErrorSelectedTitolo(value: boolean) {
    this.selectedTitoloInError = value;
    this.titolarioSharedService.setTitoloError(value);
  }

  public showContextMenu(event: TreeNodeContextMenuSelectEvent) {
    //this.prova._filter("cds");
    console.log(event, "event");
    this.selectedNodeContextMenu = event.node;

    //TO DO capire perchè non funziona la condizione if.. sembra che apra il contextmenu di default anche quando è false. Al momento ho risolto mettendo *ngIf nell'html
    if (!this.readOnly && !this.editMode && !this._faseStarting) {
      //metto il timeout perchè qualche volta primeng apre il context menu prima di aver selezionato il nodo
      /* setTimeout(() => {
        this.cm.show(event.originalEvent);
      }, 0); */
    } else {
      event.originalEvent.preventDefault();
    }
  }

  //onContexMenuSelect
  selectOption(option: string, event?: any) {
    switch (option) {
      case "Rinomina":
        this.startEditingMode(this.selectedNodeContextMenu);
        break;
      case "Nuovo titolo":
        this.aggiungiTitoloDentroAlbero(this.selectedNodeContextMenu);
        break;
      case "Convergi":
        // this.avviaConvergiODirama("convergi", this.selectedNodeContextMenu);
        this.iniziaProceduraConvergi(this.selectedNodeContextMenu);
        break;
      case "Dirama":
        this.iniziaProceduraDirama(this.selectedNodeContextMenu);
        break;
      case "Chiudi":
        this.titolarioSharedService.sendMessage(Receivers.titolarioBuild, Messaggi.avviaChiudiNodo, this.selectedNodeContextMenu);
        break;
    }

    console.log("Selezionata:", option);
  }

  private refreshAlberoTitoli(
    idAzienda?: number,
    versione?: Versione,
    nodeToRevealInTree?: TreeNode,
    keepExpandedNode: boolean = false,
    keepSelectionActive: boolean = false
  ) {
    this.selection = null;
    this.endEditingMode();
    this.setIsRefreshingTree(true);
    this.setErrorSelectedTitolo(false);

    if (versione) {
      this.selectedVersione = versione;
    }
    if (idAzienda) {
      this.idAzienda = idAzienda;
    }

    if (!keepSelectionActive) {
      this.selection = [];
    }
    let mappaNodeToKeepExpanded = new Map<string, string>();
    mappaNodeToKeepExpanded = this.getMappaaNodiEspansiFromAlbero(this.alberoTitoli);
    this.changeDetector.detectChanges();

    this.subscriptions.push(
      this.titolarioSharedService
        .getAlberoTitoliHttpCall(this.tipoAlbero, this.idAzienda, this.selectedVersione)
        .subscribe((res: any) => {
          this.alberoTitoli = this.genericTreeBds.castToPrimengTreeNodeList(res, this.tipoAlbero);
          if (nodeToRevealInTree) {
            this.selectAndRevealNodeInTree(nodeToRevealInTree, this.alberoTitoli);
          }
          if (keepExpandedNode) {
            this.expandTreeNodesInAlbero(this.alberoTitoli, mappaNodeToKeepExpanded);
          }
          this.setIsRefreshingTree(false);
        })
    );
  }

  private getMappaaNodiEspansiFromAlbero(tree: TreeNode[]): Map<string, string> {
    let mappaKeysNodiEspansi: Map<string, string> = new Map();

    for (let node of tree) {
      if (node.expanded) {
        mappaKeysNodiEspansi.set(node.key, node.key);
      }
      if (node.children && Array.isArray(node.children)) {
        mappaKeysNodiEspansi = new Map([...mappaKeysNodiEspansi].concat([...this.getMappaaNodiEspansiFromAlbero(node.children)]));
      }
    }
    return mappaKeysNodiEspansi;
  }
  /*
   * Evento scatta quando si fa una ricerca nell'albero titoli,
   * si occupa di popolare la tendina di ricerca dell'albero
   */
  public filterTitoliNodes(event: any): void {
    const searchedText = event.query;
    if (searchedText && searchedText.trim() !== "") {
      // trovo titoli che corrispondono alla ricerca
      this.searchResults = this.filterTitoliByNomeAndClassificazione(this.alberoTitoli, searchedText);

      // modifico il testo dei titoli trovati, evidenziando la porzione di testo ricercata e aggiungendo le parentesi sulla classificazione
      this.searchResults.forEach((node) => {
        const etichettaPartenza = "[" + node.data.object.classificazione + "] " + node.data.object.nome;
        node.label = this.hilightSectionOfText(etichettaPartenza, searchedText);
      });
    } else {
      // se il campo di ricerca viene svuotato, svuoto i titoli trovati
      this.searchResults = [];
      // this.filteredNodes = this.alberoTitoli;
    }
  }

  /*
   * Funzione ricorsiva che a partire da un albero, torna un array di nodi il cui 'nome + classificazione'
   * contiene il testo passato come parametro.
   * cerca anche tra i figli e nipoti
   */
  private filterTitoliByNomeAndClassificazione(nodes: TreeNode[], textCerca: string): TreeNode[] {
    const filtered: TreeNode[] = [];
    for (let currentNode of nodes) {
      const newNode = { ...currentNode };
      if (this.nomeOrClassificazioneMatchSearchedText(newNode, textCerca)) {
        filtered.push(newNode);
      }
      if (Array.isArray(newNode.children)) {
        const filteredChildren = this.filterTitoliByNomeAndClassificazione(newNode.children, textCerca);
        if (filteredChildren.length > 0) {
          filtered.push(...filteredChildren);
        }
      }
    }
    return filtered;
  }

  /*
   * Inserisce nella posizione corretta all'interno di una stringa il tag html con la classe
   * apposita per evidenziare la parte della stringa corrispondente al testo passato come parametro
   */
  private hilightSectionOfText(initialString: string, stringToHilight: string): string {
    let etichettaConEvidenziazione = "";
    // Cerco posizione della parte cercata
    const index = initialString.trim().toLowerCase().indexOf(stringToHilight.trim().toLowerCase());
    // Stringa prima della parte cercata
    const before = initialString.substring(0, index);
    // Stringa cercata
    const found = initialString.substring(index, index + stringToHilight.length);
    // Stringa dopo la parte cercata
    const after = initialString.substring(index + stringToHilight.length);
    // Ricostruisco la stringa con l'inserimento prima e dopo, evidenziando la parte cercata
    etichettaConEvidenziazione = before + '<span class="highlight-search-text">' + found + "</span>" + after;
    return etichettaConEvidenziazione;
  }

  /*
   * Guarda se 'nome + classificazione' di un nodo contiene la stringa passata come parametro o meno
   */
  private nomeOrClassificazioneMatchSearchedText(node: TreeNode, query: string): boolean {
    const stringa = node.data.object.nome + node.data.object.classificazione;
    return stringa.trim().toLowerCase().includes(query.trim().toLowerCase());
  }

  public endEditingMode() {
    //reset
    this.editMode = false;
    this.editingNode = null;
    this.editingNodeOriginal = null;
  }

  /*
   * Evento che scatta alla pressione del 'rinomina'
   */
  public onClickEditIcon(node: TreeNode, event: Event) {
    //this.selection = node;
    this.changeDetector.detectChanges();

    this.startEditingMode(node);
  }

  public startEditingMode(editingNode: any): void {
    this.editMode = true;
    /*salvo in memoria il titolo di backup (servirà per capire se è cambiato il valore
    e anche per ripristinarlo in caso di annullamentoOperazione/errore)*/
    this.editingNodeOriginal = { ...editingNode };

    /*questo devo farlo perchè con i tre puntini fa una copia superficiale dell'oggetto, quindi 
    senza fare questo rimarrebbe un riferimento sull'oggetto interno 'data'*/
    this.editingNodeOriginal.data = { ...editingNode.data };
    this.editingNodeOriginal.data.object = { ...editingNode.data.object };

    //assegno il titolo in editing
    this.editingNode = editingNode;

    //seleziono il testo modificabile (serve il timeout perchè all'inizio l'input è vuoto e si popola dopo un po a causa del framework)
    setTimeout(() => {
      const inputElement: HTMLInputElement = this.inputEdit.nativeElement;
      inputElement.select();
    }, 30);
  }

  /*
   * funzione che restituisce la classe css da passare al nodo dell'albero, con il colored-level e il disabled-node
   */
  public getClassesDisabledNodeColoredLevel(item: any): { [key: string]: boolean } {
    return {
      ["colored-level-" + item.data.object.livello.toString()]: true,
      "disabled-node": this.tipoAlbero == TipiAlbero.buildCorrente && item.data.additionalInformations.occupazione !== null,
    };
  }

  /*
   * Evento che scatta alla perdita del focus dalla casella rinomina titolo
   */
  public onNodeBlur(event: any): void {
    event.originalEvent.preventDefault();
    if (this.editingNode.data.object.nome != this.editingNodeOriginal.data.object.nome) {
      this.showConfirmDialog();
    } else {
      this.endEditingMode();
    }
  }

  /*
   * Evento che scatta alla pressione del tasto 'invio' della tastiera
   */
  public onKeyEnter() {
    if (this.editingNode.data.object.nome != this.editingNodeOriginal.data.object.nome) {
      this.showConfirmDialog();
    } else {
      this.endEditingMode();
    }
  }

  /*
   * Evento che scatta al click sull'icona di conferma
   */
  public onClickCheckIcon() {
    if (this.editingNode.data.object.nome != this.editingNodeOriginal.data.object.nome) {
      this.showConfirmDialog();
    } else {
      this.endEditingMode();
    }
  }

  public onNodeSelect(event: any) {
    //TreeNodeSelectEvent

    const node = event.node;
    // Verifica se il clic è avvenuto su un checkbox
    const clickedElement = event.originalEvent.target;

    /* if (this.selection == node) {
      return;
    } */

    //a
    //se sono in editing mode potrei aver cliccato su un titolo diverso da quello che sto modificando,
    //in questo caso devo uscire dalla modalità editing e salvare le eventuali modifiche chiedendo conferma
    if (this.editMode && node != this.editingNode) {
      //controllo che lastSelectedNode sia il nodo in editing, perchè altrimenti entrerebbe qui anche quando
      //clicco per la prima volta sull'icona della matita di un titolo non selezionato.
      if ((!this.lastSelectedNode && this.editingNode) || this.lastSelectedNode == this.editingNode) {
        event.originalEvent.stopPropagation();
        if (this.editingNode.data.object.nome != this.editingNodeOriginal.data.object.nome) {
          this.showConfirmDialog();
        } else {
          this.endEditingMode();
        }
        return;
      }
    }

    // SOLO SE E' STATO CLIKKATO IL LABEL DEL TITOLO (e non il checkbox) allora rimuovo l'elemento
    // dell'array selection che primeng inserisce automaticamente e popolo la variabile lastSelectedTitolo
    if (clickedElement.type !== "checkbox") {
      if (this.selectionMode == "checkbox") {
        //  annulla la selezione del nodo
        this.selection.splice(this.selection.length - 1, 1);
      }
      //popolo lastSelectedNode conil nodo su cui ho cliccato
      if (node) {
        this.lastSelectedNode = node;
        if (this.lastSelectedNode.data.object) {
          this.titoloSelezionatoEmit.emit(this.lastSelectedNode.data.object);
        }
      }
    }

    //se ho errori nel titolo selezionato, forzo refresh dell'albero per sicurezza
    if (this.selectedTitoloInError) {
      this.refreshAlberoTitoli(null, null, node);
      return;
    }
  }

  public onNodeUnselect(event) {
    // SE E' STATO CLIKKATO IL LABEL DEL TITOLO (e non il checkbox) allora rimetto a manazza l'elemento
    // dell'array selection che primeng toglie automaticamente. Poi popolo la variabile lastSelectedTitolo
    const clickedElement = event.originalEvent.target;
    if (
      clickedElement.tagName !== "svg" &&
      clickedElement.tagName !== "path" &&
      clickedElement.className !== "p-checkbox-input" //elemento che differenzia il checkbox dall'input
    ) {
      if (this.selectionMode == "checkbox") {
        //  annulla la selezione del nodo
        this.selection.push(event.node);
      }
      //popolo lastSelectedNode conil nodo su cui ho cliccato
      if (event.node) {
        this.lastSelectedNode = event.node;
        if (this.lastSelectedNode.data.object) {
          this.titoloSelezionatoEmit.emit(this.lastSelectedNode.data.object);
        }
      }
    }
  }

  /*
   * Se è cambiato il titolo, lo aggiorna a db
   */
  public confirmEditName(): void {
    if (this.editingNode.data.object.nome != this.editingNodeOriginal.data.object.nome) {
      const titoloDaAggiornare = {
        id: this.editingNode.data.object.id,
        nome: this.editingNode.data.object.nome,
        version: this.editingNode.data.object.version,
      } as Titolo;
      this.subscriptions.push(
        this.titoloService.patchHttpCall(titoloDaAggiornare, titoloDaAggiornare.id, "TitoloWithPlainFields").subscribe(
          (t: Titolo) => {
            console.log("aggiornato" + t);

            this.editingNode.data.object.version = t.version;
            this.endEditingMode();
          },
          (error) => {
            this.refreshAlberoTitoli(null, null, this.editingNodeOriginal);
          }
        )
      );
    } else {
      this.endEditingMode();
    }
  }

  private annullaModificaTitolo() {
    this.editingNode.data.object.nome = this.editingNodeOriginal.data.object.nome;
    this.endEditingMode();
  }

  /*
   * Evento che scatta alla selezione di un suggerimento nell'autocomplete della ricerca dell'albero titoli
   */
  public onSelectSuggestion(event: any) {
    // chiamo la funzione che rende visibile nell'albero il titolo selezionato
    this.selectAndRevealNodeInTree(event.value, this.alberoTitoli);
    this.selectedResult = null;
  }

  /*
   * Funzione ricorsiva che si occupa di selezionare un nodo espandendo
   * tutti i suoi padri affinchè sia visibile nell'albero
   */
  private selectAndRevealNodeInTree(
    nodeToRevealInTree: TreeNode,
    tree: TreeNode[],
    nodesToKeepExpanded?: Map<string, string>
  ): boolean {
    let trovato = false;

    for (let nodeFromAlbero of tree) {
      if (nodeFromAlbero.key === nodeToRevealInTree.key) {
        //distinguo il modo di selezionare il nodo a seconda se sono in modalità di selezione singola o multipla.
        //Se sono in singola tratto 'selection' come un nodo singolo, altrimenti come un array di nodi
        if (this.selectionMode == "single") {
          this.selection = nodeFromAlbero;
        } else {
          this.selection.push(nodeFromAlbero);
        }

        //setto le variabili legate al titolo selezionato
        this.lastSelectedNode = nodeFromAlbero;
        this.titoloSelezionatoEmit.emit(this.lastSelectedNode.data.object);

        // Devo capire se il selectedNode è già visibile nell'albero o se è necessario scrollare verso il nodo
        console.log("this.albertoTitoliElementRef.nativeElement");
        setTimeout(() => {
          console.log("this.albertoTitoliElementRef.nativeElement", this.albertoTitoliElementRef.nativeElement);
          this.albertoTitoliElementRef.nativeElement.querySelector(".p-highlight")?.scrollIntoView({
            behavior: "smooth",
            block: "center",
          });
        }, 100);
        return true;
      } else if (Array.isArray(nodeFromAlbero.children)) {
        trovato = this.selectAndRevealNodeInTree(nodeToRevealInTree, nodeFromAlbero.children, nodesToKeepExpanded);

        nodeFromAlbero.expanded = trovato || nodeFromAlbero.expanded;
        if (trovato) {
          return true;
        }
      }
    }
    return trovato;
  }

  /*
   * Funzione ricorsiva che espande i nodi passati
   */
  private expandTreeNodesInAlbero(tree: TreeNode[], nodesToKeepExpanded?: Map<string, string>) {
    for (let nodeFromAlbero of tree) {
      if (nodesToKeepExpanded.has(nodeFromAlbero.key)) {
        nodeFromAlbero.expanded = true;
      }
      if (Array.isArray(nodeFromAlbero.children)) {
        this.expandTreeNodesInAlbero(nodeFromAlbero.children, nodesToKeepExpanded);
      }
    }
  }

  /*
   * Questa scatta quando rilascio un nodo che sto trascinando
   */
  public onDragAndDropNode(event: any) {
    // event.originalEvent.preventDefault();

    let nodoTrascinato = event.dragNode;
    let nodoDestinazione = null;

    //TO DO rifare questa parte in cui individuo il nodo destinazione perchè è incasinata e può essere semplificata
    if (event.dropNode) {
      if (event.originalEvent.eventPhase == 2) {
        nodoDestinazione = event.dropNode.parent ? event.dropNode.parent : event.dropNode;
      }
      if (event.originalEvent.eventPhase == 3) {
        nodoDestinazione = event.dropNode;
      }
    }
    //setto il booleano che indica se ho eseguito un trascinamento dentro un altro nodo oppure nell'albero principale
    let trascinamentoDentroAltroNodo = false;
    if (nodoDestinazione && (event.dropNode.parent || event.originalEvent.eventPhase == 3)) {
      trascinamentoDentroAltroNodo = true;
    }
    let ultimaPosizione = null;

    if (event.dropNode && !trascinamentoDentroAltroNodo) {
      ultimaPosizione = event.index + 1;
    }

    if (!trascinamentoDentroAltroNodo) {
      nodoDestinazione = null;
    }
    // fine parte da rifare

    if (nodoTrascinato.data.originTreeId == this.tipoAlbero && this.tipoAlbero == TipiAlbero.buildBozza) {
      // 1) sto eseguendo trascinamento tutto all'interno dell'albero bozza
      this.trascinaNodoDentroStessoAlbero(nodoTrascinato, nodoDestinazione, trascinamentoDentroAltroNodo);
    } else if (nodoTrascinato.data.originTreeId == TipiAlbero.buildCorrente && this.tipoAlbero == TipiAlbero.buildBozza) {
      // 2) sto eseguendo trascinamento da albero corrente a albero bozza
      this.trascinaNodoFromAlberoCorrenteToAlberoBozza(
        nodoTrascinato,
        nodoDestinazione,
        trascinamentoDentroAltroNodo,
        ultimaPosizione + 1
      );
    }
  }

  private trascinaNodoFromAlberoCorrenteToAlberoBozza(
    nodoTrascinato: TreeNode,
    nodoDestinazione: TreeNode,
    trascinamentoDentroAltroNodo: boolean,
    posizioneIniziale: number
  ) {
    let titolo = nodoTrascinato.data.object;
    let titolo1: Titolo = { ...titolo };
    let nodoTrascinato1: TreeNode = { key: "1", data: titolo1, leaf: false } as TreeNode;
    // this.alberoTitoli.push(nodoTrascinato1);

    this.trascinamentoInCorso = true;
    // setto i livelli partenza er arrivo
    const livelloPartenza = nodoTrascinato.data.object.livello;
    let livelloArrivo = 1;
    if (trascinamentoDentroAltroNodo) {
      livelloArrivo = nodoDestinazione.data.object.livello + 1;
    }
    //controllo che completando il trascinamento non si supererebbe il livello massimo consentito (in questo caso 3)
    if (trascinamentoDentroAltroNodo) {
      if (!this.isCorrettaSommaLivelli(nodoTrascinato, nodoDestinazione)) {
        //livello massimo superato, annullo l'operazione
        this.refreshAlberoTitoli(null, null, nodoTrascinato, true);
        //avviso dell'annullamento dell'operazione
        this.toastFeedback("error", "", "to do");
        return;
      }
    }

    //CONTROLLO: SE IL LIVELLO STA CAMBIANDO nel caso il livello di destinazione
    //non sia tra quelli associabili direttamente ai massimari, ma quello di partenza sì, le tipologie del titolo trascinato andranno eliminate, avviso utente
    if (this.operazioneComportaPerditaMassimari(livelloPartenza, livelloArrivo)) {
      this.showConfirmDialogTrascinamento(
        "Attenzione: completando questa operazione andranno perse le associazioni del titolo alle relative tipologie documentali, si vuole procedere comunque?",
        nodoTrascinato,
        true,
        posizioneIniziale,
        nodoDestinazione
      );
      return;
    }

    // this.controllaNodiGiaPresentiEAvviaCopia([nodoTrascinato1], posizioneIniziale, nodoDestinazione);
  }
  private trascinaNodoDentroStessoAlbero(
    nodoTrascinato: TreeNode,
    nodoDestinazione: TreeNode,
    trascinamentoDentroAltroNodo: boolean
  ) {
    // setto i livelli partenza er arrivo
    const livelloPartenza = nodoTrascinato.data.object.livello;
    let livelloArrivo = 1;
    if (trascinamentoDentroAltroNodo) {
      livelloArrivo = nodoDestinazione.data.object.livello + 1;
    }

    //controllo che completando il trascinamento non si supererebbe il livello massimo consentito (in questo caso 3)
    if (trascinamentoDentroAltroNodo) {
      if (!this.isCorrettaSommaLivelli(nodoTrascinato, nodoDestinazione)) {
        //livello massimo superato, annullo l'operazione
        this.refreshAlberoTitoli(null, null, nodoTrascinato, true);
        //avviso dell'annullamento dell'operazione
        this.showError("Operazione annullata in quanto i livelli supererebbero il numero massimo consentito.");
        return;
      }
    }

    //CONTROLLO: SE IL LIVELLO STA CAMBIANDO nel caso il livello di destinazione
    //non sia tra quelli associabili direttamente ai massimari, ma quello di partenza sì, le tipologie del titolo trascinato andranno eliminate, avviso utente
    if (this.operazioneComportaPerditaMassimari(livelloPartenza, livelloArrivo)) {
      this.showConfirmDialogTrascinamento(
        "Attenzione: completando questa operazione andranno perse le associazioni del titolo alle relative tipologie documentali, si vuole procedere comunque?",
        nodoTrascinato
      );
      return;
    }

    //cse è un trascinamento all'interno dello stesso albero

    //UPDATE
    this.updateAlberoTitoli(this.alberoTitoli, nodoTrascinato);
  }

  /*
   * Funzione aggiorna l'albero, ricalcolando classificazioni idTitoliPadri livelli in base al nuovo ordine dell'albero TreeNode[] passato come parametro
   */
  private updateAlberoTitoli(albero: TreeNode[], nodoTrascinato?: TreeNode) {
    this.setIsRefreshingTree(true);
    this.subscriptions.push(
      this.titolarioSharedService
        .updateAlberoTitoliHttpCall(albero ? this.genericTreeBds.castToGenericTreeList(albero) : null, this.idAzienda)
        .subscribe((res: any) => {
          this.refreshAlberoTitoli(null, null, nodoTrascinato, true);
        })
    );
  }

  /*
   * Stabilisce se il cambio di livello comporti la perdita dei massimari
   */
  private operazioneComportaPerditaMassimari(livelloPartenza: number, livelloArrivo: number): boolean {
    return (
      this.titolarioSharedService.isLivelloAssociabileDirettamenteTipologieDocumentali(livelloPartenza, this.idAzienda) &&
      !this.titolarioSharedService.isLivelloAssociabileDirettamenteTipologieDocumentali(livelloArrivo, this.idAzienda)
    );
  }

  /*
   * Stabilisce se il livello finale post trascinamento sarebbe entro il livello massimo consentito
   */
  private isCorrettaSommaLivelli(nodoTrascinato: TreeNode, nodoRicevente: TreeNode): boolean {
    const corretto = this.getLivelloPiùProfondo(nodoTrascinato) + nodoRicevente.data.object.livello <= 3;
    return corretto;
  }

  /*
   * Ritorna il livello più profondo che raggiunge il nodo passato come parametro
   */
  private getLivelloPiùProfondo(node: TreeNode, livelliAggiunti: number = 1): number {
    if (Array.isArray(node.children) && node.children.length > 0) {
      livelliAggiunti = livelliAggiunti + 1;
      node.children.forEach((child) => {
        livelliAggiunti = livelliAggiunti + this.getLivelloPiùProfondo(child, 0);
      });
    }
    return livelliAggiunti;
  }

  /*
   *  Mostra il toast message di errore
   */
  private showError(message: string, summary: string = "Operazione annullata") {
    this.messageService.add({ severity: "error", summary: summary, detail: message });
  }

  /*
   *  Mostra toast message
   */
  public toastFeedback(severity: "error" | "success" | "warn" | "info", summary: string, detail: string) {
    this.messageService.add({
      severity: severity,
      summary: summary,
      detail: detail,
    });
  }

  private showPositiveFeedback(severity: string = "success", summary?: string, message?: string) {
    if (!message) {
      message = "";
    }
    if (!message) {
      message = "";
    }
    this.messageService.add({ severity: severity, summary: summary, detail: message });
  }

  public onClickInLineAddIcon(nodoPadre: TreeNode) {
    this.aggiungiTitoloDentroAlbero(nodoPadre);
  }

  /*
   * Evento che scatta al click sull'icona copia su un singolo nodo
   */
  public onClickCopiaInlineIcon(item: TreeNode) {
    const nodiDaCopiare = [];
    nodiDaCopiare.push(item);

    this.titolarioSharedService.sendMessage(Receivers.titolarioBuild, Messaggi.avviaCopiaNodo, nodiDaCopiare);
    //this.controllaNodiGiaPresentiEAvviaCopia(nodiDaCopiare);
  }

  /*
   * Aggiunge un nuovo nodo con un nuovo titolo all'albero. Se viene passato un nodo padre il nuovo nodo sarà aggiunto ai suoi figli
   */
  private aggiungiTitoloDentroAlbero(nodoPadre?: TreeNode, posizione: number = 0) {
    this.subscriptions.push(
      this.titolarioSharedService.apriNuovoTitoloBozza(this.idAzienda, posizione, nodoPadre).subscribe((res) => {
        if (res) {
          const nuovoNodo = this.genericTreeBds.castToPrimengSingleTreeNode(res, TipiAlbero.buildBozza);
          //se l'ho aggiunto all'interno di un altro titolo, lo accodo ai figli
          if (nodoPadre) {
            let childrens = [];
            if (Array.isArray(nodoPadre.children) && nodoPadre.children.length > 0) {
              childrens = nodoPadre.children;
            }
            childrens.push(nuovoNodo);
            nodoPadre.children = childrens;
          } else {
            //altrimenti lo accodo ai tit di primo livello
            this.alberoTitoli.push(nuovoNodo);
          }
          //seleziono il titolo creato mostrandolo
          this.selectAndRevealNodeInTree(nuovoNodo, this.alberoTitoli);

          //faccio partire l'editing del nome
          this.startEditingMode(nuovoNodo);
        }
      })
    );
  }

  /*
   * scattano quando il mouse passa sopa un nodo, in modo da poter applicare un css diverso a quel nodo
   */
  public onNodeMouseEnter(node: TreeNode) {
    this.hoveredNode = node;
  }
  public onNodeMouseLeave() {
    this.hoveredNode = null;
  }

  private iniziaProceduraDirama(nodoSorgente?: TreeNode) {
    let nodiSorgente = [];
    if (!nodoSorgente) {
      nodiSorgente = this.selection;
    } else {
      nodiSorgente.push(nodoSorgente);
    }
    this.titolarioSharedService.sendMessage(
      Receivers.titolarioBuild,
      Messaggi.avviaControlliEAttivaModalitaScegliPerDiramazione,
      nodiSorgente
    );
  }

  private iniziaProceduraConvergi(nodoSorgente?: TreeNode) {
    let nodiSorgente = [];
    if (!nodoSorgente) {
      nodiSorgente = this.selection;
    } else {
      nodiSorgente.push(nodoSorgente);
    }
    this.titolarioSharedService.sendMessage(
      Receivers.titolarioBuild,
      Messaggi.avviaControlliEAttivaModalitaScegliPerConvergenza,
      nodiSorgente
    );
  }
  public onClickSingleChiudiIcon(nodoCheVoglioChiudere: TreeNode) {
    if (!this.isOperazioneBloccanteInCorso) {
      this.isOperazioneBloccanteInCorso = true;
      this.titolarioSharedService.sendMessage(Receivers.titolarioBuild, Messaggi.avviaChiudiNodo, nodoCheVoglioChiudere);
    }
  }

  /*
   * Funzione che torna la classificazione di un nuovo nodo
   */
  private getClassificazioneNuovoNodo(arrayContenitore: TreeNode[], classificazionePadre?: string): string {
    let newClassificazione = "";
    if (classificazionePadre) {
      newClassificazione = classificazionePadre + "-";
    }
    if (arrayContenitore.length < 9) {
      newClassificazione = newClassificazione + "0";
    }
    newClassificazione = newClassificazione + (arrayContenitore.length + 1).toString();
    return newClassificazione;
  }

  //confirm dialog
  /*
   * Mostra il confirm dialog per chiedere la conferma della rinomina di un titolo
   */
  private showConfirmDialog() {
    this.confirmationService.confirm({
      key: this.confermaEditNomeDialogKey,
      message: "Si conferma di voler salvare la rinomina del titolo?",
      header: "Conferma Modifica",
      icon: "pi pi-exclamation-triangle",
      accept: () => {
        this.confirmEditName();
      },
      reject: () => {
        this.annullaModificaTitolo();
      },
    });
  }

  /*
   * Funzione che chiama il dialog post trascinamento, in caso di necessità di avviso
   */
  private showConfirmDialogTrascinamento(
    messaggio: string,
    nodoTrascinato: TreeNode,
    stoAncheCopiando: boolean = false,
    posizioneIniziale?: number,
    nodoDestinazione?: TreeNode
  ) {
    this.confirmationService.confirm({
      key: this.confermaTrascinamentoKey,
      message: messaggio,
      header: "Conferma azione",
      icon: "pi pi-exclamation-triangle",
      accept: () => {
        // if (stoAncheCopiando) {
        //   this.controllaNodiGiaPresentiEAvviaCopia([nodoTrascinato], posizioneIniziale, nodoDestinazione);
        // }
        this.updateAlberoTitoli(this.alberoTitoli, nodoTrascinato);
      },
      reject: () => {
        this.refreshAlberoTitoli(null, null, this.lastSelectedNode, true);
      },
    });
  }

  public convergiQui(item) {
    this.titolarioSharedService.sendMessage(Receivers.titolarioBuild, Messaggi.confermaSceltaDestinazioneConvergenza, item);
    this.confirmationService.close();
  }
  private showConfirmDialogModalitaScegliDestinazioneConvergenza(messaggio: string, nodiSorgente?: TreeNode[]) {
    this.confirmationService.confirm({
      key: this.confirmPopupSelezionaTitoloBozzaKey,
      dismissableMask: false, // Impedisce la chiusura quando si clicca fuori
      acceptVisible: false, // Nasconde il pulsante "Reject"
      rejectLabel: "Annulla operazione", // Etichetta del pulsante di rifiuto
      target: this.albertoTitoliElementRef.nativeElement,
      message: messaggio,
      header: "Conferma azione",
      accept: () => {
        // this.titolarioSharedService.sendMessage(Receivers.titolarioBuild, Messaggi.confermaSceltaDestinazioneConvergenza, {
        //   nodiSorgente: nodiSorgente,
        //   nodoDestinazione: this.temporarySelection,
        // });
        // this.confirmationService.close();
      },
      reject: () => {
        //this.modalitaScegliTitoloPerConvergenza = false;
        this.titolarioSharedService.sendMessage(Receivers.titolarioBuild, Messaggi.annullaSceltaDestinazioneBozza);
        this.confirmationService.close();
      },
    });
  }
  onConfirmSelectionFromDialog() {}
  /**
   * Gestisce il click sul bottone di Annullamento Chiusura.
   * Viene chiesto all'utente se vuole riaprire anche i titoli figli.
   * @param nodoCheVoglioRiaprire
   */
  public onClickAnnullaChiusura(event: MouseEvent, nodoCheVoglioRiaprire: TreeNode) {
    console.log(nodoCheVoglioRiaprire);
    if (this.tipoAlbero === TipiAlbero.buildChiusi) {
      event.stopPropagation();
      if (nodoCheVoglioRiaprire.children?.length > 0) {
        this.confirmationService.confirm({
          key: this.simpleConfirmPopupTitoliTreeKey,
          target: event.target,
          message: "Vuoi riaprire anche i titoli figli?",
          header: "Conferma azione",
          icon: "pi pi-question-circle",
          accept: () => {
            this.titolarioSharedService.sendMessage(Receivers.titolarioBuild, Messaggi.riapriNodo, {
              nodiDaRiaprire: [nodoCheVoglioRiaprire],
              ancheFigli: true,
            });
          },
          reject: () => {
            this.titolarioSharedService.sendMessage(Receivers.titolarioBuild, Messaggi.riapriNodo, {
              nodiDaRiaprire: [nodoCheVoglioRiaprire],
              ancheFigli: false,
            });
          },
        });
      } else {
        this.titolarioSharedService.sendMessage(Receivers.titolarioBuild, Messaggi.riapriNodo, {
          nodiDaRiaprire: [nodoCheVoglioRiaprire],
          ancheFigli: false,
        });
      }
    }
  }

  public onClickDeleteIcon(event: MouseEvent, nodoCheVoglioEliminare: TreeNode) {
    console.log(nodoCheVoglioEliminare);
    if (this.tipoAlbero === TipiAlbero.buildBozza) {
      event.stopPropagation();
      let message: string;
      if (nodoCheVoglioEliminare.children?.length > 0) {
        message = "Il titolo selezionato verrà eliminato insieme ai suoi figli. Vuoi continuare?";
      } else {
        message = "Il titolo selezionato verrà eliminato. Vuoi continuare?";
      }
      this.confirmationService.confirm({
        key: this.simpleConfirmPopupTitoliTreeKey,
        target: event.target,
        message: message,
        header: "Conferma azione",
        icon: "pi pi-question-circle",
        accept: () => {
          this.setIsRefreshingTree(true);
          const batchOperations: BatchOperation[] = [];
          const elencoNodi: Titolo[] = this.titolarioSharedService.getListaPiattaTitoliContenutiDentroListaNodi(
            [nodoCheVoglioEliminare],
            true
          );
          elencoNodi
            .slice()
            .reverse()
            .forEach((titolo: Titolo) => {
              batchOperations.push({
                operation: BatchOperationTypes.DELETE,
                entityPath: BaseUrls.get(BaseUrlType.Titolario) + "/" + ENTITIES_STRUCTURE.titolario.titolo.path,
                id: titolo.id,
                entityBody: { id: titolo.id, version: titolo.version } as NextSdrEntity,
              } as BatchOperation);
            });
          this.titoloService.batchHttpCall(batchOperations).subscribe((res) => {
            this.removeNodeFromTree(nodoCheVoglioEliminare, this.alberoTitoli);
            this.updateAlberoTitoli(this.alberoTitoli);
            //this.titolarioSharedService.sendMessage(TipiAlbero.buildBozza, Messaggi.refreshAlbero);
            this.titolarioSharedService.sendMessage(TipiAlbero.buildCorrente, Messaggi.refreshAlbero);
          });
        },
        reject: () => {
          return;
        },
      });
    }
  }

  private removeNodeFromTree(nodoDaRimuovere: TreeNode, tree: TreeNode[]): boolean {
    const index = tree.findIndex((nodo) => nodo.key === nodoDaRimuovere.key);
    if (index !== -1) {
      tree.splice(index, 1);
      return true;
    } else {
      for (const node of tree) {
        if (node.children && node.children.length > 0) {
          if (this.removeNodeFromTree(nodoDaRimuovere, node.children)) {
            return true;
          }
        }
      }
    }
    return false;
  }

  public onClickSelezionaConvergenzaSuAlberoBozza(item) {
    this.titolarioSharedService.sendMessage(Receivers.titolarioBuild, Messaggi.confermaSceltaDestinazioneConvergenza, item);
  }
  public onClickSelezionaDiramazioneSuAlberoBozza(item) {
    this.titolarioSharedService.sendMessage(Receivers.titolarioBuild, Messaggi.aggiungiSelezioneDiramazione, item);
  }
  public attivaModalitaDirama() {
    // this.modalitaScegliTitoliPerDiramazione = true;
    this.titolarioSharedService.sendMessage(Receivers.titolarioBuild, Messaggi.attivaModalitaSecgliDiramazione);
  }
  ngOnDestroy(): void {
    this.subscriptions.forEach((s) => s.unsubscribe());
    this.subscriptions = [];
  }
}
