import { Injectable } from "@angular/core";
import { Abilitazione } from "@bds/common-tools";
import { Azienda, Struttura, ENTITIES_STRUCTURE, StoricoRelazioneService, StoricoRelazione } from "@bds/internauta-model";
import { AdditionalDataDefinition, FilterDefinition, FiltersAndSorts, FILTER_TYPES, PagingConf } from "@bds/next-sdr";
import { BehaviorSubject, Observable } from "rxjs";

@Injectable()
export class UfficiService {
  private azienda$ = new BehaviorSubject<Azienda>(null);
  private ufficioSelezionato$ = new BehaviorSubject<Struttura>(null);

  public ufficioSelected: Struttura = null;
  public idStructuresFilteredByRoleArray: number[] = [];
  public selectdProjection: string =
    ENTITIES_STRUCTURE.baborg.struttura.customProjections.StrutturaWithAttributiStrutturaIdAziendaIdStrutturaPadreExpandedCustom;

  constructor(private storicoRelazioneService: StoricoRelazioneService) {}

  public get aziendaEvent(): Observable<Azienda> {
    return this.azienda$.asObservable();
  }

  public get ufficioSelezionatoEvent(): Observable<Struttura> {
    return this.ufficioSelezionato$.asObservable();
  }

  public manageAziendaSelection(selectedAzienda: Azienda) {
    this.azienda$.next(selectedAzienda);
  }

  public manageUfficioSelection(selectedUfficio: Struttura) {
    this.ufficioSelected = selectedUfficio;
    this.ufficioSelezionato$.next(selectedUfficio);
  }

  private buildInitialFilterAndSorts(
    azienda: Azienda,
    roles: string[],
    predicates: string[],
    abilitazioni: Abilitazione[]
  ): FiltersAndSorts {
    const initialConstraints: FiltersAndSorts = new FiltersAndSorts();
    //let _dataRiferimento: Date = new Date();

    initialConstraints.addFilter(
      new FilterDefinition("idStrutturaFiglia.idAzienda.id", FILTER_TYPES.not_string.equals, azienda.id)
    );
    initialConstraints.addFilter(new FilterDefinition("idStrutturaFiglia.ufficio", FILTER_TYPES.not_string.equals, false));

    if ((roles && roles.length > 0) || (abilitazioni && abilitazioni.length > 0) || (abilitazioni && abilitazioni.length > 0)) {
      initialConstraints.addAdditionalData(new AdditionalDataDefinition("OperationRequested", "FilterStruttureRuolo"));
    }

    // Filtro ruoli
    if (roles && roles.length > 0) {
      let ruoloStringList: string = "";
      roles.forEach((ruolo) => {
        ruoloStringList += ruolo + ";";
      });
      if (ruoloStringList.endsWith(";")) {
        ruoloStringList = ruoloStringList.substr(0, ruoloStringList.length - 1);
      }
      const additionalDataRuolo: AdditionalDataDefinition = new AdditionalDataDefinition("ruoli", ruoloStringList);
      initialConstraints.addAdditionalData(additionalDataRuolo);
    }

    // Filtro permessi
    if (predicates && predicates.length > 0) {
      let predicatiStringList: string = "";
      predicates.forEach((predicato) => {
        predicatiStringList += predicato + ";";
      });
      if (predicatiStringList.endsWith(";")) {
        predicatiStringList = predicatiStringList.substr(0, predicatiStringList.length - 1);
      }
      const additionalDataPredicato: AdditionalDataDefinition = new AdditionalDataDefinition("predicati", predicatiStringList);
      initialConstraints.addAdditionalData(additionalDataPredicato);
    }

    // Filtro abilitazioni
    if (abilitazioni && abilitazioni.length > 0) {
      let abilitazioniStringList: string = "";
      abilitazioni.forEach((abilitazione) => {
        abilitazioniStringList += abilitazione + ";";
      });
      if (abilitazioniStringList.endsWith(";")) {
        abilitazioniStringList = abilitazioniStringList.substr(0, abilitazioniStringList.length - 1);
      }
      const additionalDataAbilitazione: AdditionalDataDefinition = new AdditionalDataDefinition(
        "abilitazioni",
        abilitazioniStringList
      );
      initialConstraints.addAdditionalData(additionalDataAbilitazione);
    }

    /* const additionalData: AdditionalDataDefinition = new AdditionalDataDefinition(
      "dataRiferimento",
      _dataRiferimento.getTime().toString()
    );
    initialConstraints.addAdditionalData(additionalData); */

    return initialConstraints;
  }

  public trasformValuesAfterSearch(values: StoricoRelazione[]): Struttura[] {
    const strutture: Struttura[] = values.map((sr) => sr.idStrutturaFiglia);
    return strutture;
  }

  public structuresFilteredByRole(azienda: Azienda, roles: string[], predicates: string[], abilitazioni: Abilitazione[]): void {
    let filteredStrutturePerRuolo: Struttura[];
    this.idStructuresFilteredByRoleArray = [];
    this.storicoRelazioneService
      .getData(
        ENTITIES_STRUCTURE.baborg.storicorelazione.standardProjections.StoricoRelazioneWithIdStrutturaFiglia,
        this.buildInitialFilterAndSorts(azienda, roles, predicates, abilitazioni),
        null,
        this.buildPageConfig()
      )
      .subscribe((res) => {
        filteredStrutturePerRuolo = this.trasformValuesAfterSearch(res.results);
        filteredStrutturePerRuolo.forEach((struttura) => this.idStructuresFilteredByRoleArray.push(struttura.id));
        console.log("strutture filtrate", this.idStructuresFilteredByRoleArray);
      });
  }

  private buildPageConfig(): PagingConf {
    const pageConfNoLimit: PagingConf = {
      conf: {
        page: 0,
        size: 999999,
      },
      mode: "PAGE",
    };
    return pageConfNoLimit;
  }
}
