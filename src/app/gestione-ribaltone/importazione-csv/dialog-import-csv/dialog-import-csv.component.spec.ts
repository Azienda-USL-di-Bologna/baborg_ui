import { ComponentFixture, TestBed } from "@angular/core/testing";

import { DialogImportCsvComponent } from "./dialog-import-csv.component";

describe("PopupImportCsvComponent", () => {
  let component: DialogImportCsvComponent;
  let fixture: ComponentFixture<DialogImportCsvComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DialogImportCsvComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(DialogImportCsvComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });
});
