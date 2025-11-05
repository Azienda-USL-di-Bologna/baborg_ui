import { Injectable } from "@angular/core";
import { NextSDREntityProvider } from "@bds/next-sdr";
import { HttpClient } from "@angular/common/http";
import { BaseUrlType, ENTITIES_STRUCTURE, getInternautaUrl } from "@bds/internauta-model";
import { DatePipe } from "@angular/common";

@Injectable()
export class MassimarioService extends NextSDREntityProvider {
  constructor(protected _http: HttpClient, protected _datepipe: DatePipe) {
    super(_http, _datepipe, ENTITIES_STRUCTURE.scripta.massimario, getInternautaUrl(BaseUrlType.Scripta));
  }
}
