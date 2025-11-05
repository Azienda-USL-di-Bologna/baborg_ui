import { NgModule } from "@angular/core";
import { Routes, RouterModule } from "@angular/router";
import { UfficiComponent } from "./uffici.component";

const routes: Routes = [
  {
    path: "",
    component: UfficiComponent,
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class UfficiRoutingModule {}
