import { Component, OnInit } from "@angular/core";
import { ApplicazioniService } from "src/app/services/applicazioni.service";

@Component({
  selector: "app-elenco-pec",
  templateUrl: "./elenco-pec.component.html",
  styleUrls: ["./elenco-pec.component.scss"],
  standalone: false,
})
export class ElencoPecComponent implements OnInit {
  public _usaTableSupport = true;

  constructor(private applicazioniService: ApplicazioniService) {}

  ngOnInit() {
    this.applicazioniService.appNameSelection("Baborg - Anagrafe delle Pec aziendali");
  }
}
