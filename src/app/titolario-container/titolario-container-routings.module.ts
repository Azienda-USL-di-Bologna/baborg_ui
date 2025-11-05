import { NgModule } from "@angular/core";
import { RouterModule, Routes } from "@angular/router";
import { TitolarioContainerComponent } from "./titolario-container.component";
import { CODICI_RUOLO } from "@bds/internauta-model";
import { RoleGuard } from "@bds/jwt-login";

const routes: Routes = [
  {
    path: "",
    component: TitolarioContainerComponent,
    children: [
      {
        path: "view",
        loadChildren: () => import("./titolario-view/titolario-view.module").then((m) => m.TitolarioViewModule),
      },
      {
        path: "build",
        loadChildren: () => import("./titolario-build/titolario-build.module").then((m) => m.TitolarioBuildModule),
        canActivate: [RoleGuard],
        data: { roles: [CODICI_RUOLO.SD, CODICI_RUOLO.CA] },
      },
      { path: "**", redirectTo: "view" },
    ],
  },
];
@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class TitolarioContainerRoutingModule {}
