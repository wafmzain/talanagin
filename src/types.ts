export interface Person {
  id: string;
  name: string;
  color: string;
}

export interface BillItem {
  id: string;
  name: string;
  price: number;
  qty: number;
  assignedTo: string[]; // array of Person IDs
}

export type DiscountType = 'percent' | 'nominal';

export interface BillExtras {
  taxPercent: number;
  servicePercent: number;
  discountType: DiscountType;
  discountValue: number;
  deliveryFee?: number;
}

export interface PaymentInfo {
  bankName: string;
  accountNumber: string;
  accountHolder: string;
}

export interface PersonItemShare {
  itemId: string;
  itemName: string;
  qty: number;
  lineTotal: number;
  sharedByCount: number;
  shareAmount: number;
}

export interface PersonSummary {
  person: Person;
  items: PersonItemShare[];
  subtotal: number;
  discountShare: number;
  serviceShare: number;
  taxShare: number;
  deliveryShare: number;
  total: number;
}

export interface SplitResult {
  summaries: PersonSummary[];
  unassignedItems: BillItem[];
  allItemsSubtotal: number;
  assignedSubtotal: number;
  totalDiscount: number;
  totalService: number;
  totalTax: number;
  totalDelivery: number;
  grandTotal: number;
}
