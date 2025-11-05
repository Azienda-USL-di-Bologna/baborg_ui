import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ImportazioneCsvComponent } from './importazione-csv.component';

describe('ImportazioneCsvComponent', () => {
  let component: ImportazioneCsvComponent;
  let fixture: ComponentFixture<ImportazioneCsvComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ImportazioneCsvComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ImportazioneCsvComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
