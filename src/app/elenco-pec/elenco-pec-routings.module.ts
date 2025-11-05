import { NgModule } from "@angular/core";
import { Routes, RouterModule } from "@angular/router";
import { ElencoPecComponent } from "./elenco-pec.component";

const routes: Routes = [
  {
    path: "",
    component: ElencoPecComponent,
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class ElencoPecRoutingModule {}
