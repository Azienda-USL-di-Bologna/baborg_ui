// import { MassimarioService } from "./services/massimario.service";
import { BrowserModule } from "@angular/platform-browser";
import { BrowserAnimationsModule } from "@angular/platform-browser/animations";
import { NgModule } from "@angular/core";
import { provideHttpClient, withInterceptorsFromDi } from "@angular/common/http";
import { RouterModule } from "@angular/router";
import { rootRouterConfig } from "./app.routes";

// pagine
import { HomepageComponent } from "./homepage/homepage.component";

// componenti
import { AppComponent } from "./app.component";

// login
import { JwtLoginModule } from "@bds/jwt-login";
import { loginModuleConfig } from "./config/module-config";
import { BaborgCommonModule } from "./baborg-common.module";

/* Registro la data italiana */
import { DatePipe } from "@angular/common";
import { LOCALE_ID } from "@angular/core";
import { registerLocaleData } from "@angular/common";
import localeIt from "@angular/common/locales/it";
import localeItExtra from "@angular/common/locales/extra/it";
import { HeaderFeaturesModule, HeaderModule } from "@bds/common-components";
import { ContextMenuModule } from "primeng/contextmenu";
import { NgIdleKeepaliveModule } from "@ng-idle/keepalive";

import { appConfig } from "./app.config";

registerLocaleData(localeIt, "it-IT", localeItExtra);

@NgModule({
  declarations: [AppComponent, HomepageComponent],
  bootstrap: [AppComponent],
  imports: [
    JwtLoginModule.forRoot(loginModuleConfig),
    BrowserModule,
    RouterModule.forRoot(rootRouterConfig, { useHash: false }),
    BrowserAnimationsModule,
    BaborgCommonModule,
    HeaderModule,
    HeaderFeaturesModule,
    BrowserModule,
    BrowserAnimationsModule,
    NgIdleKeepaliveModule.forRoot(),
    ContextMenuModule,
  ],
  providers: [
    { provide: LOCALE_ID, useValue: "it-IT" },
    DatePipe,
    provideHttpClient(withInterceptorsFromDi()),
    ...appConfig.providers,
  ],
})
export class AppModule {}
