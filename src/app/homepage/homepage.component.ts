import { Component, OnInit, AfterViewInit } from "@angular/core";
import { JwtLoginService } from "@bds/jwt-login";
import { CODICI_RUOLO } from "@bds/internauta-model";
import { ApplicazioniService } from "src/app/services/applicazioni.service";

@Component({
    selector: "app-homepage",
    templateUrl: "./homepage.component.html",
    styleUrls: ["./homepage.component.css"],
    standalone: false
})
export class HomepageComponent implements OnInit {
  public CODICI_RUOLO: any;

  constructor(
    public loginService: JwtLoginService,
    private applicazioniService: ApplicazioniService
  ) {}

  ngOnInit() {
    this.CODICI_RUOLO = CODICI_RUOLO;
    this.applicazioniService.appNameSelection("");
  }
}
