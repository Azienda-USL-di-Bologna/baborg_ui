import { Injectable } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { NextSDREntityProvider } from "@bds/next-sdr";
import { DatePipe } from "@angular/common";
import { BaseUrlType, getInternautaUrl } from "@bds/internauta-model";

@Injectable({
  providedIn: "root",
})
export class RuoloService extends NextSDREntityProvider {
  constructor(protected _http: HttpClient, protected _datepipe: DatePipe) {
    super(
      _http,
      _datepipe,
      {
        path: "ruolo",
        standardProjections: {},
        customProjections: {},
        collectionResourceRel: "ruolo",
        keyName: "id",
      },
      getInternautaUrl(BaseUrlType.Baborg)
    );
  }
}
