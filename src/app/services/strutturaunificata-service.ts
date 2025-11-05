import { Injectable } from "@angular/core";
import { DatePipe } from "@angular/common";
import { HttpClient, HttpHeaders, HttpParams } from "@angular/common/http";
import { StrutturaUnificata, ENTITIES_STRUCTURE, BaseUrls, getInternautaUrl, BaseUrlType } from "@bds/internauta-model";
import { Observable } from "rxjs";
import { NextSDREntityProvider, BatchOperation, NextSdrEntity } from "@bds/next-sdr";

@Injectable()
export class StrutturaUnificataService extends NextSDREntityProvider {
  private classDescriptionLocal = "StrutturaUnificataService";

  constructor(protected http: HttpClient, protected datepipe: DatePipe) {
    super(http, datepipe, ENTITIES_STRUCTURE.baborg.strutturaunificata, getInternautaUrl(BaseUrlType.Baborg));
  }

  update(elementToUpdate: StrutturaUnificata): Observable<any> {
    return super.patchHttpCall(elementToUpdate, elementToUpdate.id);
  }

  insert(elementToInsert: StrutturaUnificata, datepipe: DatePipe): Observable<any> {
    return super.postHttpCall(elementToInsert);
  }

  delete(elementToDelete: StrutturaUnificata): Observable<any> {
    return super.deleteHttpCall(elementToDelete.id);
  }

  batch(batchOperations: BatchOperation[]): Observable<any> {
    return super.batchHttpCall(batchOperations);
  }

  unificaFast(idUnificazioni: number[]): Observable<any> {
    return this.http.post(
      getInternautaUrl(BaseUrlType.Ribaltone) + "/strutturaunificata/unifica",
      idUnificazioni, // 👈 viene serializzato come JSON [1,2,3]
      {
        headers: new HttpHeaders({ "Content-Type": "application/json" }),
      }
    );
  }
  spegniUnificazione(idUnificazioni: number): Observable<any> {
    return this.http.post(
      getInternautaUrl(BaseUrlType.Ribaltone) + "/strutturaunificata/spegniunificazione",
      idUnificazioni, // 👈 viene serializzato come JSON [1,2,3]
      {
        headers: new HttpHeaders({ "Content-Type": "application/json" }),
      }
    );
  }
}
