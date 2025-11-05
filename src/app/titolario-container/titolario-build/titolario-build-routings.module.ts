import { RouterModule, Routes } from "@angular/router";
import { TitolarioBuildComponent } from "./titolario-build.component";
import { NgModule } from "@angular/core";

const routes: Routes = [
  {
    path: "",
    component: TitolarioBuildComponent,
  },
];
@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class TitolarioBuildRoutingModule {}
