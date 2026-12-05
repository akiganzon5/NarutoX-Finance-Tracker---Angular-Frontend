import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PurchaseReceiptFormComponent } from './purchase-receipt-form.component';

describe('PurchaseReceiptFormComponent', () => {
  let component: PurchaseReceiptFormComponent;
  let fixture: ComponentFixture<PurchaseReceiptFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PurchaseReceiptFormComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PurchaseReceiptFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
