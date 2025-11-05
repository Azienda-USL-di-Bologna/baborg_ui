import { NgModule } from "@angular/core";

// Moduli
import { FormsModule, ReactiveFormsModule } from "@angular/forms";
import { CommonModule } from "@angular/common";
import { NextSdrModule } from "@bds/next-sdr";
import { PrimengPluginModule } from "@bds/primeng-plugin";
import { CommonComponentsModule } from "@bds/common-components";
import { RubrintModule } from "@bds/rubrint";
import { CommonToolsModule } from "@bds/common-tools";
import { PrimeNgModule } from "./primeng.module";

// Componenti
import { ComboAziendeComponent } from "./combo-aziende/combo-aziende.component";
import { ComboStruttureNewComponent } from "./combo-strutture-new/combo-strutture-new.component";
import { ComboTipiOperazioneComponent } from "./unificazioni/strutture-unificate/compo-tipi-operazione/combo-tipi-operazione.component";
import { ComboUtentiComponent } from "./combo-utenti/combo-utenti.component";
import { GestoriPecComponent } from "./gestori-pec/gestori-pec.component";

@NgModule({
  declarations: [
    ComboAziendeComponent,
    ComboTipiOperazioneComponent,
    ComboStruttureNewComponent,
    ComboUtentiComponent,
    GestoriPecComponent,
  ],
  imports: [
    FormsModule,
    ReactiveFormsModule,
    PrimeNgModule,
    NextSdrModule,
    PrimengPluginModule,
    CommonToolsModule,
    CommonComponentsModule,
    RubrintModule,
    CommonModule,
  ],
  exports: [
    FormsModule,
    ReactiveFormsModule,
    PrimeNgModule,
    NextSdrModule,
    PrimengPluginModule,
    CommonToolsModule,
    CommonComponentsModule,
    CommonModule,
    ComboAziendeComponent,
    ComboTipiOperazioneComponent,
    ComboStruttureNewComponent,
    ComboUtentiComponent,
    GestoriPecComponent,
  ],
})
export class BaborgCommonModule {}
