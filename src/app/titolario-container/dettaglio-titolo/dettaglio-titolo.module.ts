import { CommonModule } from "@angular/common";
import { PrimeNgModule } from "src/app/primeng.module";
import { BaborgCommonModule } from "src/app/baborg-common.module";
import { NgModule } from "@angular/core";
import { DettaglioTitoloComponent } from "./dettaglio-titolo.component";
import { TipologieDocumentaliComponent } from "./tipologie-documentali/tipologie-documentali.component";
import { ConvergenzeTitoloComponent } from "./convergenze-titolo/convergenze-titolo.component";
import { DiramazioniTitoloComponent } from "./diramazioni-titolo/diramazioni-titolo.component";

@NgModule({
  declarations: [DettaglioTitoloComponent, TipologieDocumentaliComponent, DiramazioniTitoloComponent, ConvergenzeTitoloComponent],
  imports: [CommonModule, PrimeNgModule, BaborgCommonModule],
  exports: [DettaglioTitoloComponent],
})
export class DettaglioTitoloModule {}
