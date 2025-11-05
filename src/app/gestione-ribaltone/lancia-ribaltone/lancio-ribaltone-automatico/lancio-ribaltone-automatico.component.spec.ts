import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LancioRibaltoneAutomaticoComponent } from './lancio-ribaltone-automatico.component';

describe('LancioRibaltoneAutomaticoComponent', () => {
  let component: LancioRibaltoneAutomaticoComponent;
  let fixture: ComponentFixture<LancioRibaltoneAutomaticoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LancioRibaltoneAutomaticoComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(LancioRibaltoneAutomaticoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
