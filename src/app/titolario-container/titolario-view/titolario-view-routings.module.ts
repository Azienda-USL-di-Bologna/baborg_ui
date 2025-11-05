import { RouterModule, Routes } from "@angular/router";
import { TitolarioViewComponent } from "./titolario-view.component";
import { NgModule } from "@angular/core";

const routes: Routes = [
  {
    path: "",
    component: TitolarioViewComponent,
  },
];
@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class TitolarioViewRoutingModule {}
