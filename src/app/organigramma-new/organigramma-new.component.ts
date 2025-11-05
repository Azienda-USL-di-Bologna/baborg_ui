import { Component, OnInit } from "@angular/core";
import { OrganigrammaMode } from "@bds/common-tools";
import { ApplicazioniService } from "src/app/services/applicazioni.service";

@Component({
    selector: "app-organigramma-new",
    templateUrl: "./organigramma-new.component.html",
    styleUrls: ["./organigramma-new.component.css"],
    standalone: false
})
export class OrganigrammaNewComponent implements OnInit {
  readonly organigrammaMode = OrganigrammaMode;

  constructor(private applicazioniService: ApplicazioniService) {}

  ngOnInit() {
    this.applicazioniService.appNameSelection("Baborg - Organigramma");
  }
}
