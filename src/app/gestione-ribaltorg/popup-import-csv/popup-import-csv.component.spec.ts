import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PopupImportCsvComponent } from './popup-import-csv.component';

describe('PopupImportCsvComponent', () => {
  let component: PopupImportCsvComponent;
  let fixture: ComponentFixture<PopupImportCsvComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PopupImportCsvComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PopupImportCsvComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
