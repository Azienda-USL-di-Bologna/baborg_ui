import { Injectable } from "@angular/core";
import { HttpErrorResponse, HttpClient, HttpParams, HttpEventType, HttpResponse } from "@angular/common/http";
import { throwError, Observable } from "rxjs";

import { BaseUrlType, getInternautaUrl } from "@bds/internauta-model";
import { catchError, filter, map } from "rxjs/operators";
import { CUSTOM_SERVER_METHODS } from "src/environments/app-constants";

@Injectable({
  providedIn: "root",
})
export class ManageCsvService {
  constructor(protected _http: HttpClient) {}

  public uploadCsv(formData: FormData) {
    const apiUrl = getInternautaUrl(BaseUrlType.Baborg) + "/" + CUSTOM_SERVER_METHODS.insertImpOrgRowAndCsvUpload;
    console.log(apiUrl);
    return this._http.post(apiUrl, formData, { reportProgress: true, observe: "events" }).pipe(catchError(this.errorMgmt));
  }

  public newUploadCsv(formData: FormData): Observable<any> {
    const apiUrl = getInternautaUrl(BaseUrlType.Ribaltone) + "/" + CUSTOM_SERVER_METHODS.importaCSV;
    return this._http
      .post(apiUrl, formData, {
        //params: params,
        reportProgress: true,
        //commento perche non funziona res.utente altrimenti
        observe: "response",
      })
      .pipe(
        map((response: HttpResponse<any>) => response.body)
        // ,
        // catchError(this.errorMgmt)
      );
    //  .pipe(catchError(this.errorMgmt)) as Observable<any>;
  }

  public csvErrorDownload(uuid: string, idAzienda: number): Observable<any> {
    const url =
      getInternautaUrl(BaseUrlType.Baborg) +
      "/" +
      CUSTOM_SERVER_METHODS.downloadFileFromUUIDAndidAzienda +
      "?uuid=" +
      uuid +
      "&idAzienda=" +
      idAzienda;
    return this._http.get(url, { responseType: "blob" } /* {responseType: "arraybuffer"} */);
  }

  public csvDownloadFileOldRibaltone(idAzienda: number, tipo: string): Observable<any> {
    const url =
      getInternautaUrl(BaseUrlType.Baborg) +
      "/" +
      CUSTOM_SERVER_METHODS.downloadCSVFileFromIdAzienda +
      "?idAzienda=" +
      idAzienda +
      "&tipo=" +
      tipo;
    return this._http.get(url, { responseType: "blob" } /* {responseType: "arraybuffer"} */);
  }

  public csvDownloadFileNewRibaltone(idAzienda: number, tipo: string): Observable<any> {
    const url =
      getInternautaUrl(BaseUrlType.RibaltoneDati) +
      "/" +
      CUSTOM_SERVER_METHODS.downloadCSVFileFromIdAzienda +
      "?idAzienda=" +
      idAzienda +
      "&tipo=" +
      tipo;
    return this._http.get(url, { responseType: "blob" } /* {responseType: "arraybuffer"} */);
  }

  public downloadCsvTitolario(idAzienda: number, idVersione: number): Observable<any> {
    const url = getInternautaUrl(BaseUrlType.Titolario) + "/" + CUSTOM_SERVER_METHODS.downloadCSVFileFromIdAzienda;
    const params: HttpParams = new HttpParams().set("idAzienda", idAzienda.toString()).set("idVersione", idVersione.toString());
    return this._http.get(url, { params: params, responseType: "blob" } /* {responseType: "arraybuffer"} */);
  }

  public errorMgmt(error: HttpErrorResponse) {
    let errorMessage = "";
    if (error.error instanceof ErrorEvent) {
      // Get client-side error
      errorMessage = "Client-side error :" + error.error.message;
    } else {
      // Get server-side error
      errorMessage = `Server-side error, Error Code: ${error.status}\nMessage: ${error.message}`;
    }
    console.log(errorMessage);
    return throwError(errorMessage);
  }
}

export enum TipiVecchioImportatore {
  STRUTTURE = "Strutture",
  APPARTENENTI = "Appartenenti",
  RESPONSABILI = "Responsabili",
  TRASFORMAZIONI = "Trasformazioni",
  ANAGRAFICHE = "Anagrafiche",
}

export enum TipiNuovoImportatore {
  STRUTTURE = "Strutture",
  APPARTENENTI = "Appartenenti",
  TRASFORMAZIONI = "Trasformazioni",
  ANAGRAFICHE = "Anagrafiche",
}
