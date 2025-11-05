import { NgModule } from "@angular/core";
import { Routes, RouterModule } from "@angular/router";
import { UnificazioniComponent } from "./unificazioni.component";

const routes: Routes = [
  {
    path: "",
    component: UnificazioniComponent,
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class UnificazioniRoutingModule {}
