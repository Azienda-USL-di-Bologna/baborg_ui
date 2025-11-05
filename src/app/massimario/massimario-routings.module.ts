import { NgModule } from "@angular/core";
import { Routes, RouterModule } from "@angular/router";
import { MassimarioComponent } from "./massimario.component";

const routes: Routes = [
  {
    path: "",
    component: MassimarioComponent,
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class MassimarioRoutingModule {}
