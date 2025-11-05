import { NgModule } from "@angular/core";
import { Routes, RouterModule } from "@angular/router";
import { OrganigrammaNewComponent } from "./organigramma-new.component";

const routes: Routes = [
  {
    path: "",
    component: OrganigrammaNewComponent,
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class OrganigrammaNewRoutingModule {}
