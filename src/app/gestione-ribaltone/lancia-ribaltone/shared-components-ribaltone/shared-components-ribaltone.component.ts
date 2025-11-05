import { Component, EventEmitter, Input, Output, NgModule, OnInit, ChangeDetectorRef } from "@angular/core";
import {
  Azienda,
  Persona,
  PersonaService,
  RibaltoneDataConfiguration,
  RibaltoneDataConfigurationService,
  Utente,
  UtenteStruttura,
} from "@bds/internauta-model";
import { FormsModule } from "@angular/forms";
import { CheckboxModule } from "primeng/checkbox";

import { FILTER_TYPES, FilterDefinition, FiltersAndSorts } from "@bds/next-sdr";
import { AutoCompleteCompleteEvent, AutoCompleteModule } from "primeng/autocomplete";
import { DataOrganigrammaMode, UsersMultipleAutocompleteComponent } from "@bds/common-components";
import { InputTextModule } from "primeng/inputtext";
import { SliderModule } from "primeng/slider";
import { RadioButtonModule } from "primeng/radiobutton";
import { ToggleSwitchModule } from "primeng/toggleswitch";
import { JwtLoginService, UtenteUtilities } from "@bds/jwt-login";
import { ConfigRibaltoneView } from "../../gestione-ribaltone-shared-service.service";
import { DividerModule } from "primeng/divider";

@Component({
  selector: "app-shared-components-ribaltone",
  imports: [
    FormsModule,
    CheckboxModule,
    AutoCompleteModule,
    UsersMultipleAutocompleteComponent,
    InputTextModule,
    SliderModule,
    RadioButtonModule,
    ToggleSwitchModule,
    DividerModule,
  ],
  templateUrl: "./shared-components-ribaltone.component.html",
  styleUrl: "./shared-components-ribaltone.component.scss",
})
export class SharedComponentsRibaltoneComponent implements OnInit {
  private _ribaltoneConf: ConfigRibaltoneView = {} as ConfigRibaltoneView;
  public subscriptions: any[] = [];
  private _fontiList: RibaltoneDataConfiguration[] = null;
  private _selectedFonte: RibaltoneDataConfiguration = null;
  public dataOrganigrammaMode = DataOrganigrammaMode.NOW;

  private _azienda: Azienda;

  private _selectedCodiciEnti: string[] = null;
  public utentiStrutturaIniziali: UtenteStruttura[] = null;
  public _showCodiciEnti: boolean = false;
  public loggedUser: UtenteUtilities;
  public isLoggedUserSD = false;
  private _selectedIndirizziMailDaNotificare: string[] = null;

  @Input() set ribaltoneConf(value: ConfigRibaltoneView) {
    if (value) {
      this._ribaltoneConf = value;
      //indirizzi
      this.selectedIndirizziMailDaNotificare = this.ribaltoneConf.mailDaNotificare;
      //fonti
      if (this.ribaltoneConf.fonti && this.ribaltoneConf.fonti.length > 0) {
        this.getFontiList();
      }
      //persone
      this.popolaPersoneNotifica();
    }
  }
  get ribaltoneConf(): ConfigRibaltoneView {
    return this._ribaltoneConf;
  }
  @Input() set selectedIndirizziMailDaNotificare(value: string[]) {
    const faseCaricamento = this.selectedIndirizziMailDaNotificare == null;

    if (value) {
      this._selectedIndirizziMailDaNotificare = value;
      this.ribaltoneConf.mailDaNotificare = this.selectedIndirizziMailDaNotificare;

      if (!faseCaricamento) {
        this.onChangeRibaltoneConf();
      }
    }
  }

  get selectedIndirizziMailDaNotificare(): string[] {
    return this._selectedIndirizziMailDaNotificare;
  }

  @Input() set showCodiciEnti(value: boolean) {
    this._showCodiciEnti = value;
  }

  get showCodiciEnti(): boolean {
    return this._showCodiciEnti;
  }

  @Input() set azienda(value: Azienda) {
    this._azienda = value;
  }

  get azenda(): Azienda {
    return this._azienda;
  }

  @Input() set fontiList(value: RibaltoneDataConfiguration[]) {
    this._fontiList = value;
  }

  get fontiList(): RibaltoneDataConfiguration[] {
    return this._fontiList;
  }

  @Input() set selectedFonte(value: RibaltoneDataConfiguration) {
    const faseCaricamento = this.selectedFonte == null;

    if (value) {
      this._selectedFonte = value;
      this.ribaltoneConf.fonteSelezionata = this.selectedFonte.id;

      //popolo la lista dei codiciEntiValidi in base alla fonte che ho selezionato, li converto in stringa
      if (value.specifiche["codiciEntiValidi"]) {
        this._selectedCodiciEnti = [];
        for (const codEnte of value.specifiche["codiciEntiValidi"]) {
          this._selectedCodiciEnti.push(codEnte.toString());
        }

        /*  if (!faseCaricamento) {
          //comunico al padre che è cambiato l'oggetto
          this.onChangeRibaltoneConf();
        } */
      }
      if (!faseCaricamento) {
        //comunico al padre che è cambiato l'oggetto
        this.onChangeRibaltoneConf();
      }
    }
  }

  get selectedFonte(): RibaltoneDataConfiguration {
    return this._selectedFonte;
  }

  @Input() set selectedCodiciEnti(value: string[]) {
    const faseCaricamento = this.selectedCodiciEnti == null && value == null;
    if (value) {
      this._selectedCodiciEnti = value;
      for (let fonte of this.fontiList) {
        if (fonte.id === this.selectedFonte.id) {
          fonte.specifiche["codiciEntiValidi"] = this.selectedCodiciEnti;
        }
      }

      this.ribaltoneConf.codiciEntiValidi = [...this.selectedCodiciEnti];

      if (!faseCaricamento) {
        //comunico al padre che è cambiato l'oggetto
        this.onChangeRibaltoneConf();
      }
    }
  }

  get selectedCodiciEnti(): string[] {
    return this._selectedCodiciEnti;
  }

  @Output() ribaltoneConfChange: EventEmitter<ConfigRibaltoneView> = new EventEmitter();
  // TODO: metto un altro output qui, con l'id della fonte selezionata. e poi lo uso e lo leggo di la, così ce l'ho

  constructor(
    private personaService: PersonaService,
    private loginService: JwtLoginService,
    private changeDetector: ChangeDetectorRef,
    private ribaltoneDataConfigurationService: RibaltoneDataConfigurationService
  ) {}

  ngOnInit() {
    this.subscriptions.push(
      this.loginService.loggedUser$.subscribe((utente: UtenteUtilities) => {
        if (utente) {
          this.loggedUser = utente;
          this.isLoggedUserSD = utente.isSD();
        }
      })
    );
  }

  public getFontiList() {
    const filtri = new FiltersAndSorts();

    if (this.ribaltoneConf.fonti) {
      for (const idFonte of this.ribaltoneConf.fonti) {
        filtri.addFilter(new FilterDefinition("id", FILTER_TYPES.string.equals, idFonte));
      }

      this.subscriptions.push(
        this.ribaltoneDataConfigurationService.getData(null, filtri).subscribe((res) => {
          this.fontiList = res.results;
          const selectedIndex = this.fontiList.findIndex((fonte) => {
            return fonte.id === this.ribaltoneConf.fonteSelezionata;
          });
          this.selectedFonte = this.fontiList[selectedIndex];
        })
      );
    }
  }

  public isChecked(fonte: any): boolean {
    return this.ribaltoneConf.fonteSelezionata === fonte.id; // Controlla se il checkbox deve essere attivo
  }

  public onUtenteStrutturaSelected(event: any) {
    /*   this.selectedPersoneNotifica = []; */
    this.ribaltoneConf.idPersoneDaNotificare = [];
    for (const utenteStruttura of event) {
      if (utenteStruttura.idUtente.idPersona.id) {
        this.ribaltoneConf.idPersoneDaNotificare.push(utenteStruttura.idUtente.idPersona.id);
        //this.ribaltoneConf.idPersoneDaNotificare;
      }
    }
    this.onChangeRibaltoneConf();
  }

  private popolaPersoneNotifica() {
    const filtri = new FiltersAndSorts();
    this.utentiStrutturaIniziali = [];

    if (this.ribaltoneConf.idPersoneDaNotificare && this.ribaltoneConf.idPersoneDaNotificare.length > 0) {
      for (const idPersona of this.ribaltoneConf.idPersoneDaNotificare) {
        filtri.addFilter(new FilterDefinition("id", FILTER_TYPES.not_string.equals, idPersona));
      }
      this.subscriptions.push(
        this.personaService.getData(null, filtri).subscribe((res) => {
          if (res && res.results) {
            for (const persona of res.results) {
              this.utentiStrutturaIniziali.push({ idUtente: { idPersona: persona as Persona } as Utente } as UtenteStruttura);
            }
            this.utentiStrutturaIniziali = [...this.utentiStrutturaIniziali];
          }
        })
      );
    }

    /* for (const idPersona of this.ribaltoneConf.idPersoneDaNotificare) {
      this.utentiStrutturaIniziali.push({ idUtente: { idPersona: { id: idPersona } as Persona } as Utente } as UtenteStruttura);
    } */
  }

  public onChangeRibaltoneConf() {
    this.ribaltoneConfChange.emit();
  }
  ngOnDestroy(): void {
    this.subscriptions.forEach((s) => s.unsubscribe());
    this.subscriptions = [];
  }
}
