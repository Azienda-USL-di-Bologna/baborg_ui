import { NgModule } from "@angular/core";
import { Routes, RouterModule } from "@angular/router";
import { AssociaPecStruttureComponent } from "./associa-pec-strutture.component";

const routes: Routes = [
  {
    path: "",
    component: AssociaPecStruttureComponent,
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class AssociaPecStruttureRoutingModule {}
