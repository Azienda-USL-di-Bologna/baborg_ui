import { ComponentFixture, TestBed } from '@angular/core/testing';

import { StoricoRibaltoniComponent } from './storico-ribaltoni.component';

describe('StoricoRibaltoniComponent', () => {
  let component: StoricoRibaltoniComponent;
  let fixture: ComponentFixture<StoricoRibaltoniComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StoricoRibaltoniComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(StoricoRibaltoniComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
