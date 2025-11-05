import { Injectable } from "@angular/core";
import { DatePipe } from "@angular/common";
import { HttpClient } from "@angular/common/http";
import { NextSDREntityProvider } from "@bds/next-sdr";
import { BaseUrlType, ENTITIES_STRUCTURE, getInternautaUrl } from "@bds/internauta-model";

@Injectable({ providedIn: "root" })
export class UtenteStrutturaService extends NextSDREntityProvider {
  constructor(protected http: HttpClient, protected datepipe: DatePipe) {
    super(http, datepipe, ENTITIES_STRUCTURE.baborg.utentestruttura, getInternautaUrl(BaseUrlType.Baborg));
  }
}
