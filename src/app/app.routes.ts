import { Routes } from "@angular/router";
import { HomepageComponent } from "./homepage/homepage.component";
import { JwtLoginComponent, LoggedOutPageComponent } from "@bds/jwt-login";
import { NoLoginGuard, LoginGuard, RefreshLoggedUserGuard, RoleGuard, RoleOrResponsabileOrDelegatoGuard } from "@bds/jwt-login";
import { CODICI_RUOLO } from "@bds/internauta-model";
import { AmministrazioneMessaggiComponent, PageNotFoundComponent } from "@bds/common-components";
import { LOGIN_ROUTE, HOME_ROUTE, LOGGED_OUT_ROUTE } from "src/environments/app-constants";
import { GestioneRibaltoneComponent } from "./gestione-ribaltone/gestione-ribaltone.component";

export const rootRouterConfig: Routes = [
  { path: "", redirectTo: "homepage", pathMatch: "full" },
  { path: LOGIN_ROUTE, component: JwtLoginComponent, canActivate: [NoLoginGuard], data: {} },
  { path: HOME_ROUTE, component: HomepageComponent, canActivate: [RefreshLoggedUserGuard, LoginGuard] },
  { path: LOGGED_OUT_ROUTE, component: LoggedOutPageComponent },
  {
    path: "organigramma-new",
    loadChildren: () => import("./organigramma-new/organigramma-new.module").then((m) => m.OrganigrammaNewModule),
    canActivate: [RefreshLoggedUserGuard, LoginGuard],
    data: { roles: [CODICI_RUOLO.CA, CODICI_RUOLO.SD] },
  },
  {
    path: "strutture-unificate",
    loadChildren: () => import("./unificazioni/unificazioni.module").then((m) => m.UnificazioniModule),
    canActivate: [RefreshLoggedUserGuard, LoginGuard, RoleGuard],
    data: { roles: [CODICI_RUOLO.CA, CODICI_RUOLO.SD] },
  },
  {
    path: "associa-pec-strutture",
    loadChildren: () => import("./associa-pec-strutture/associa-pec-strutture.module").then((m) => m.AssociaPecStruttureModule),
    canActivate: [RefreshLoggedUserGuard, LoginGuard, RoleGuard],
    data: { roles: [CODICI_RUOLO.CA, CODICI_RUOLO.SD] },
  },
  {
    path: "anagrafe-pec",
    loadChildren: () => import("./elenco-pec/elenco-pec.module").then((m) => m.ElencoPecModule),
    canActivate: [RefreshLoggedUserGuard, LoginGuard, RoleGuard],
    data: { roles: [CODICI_RUOLO.CA, CODICI_RUOLO.SD] },
  },
  {
    path: "ribaltorg",
    loadChildren: () => import("./gestione-ribaltorg/gestione-ribaltorg.module").then((m) => m.GestioneRibaltorgModule),
    canActivate: [RefreshLoggedUserGuard, LoginGuard, RoleGuard],
    data: { roles: [CODICI_RUOLO.CA, CODICI_RUOLO.SD] },
  },
  {
    path: "gestione-ribaltone",
    component: GestioneRibaltoneComponent,
    canActivate: [RefreshLoggedUserGuard, LoginGuard, RoleGuard],
    data: { roles: [CODICI_RUOLO.CA, CODICI_RUOLO.SD] },
  },
  {
    path: "massimario",
    loadChildren: () => import("./massimario/massimario.module").then((m) => m.MassimarioModule),
    canActivate: [RefreshLoggedUserGuard, LoginGuard, RoleGuard],
    data: { roles: [CODICI_RUOLO.CA, CODICI_RUOLO.SD] },
  },
  {
    path: "amministrazione-messaggi",
    component: AmministrazioneMessaggiComponent,
    canActivate: [RefreshLoggedUserGuard, LoginGuard, RoleGuard],
    data: { roles: [CODICI_RUOLO.CA, CODICI_RUOLO.SD] },
  },
  {
    path: "gestione-ruoli",
    loadChildren: () => import("./gestione-ruoli/gestione-ruoli.module").then((m) => m.GestioneRuoliModule),
    canActivate: [RefreshLoggedUserGuard, LoginGuard, RoleGuard],
    data: { roles: [CODICI_RUOLO.CA, CODICI_RUOLO.SD] },
  },
  {
    path: "gestione-permessi",
    loadChildren: () => import("./gestione-permessi/gestione-permessi.module").then((m) => m.GestionePermessiModule),
    canActivate: [RefreshLoggedUserGuard, LoginGuard, RoleOrResponsabileOrDelegatoGuard],
    data: { roles: [CODICI_RUOLO.CA, CODICI_RUOLO.SD] },
  },
  {
    path: "pool",
    loadChildren: () => import("./uffici/uffici.module").then((m) => m.UfficiModule),
    canActivate: [RefreshLoggedUserGuard, LoginGuard],
  },
  {
    path: "titolario",
    loadChildren: () => import("./titolario-container/titolario-container.module").then((m) => m.TitolarioContainerModule),
    canActivate: [RefreshLoggedUserGuard, LoginGuard],
  },
  { path: "**", component: PageNotFoundComponent },
];
