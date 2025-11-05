import { ComponentFixture, TestBed } from "@angular/core/testing";

import { DialogExportCsvComponent } from "./dialog-export-csv.component";

describe("PopupImportCsvComponent", () => {
  let component: DialogExportCsvComponent;
  let fixture: ComponentFixture<DialogExportCsvComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DialogExportCsvComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(DialogExportCsvComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });
});
