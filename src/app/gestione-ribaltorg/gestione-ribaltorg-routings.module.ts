import { NgModule } from "@angular/core";
import { Routes, RouterModule } from "@angular/router";
import { RibaltorgComponent } from "./ribaltorg/ribaltorg.component";
import { UploadCsvComponent } from "./upload-csv/upload-csv.component";
import { CODICI_RUOLO } from "@bds/internauta-model";
import { LoginGuard, RefreshLoggedUserGuard, RoleGuard } from "@bds/jwt-login";

const routes: Routes = [
  {
    path: "",
    pathMatch: "full",
    redirectTo: "lancio",
    // component: GestioneRibaltorgComponent,
  },
  {
    path: "upload-csv",
    component: UploadCsvComponent,
    canActivate: [RefreshLoggedUserGuard, LoginGuard, RoleGuard],
    data: { roles: [CODICI_RUOLO.SD, CODICI_RUOLO.CA] },
  },
  {
    path: "lancio",
    component: RibaltorgComponent,
    canActivate: [RefreshLoggedUserGuard, LoginGuard, RoleGuard],
    data: { roles: [CODICI_RUOLO.SD, CODICI_RUOLO.CA] },
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class GestioneRibaltorgRoutingModule {}
