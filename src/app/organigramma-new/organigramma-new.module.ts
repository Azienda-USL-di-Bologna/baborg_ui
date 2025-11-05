import { NgModule } from "@angular/core";
import { BaborgCommonModule } from "../baborg-common.module";
import { OrganigrammaNewRoutingModule } from "./organigramma-new-routings.module";
import { OrganigrammaNewComponent } from "./organigramma-new.component";

@NgModule({
  imports: [OrganigrammaNewRoutingModule, BaborgCommonModule],
  declarations: [OrganigrammaNewComponent],
  providers: [],
})
export class OrganigrammaNewModule {}
