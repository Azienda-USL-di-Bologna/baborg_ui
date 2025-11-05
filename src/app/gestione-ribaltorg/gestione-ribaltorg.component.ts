import { Component, OnInit } from "@angular/core";
import { ApplicazioniService } from "src/app/services/applicazioni.service";

@Component({
    selector: "app-gestione-ribaltorg",
    templateUrl: "./gestione-ribaltorg.component.html",
    styleUrls: ["./gestione-ribaltorg.component.css"],
    standalone: false
})
export class GestioneRibaltorgComponent implements OnInit {
  constructor(private applicazioniService: ApplicazioniService) {}

  ngOnInit() {
    this.applicazioniService.appNameSelection("Baborg - Ribaltorg");
  }
}
