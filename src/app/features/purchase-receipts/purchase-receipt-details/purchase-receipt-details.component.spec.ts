import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PurchaseReceiptDetailsComponent } from './purchase-receipt-details.component';

describe('PurchaseReceiptDetailsComponent', () => {
  let component: PurchaseReceiptDetailsComponent;
  let fixture: ComponentFixture<PurchaseReceiptDetailsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PurchaseReceiptDetailsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PurchaseReceiptDetailsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
