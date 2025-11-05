import { DatePipe } from "@angular/common";
import { HttpClient } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { BaseUrlType, getInternautaUrl, PersonaService } from "@bds/internauta-model";
import { NextSDREntityProvider } from "@bds/next-sdr";

@Injectable()
export class GestioneRuoliService extends NextSDREntityProvider {
  constructor(protected _http: HttpClient, protected _datepipe: DatePipe) {
    super(
      _http,
      _datepipe,
      {
        path: "personawithroles",
        standardProjections: {},
        customProjections: {},
        collectionResourceRel: "personawithroles",
        keyName: "id",
      },
      getInternautaUrl(BaseUrlType.Baborg)
    );
  }
}
