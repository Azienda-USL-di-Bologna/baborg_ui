import { Injectable } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { NextSDREntityProvider } from "@bds/next-sdr";
import { DatePipe } from "@angular/common";
import { BaseUrlType, ENTITIES_STRUCTURE, getInternautaUrl } from "@bds/internauta-model";
import { Observable, Subject } from "rxjs";

@Injectable({
  providedIn: "root",
})
export class ApplicazioniService extends NextSDREntityProvider {
  constructor(protected _http: HttpClient, protected _datepipe: DatePipe) {
    super(_http, _datepipe, ENTITIES_STRUCTURE.configurazione.applicazione, getInternautaUrl(BaseUrlType.Configurazione));
  }
  private _appName = new Subject<string>();

  public get appNameEvent(): Observable<string> {
    return this._appName.asObservable();
  }

  public appNameSelection(appName: string) {
    this._appName.next(appName);
  }
}
