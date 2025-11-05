import { NgModule } from "@angular/core";
import { ButtonModule } from "primeng/button";
import { MessageService, ConfirmationService } from "primeng/api";
import { TableModule } from "primeng/table";
import { TreeModule } from "primeng/tree";
import { AutoCompleteModule } from "primeng/autocomplete";
import { InputTextModule } from "primeng/inputtext";
import { DatePickerModule } from "primeng/datepicker";
import { TooltipModule } from "primeng/tooltip";
import { DialogModule } from "primeng/dialog";
import { ToastModule } from "primeng/toast";
import { ConfirmDialogModule } from "primeng/confirmdialog";
import { SelectButtonModule } from "primeng/selectbutton";
import { CheckboxModule } from "primeng/checkbox";
import { SelectModule } from "primeng/select";
import { ScrollPanelModule } from "primeng/scrollpanel";
import { MessageModule } from "primeng/message";
import { DialogService } from "primeng/dynamicdialog";
import { DynamicDialogModule } from "primeng/dynamicdialog";
import { SliderModule } from "primeng/slider";
import { MultiSelectModule } from "primeng/multiselect";
import { OrderListModule } from "primeng/orderlist";
import { KeyFilterModule } from "primeng/keyfilter";
import { PanelModule } from "primeng/panel";
import { ProgressSpinnerModule } from "primeng/progressspinner";
import { FileUploadModule } from "primeng/fileupload";
import { RadioButtonModule } from "primeng/radiobutton";
import { FieldsetModule } from "primeng/fieldset";
import { ListboxModule } from "primeng/listbox";
import { SplitterModule } from "primeng/splitter";
import { InputNumberModule } from "primeng/inputnumber";
import { ContextMenuModule } from "primeng/contextmenu";
import { DividerModule } from "primeng/divider";
import { CardModule } from "primeng/card";
import { ConfirmPopupModule } from "primeng/confirmpopup";
import { TabsModule } from "primeng/tabs";
import { ChipModule } from "primeng/chip";
import { TextareaModule } from "primeng/textarea";
import { BadgeModule } from "primeng/badge";
import { OverlayBadgeModule } from "primeng/overlaybadge";
import { PopoverModule } from "primeng/popover";

@NgModule({
  declarations: [],
  imports: [
    ButtonModule,
    BadgeModule,
    OverlayBadgeModule,
    TabsModule,
    CardModule,
    DividerModule,
    ContextMenuModule,
    TableModule,
    InputNumberModule,
    TreeModule,
    AutoCompleteModule,
    DatePickerModule,
    TooltipModule,
    InputTextModule,
    DialogModule,
    ToastModule,
    ConfirmDialogModule,
    SelectButtonModule,
    CheckboxModule,
    SelectModule,
    ScrollPanelModule,
    MessageModule,
    DynamicDialogModule,
    SliderModule,
    MultiSelectModule,
    OrderListModule,
    KeyFilterModule,
    PanelModule,
    ProgressSpinnerModule,
    FileUploadModule,
    RadioButtonModule,
    FieldsetModule,
    ListboxModule,
    SplitterModule,
    SelectButtonModule,
    ConfirmPopupModule,
    ChipModule,
    TextareaModule,
    PopoverModule,
  ],
  exports: [
    ButtonModule,
    CardModule,
    BadgeModule,
    OverlayBadgeModule,
    TabsModule,
    DividerModule,
    TableModule,
    InputNumberModule,
    TreeModule,
    AutoCompleteModule,
    DatePickerModule,
    TooltipModule,
    InputTextModule,
    DialogModule,
    ToastModule,
    ConfirmDialogModule,
    SelectButtonModule,
    CheckboxModule,
    SelectModule,
    ScrollPanelModule,
    MessageModule,
    DynamicDialogModule,
    SliderModule,
    ContextMenuModule,
    MultiSelectModule,
    OrderListModule,
    KeyFilterModule,
    PanelModule,
    ProgressSpinnerModule,
    FileUploadModule,
    RadioButtonModule,
    FieldsetModule,
    ListboxModule,
    SplitterModule,
    SelectButtonModule,
    ConfirmPopupModule,
    ChipModule,
    TextareaModule,
    PopoverModule,
  ],
  providers: [ConfirmationService, MessageService, DialogService],
})
export class PrimeNgModule {}
