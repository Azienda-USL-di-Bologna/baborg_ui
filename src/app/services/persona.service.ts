import { Injectable } from "@angular/core";
import { DatePipe } from "@angular/common";
import { HttpClient } from "@angular/common/http";
import { NextSDREntityProvider } from "@bds/next-sdr";
import { BaseUrlType, ENTITIES_STRUCTURE, getInternautaUrl } from "@bds/internauta-model";

@Injectable({
  providedIn: "root",
})
export class PersonaService extends NextSDREntityProvider {
  constructor(protected _http: HttpClient, protected _datepipe: DatePipe) {
    super(_http, _datepipe, ENTITIES_STRUCTURE.baborg.persona, getInternautaUrl(BaseUrlType.Baborg));
  }
}
