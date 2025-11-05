import { Injectable } from "@angular/core";
import { BehaviorSubject, Observable } from "rxjs";
import {
  AmbitoSemantico,
  PermessoEntitaStoredProcedure,
  EntitaStoredProcedure,
  PermessoStoredProcedure,
  UtenteStruttura,
  getInternautaUrl,
  BaseUrlType,
} from "@bds/internauta-model";
import { OggettonePermessiEntitaGenerator, OggettoneOperation } from "@bds/common-tools";
import { HttpClient, HttpParams } from "@angular/common/http";
import { CUSTOM_SERVER_METHODS } from "src/environments/app-constants";

@Injectable({
  providedIn: "root",
})
export class GestionePermessiService {
  private forceChildrenReloadSubject: BehaviorSubject<boolean> = new BehaviorSubject<boolean>(false);

  constructor(protected _http: HttpClient) {}

  public sendForceChildrenReload() {
    this.forceChildrenReloadSubject.next(true);
  }

  public getForceChildrenReload$(): Observable<boolean> {
    return this.forceChildrenReloadSubject.asObservable();
  }

  /**
   * HTTP GET /getPermissionsAdvanced
   * @param predicati
   * @param ambiti
   * @param tipi
   * @param aziende
   */
  /* public getPermissionsAdvanced(predicati: string[], ambiti: string[], tipi: string[], aziende: number[], ): Observable<OggettonePermessiEntitaGenerator> {
    const apiURL = getInternautaUrl(BaseUrlType.Permessi) + "/" + CUSTOM_SERVER_METHODS.getPermissionsAdvanced;
    const params = new HttpParams().set("predicati", predicati.join(", ")).set("ambiti", ambiti.join(", ")).set("tipi", tipi.join(", ")).set("aziende", aziende.join(", "));
    return this._http.get(apiURL, { params: params }) as Observable<OggettonePermessiEntitaGenerator>;
  } */

  public getDelegatiMatrint(idAziendaSelezionata: number) {
    const apiURL = getInternautaUrl(BaseUrlType.Permessi) + "/" + CUSTOM_SERVER_METHODS.getDelegatiMatrint;
    const params = new HttpParams().set("idAziendaSelezionata", idAziendaSelezionata.toString());
    return this._http.get(apiURL, { params: params }) as Observable<PermessoEntitaStoredProcedure[]>;
  }

  public getTipiAndAmbitiFromAmbitiSemantici(ambitiSemantici: AmbitoSemantico[]): { ambiti: string[]; tipi: string[] } {
    const res = {
      ambiti: null,
      tipi: null,
    };
    const ambitiSet = new Set();
    const tipiSet = new Set();
    ambitiSemantici.forEach((ambitoSemantico) => {
      ambitoSemantico.predicatiAmbiti.forEach((predicatoAmbito) => {
        ambitiSet.add(predicatoAmbito.ambito);
        tipiSet.add(predicatoAmbito.tipo);
      });
    });

    if (ambitiSet.size > 0) {
      res.ambiti = Array.from(ambitiSet);
    }
    if (tipiSet.size > 0) {
      res.tipi = Array.from(tipiSet);
    }
    return res;
  }

  public getTipoAndAmbitoAdditionalDataFromAmbitoSemantico(ambitoSemantico: AmbitoSemantico): { ambiti: string; tipi: string } {
    const res = {
      ambiti: null,
      tipi: null,
    };
    const ambitiSet = new Set();
    const tipiSet = new Set();
    ambitoSemantico.predicatiAmbiti.forEach((predicatoAmbito) => {
      ambitiSet.add(predicatoAmbito.ambito);
      tipiSet.add(predicatoAmbito.tipo);
    });
    if (ambitiSet.size > 0) {
      res.ambiti = Array.from(ambitiSet).join(";");
    }
    if (tipiSet.size > 0) {
      res.tipi = Array.from(tipiSet).join(";");
    }
    return res;
  }

  parseAddedDelegatiPermessionsToEntitaStoreProcedure(
    utentiDelegatiDaDarePermesso: PermissionDelegate[]
  ): PermessoEntitaStoredProcedure[] {
    // const permessiDaAggiungere: PermessoEntitaStoredProcedure[] = [];
    const permessiUtente = new OggettonePermessiEntitaGenerator(null);
    const predicatoDaAggiungere = "DELEGA";
    const APPLICATION = "matrint";
    const AMBITO = "DELEGATO";
    const TIPO = "DELEGA";

    if (!!utentiDelegatiDaDarePermesso && utentiDelegatiDaDarePermesso.length > 0) {
      utentiDelegatiDaDarePermesso.forEach((addDelegatoPermission) => {
        // delegato
        const soggetto = new EntitaStoredProcedure();
        soggetto.id_provenienza = addDelegatoPermission.delegato.idUtente.id;
        soggetto.schema = "baborg";
        soggetto.table = "utenti";

        // responsabile
        const oggetto = new EntitaStoredProcedure();
        oggetto.id_provenienza = addDelegatoPermission.responsabile.idUtente.id;
        oggetto.schema = "baborg";
        oggetto.table = "utenti";

        let permesso: PermessoStoredProcedure;

        permesso = permessiUtente.buildPermesso(
          predicatoDaAggiungere,
          false,
          false,
          false,
          APPLICATION,
          null,
          addDelegatoPermission.dataInizio,
          addDelegatoPermission.dataFine
        );

        permessiUtente.managePermessoOggettone(soggetto, oggetto, AMBITO, TIPO, [permesso], OggettoneOperation.ADD);
      });
    }
    return permessiUtente.getPermessiEntita();
  }
}

export interface PermissionDelegate {
  responsabile?: UtenteStruttura;
  delegato: UtenteStruttura;
  dataInizio: Date;
  dataFine?: Date;
}
