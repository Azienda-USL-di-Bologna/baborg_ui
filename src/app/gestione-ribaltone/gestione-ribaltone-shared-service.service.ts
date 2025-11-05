import { Injectable } from "@angular/core";
import {
  BaseUrlType,
  getInternautaUrl,
  DatiDaImportareAnagrafica,
  DatiDaImportareAppartenente,
  DatiDaImportareStruttura,
  DatiDaImportareTrasformazione,
} from "@bds/internauta-model";
import { Observable } from "rxjs";
import { HttpClient, HttpParams } from "@angular/common/http";
@Injectable({
  providedIn: "root",
})
export class GestioneRibaltoneSharedService {
  constructor(protected http: HttpClient) {}

  public updateRibaltoneConf(configRibaltoneView: ConfigRibaltoneView, idAzienda: number): Observable<any> {
    const apiURL = getInternautaUrl(BaseUrlType.RibaltoneDati) + "/" + "updateRibaltoneConf";
    const params = new HttpParams().set("idAzienda", idAzienda);
    return this.http.post(apiURL, configRibaltoneView, { params: params }) as Observable<any>;
  }

  public ribaltaAndGetUserReport(
    codiceAzienda: string,
    configRibaltoneView: ConfigRibaltoneView,
    typeUserReport: string = "HTML"
  ): Observable<any> {
    const apiURL = getInternautaUrl(BaseUrlType.Ribaltone) + "/" + "ribaltaAndGetUserReport";
    const params = new HttpParams().set("codiceAzienda", codiceAzienda).set("typeUserReport", typeUserReport);
    return this.http.post(apiURL, configRibaltoneView, { params: params, observe: "response" }) as Observable<any>;
  }

  public ribaltaPostUserReport(codiceAzienda: string, idSelectedConfiguration: string, idRibaltTree: number): Observable<any> {
    const apiURL = getInternautaUrl(BaseUrlType.Ribaltone) + "/" + "ribaltaPostUserReport";
    const params = new HttpParams()
      .set("codiceAzienda", codiceAzienda)
      .set("idSelectedConfiguration", idSelectedConfiguration)
      .set("idRibaltTree", idRibaltTree.toString());
    return this.http.post(apiURL, null, { params: params }) as Observable<any>;
  }

  public ribaltaDeleteCache(codiceAzienda: string, idSelectedConfiguration: string, idRibaltTree: number): Observable<any> {
    const apiURL = getInternautaUrl(BaseUrlType.Ribaltone) + "/" + "ribaltaDeleteCache";
    const params = new HttpParams()
      .set("codiceAzienda", codiceAzienda)
      .set("idSelectedConfiguration", idSelectedConfiguration)
      .set("idRibaltTree", idRibaltTree.toString());
    return this.http.post(apiURL, null, { params: params }) as Observable<any>;
  }

  //funzione che compara due oggetti e ritorna true se sono identici
  public areObjectsEqual(obj1: ConfigRibaltoneView, obj2: ConfigRibaltoneView): boolean {
    // Verifica che entrambi gli oggetti siano dello stesso tipo
    if (obj1 === obj2) return true; // se sono lo stesso oggetto o entrambi null/undefined

    if (typeof obj1 !== "object" || typeof obj2 !== "object" || obj1 === null || obj2 === null) {
      return false;
    }

    // Verifica che abbiano lo stesso numero di proprietà
    const keys1 = Object.keys(obj1);
    const keys2 = Object.keys(obj2);

    if (keys1.length !== keys2.length) return false;

    // Confronta ogni coppia di proprietà
    for (let key of keys1) {
      if (!keys2.includes(key)) return false; // proprietà non esistente nell'altro oggetto
      if (obj1[key] !== obj2[key]) return false; // valori non uguali
    }

    return true;
  }
}
export interface ConfigRibaltoneView {
  attivo: boolean;
  fonti: string[];
  idPersoneDaNotificare: number[];
  fonteSelezionata: string;
  codiciEntiValidi: string[];
  note: string;
  tolleranzaTrasformazioni: number;
  tolleranzaAnagrafica: number;
  tolleranzaAppartenenti: number;
  tolleranzaStrutture: number;
  mailDaNotificare: string[];
}

export enum AzioneOperation {
  INSERT = "INSERT",
  UPDATE = "EDIT",
  DELETE = "DELETE",
  CHIUSURA = "CHIUSURA",
  CAMBIO_PADRE = "CAMBIO_PADRE",
  RINOMINA = "RINOMINA",
  CONFLUENZA = "CONFLUENZA",
  EDIT = "EDIT",
}

export enum TipoOperation {
  ANAGRAFICHE = "ANAGRAFICHE",
  STRUTTURE = "STRUTTURE",
  APPARTENENTI = "APPARTENENTI",
  TRASFORMAZIONI = "TRASFORMAZIONI",
  UNIFICAZIONI = "UNIFICAZIONI",
}
export interface Operation {
  azione: AzioneOperation;
  tipo: TipoOperation;
  entitaCoinvolta: DatiDaImportareAnagrafica | any;
  nomeCasella?: string;
  pair?: any;
  tipoUnificazione?: string;
  unificazioniDaGestire?: any;
  strutturaPerGestioneContatti?: any;
  listOfEdit?: any[];
  descrizioniAggiuntive?: any;
}

export enum TabToSelect {
  LANCIA = "Ribaltone",
  IMPORTA = "Importazioni CSV",
}

export enum OperationListType {
  listOfOperationAnagrafica = "listOfOperationAnagrafica",
  listOfOperationStruttura = "listOfOperationStruttura",
  listOfOperationAppartenente = "listOfOperationAppartenente",
  listOfOperationTrasformazione = "listOfOperationTrasformazione",
  listOfOperationUnificazioneStruttura = "listOfOperationUnificazioneStruttura",
  listOfOperationUnificazioneAppartenente = "listOfOperationUnificazioneAppartenente",
}

export type Operations = {
  [key in OperationListType]: Operation[];
};
