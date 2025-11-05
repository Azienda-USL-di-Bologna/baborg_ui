import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TabellaCsvImportatiComponent } from './tabella-csv-importati.component';

describe('TabellaCsvImportatiComponent', () => {
  let component: TabellaCsvImportatiComponent;
  let fixture: ComponentFixture<TabellaCsvImportatiComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TabellaCsvImportatiComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TabellaCsvImportatiComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
