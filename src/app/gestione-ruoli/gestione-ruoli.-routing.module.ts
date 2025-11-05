import { NgModule } from "@angular/core";
import { Routes, RouterModule } from "@angular/router";
import { GestioneRuoliComponent } from "./gestione-ruoli.component";

const routes: Routes = [
  {
    path: "",
    component: GestioneRuoliComponent,
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class GestioneRuoliRoutingModule {}
