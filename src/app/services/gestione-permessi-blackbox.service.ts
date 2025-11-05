import { Injectable } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { DatePipe } from "@angular/common";
import { PermissionManagerService } from "@bds/common-tools";
import { BaseUrlType, getInternautaUrl } from "@bds/internauta-model";

@Injectable({
  providedIn: "root",
})
export class GestoriPermessiBlackboxService extends PermissionManagerService {
  constructor(protected _http: HttpClient, protected datepipe: DatePipe) {
    super(_http, getInternautaUrl(BaseUrlType.Permessi), datepipe);
  }
}
