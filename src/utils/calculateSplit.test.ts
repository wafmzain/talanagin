import { describe, expect, it } from 'vitest';
import { calculateSplit } from './calculateSplit';
import { BillExtras, BillItem, Person } from '../types';

const people: Person[] = [
  { id: 'p1', name: 'John Doe', color: '#10B981' },
  { id: 'p2', name: 'Jane Doe', color: '#3B82F6' },
  { id: 'p3', name: 'Alex Smith', color: '#F59E0B' },
];

describe('calculateSplit', () => {
  it('splits shared items equally and applies proportional service & tax', () => {
    const items: BillItem[] = [
      { id: 'i1', name: 'Nasi Goreng', price: 50000, qty: 1, assignedTo: ['p1'] },
      { id: 'i2', name: 'Ayam Bakar', price: 30000, qty: 1, assignedTo: ['p2'] },
      { id: 'i3', name: 'Kentang Goreng', price: 20000, qty: 1, assignedTo: ['p1', 'p2'] },
    ];
    const extras: BillExtras = {
      servicePercent: 5,
      taxPercent: 10,
      discountType: 'nominal',
      discountValue: 0,
    };

    const result = calculateSplit(people, items, extras);

    // Subtotal: Wafi = 60,000 (60%), Budi = 40,000 (40%), Rina = 0
    // Service 5% = 5,000 -> total after service = 105,000
    // Tax 10% on 105,000 = 10,500 -> grand total = 115,500
    expect(result.assignedSubtotal).toBe(100000);
    expect(result.totalService).toBe(5000);
    expect(result.totalTax).toBe(10500);
    expect(result.grandTotal).toBe(115500);

    const wafi = result.summaries.find((s) => s.person.id === 'p1')!;
    const budi = result.summaries.find((s) => s.person.id === 'p2')!;
    const rina = result.summaries.find((s) => s.person.id === 'p3')!;

    expect(wafi.subtotal).toBe(60000);
    expect(wafi.total).toBe(69300); // 60% of 115,500
    expect(budi.subtotal).toBe(40000);
    expect(budi.total).toBe(46200); // 40% of 115,500
    expect(rina.total).toBe(0);
  });

  it('applies nominal discount proportionally and tracks unassigned items', () => {
    const items: BillItem[] = [
      { id: 'i1', name: 'Kopi Susu', price: 25000, qty: 2, assignedTo: ['p1'] }, // 50,000
      { id: 'i2', name: 'Matcha', price: 50000, qty: 1, assignedTo: ['p2'] }, // 50,000
      { id: 'i3', name: 'Air Mineral', price: 10000, qty: 1, assignedTo: [] }, // unassigned
    ];
    const extras: BillExtras = {
      servicePercent: 0,
      taxPercent: 10,
      discountType: 'nominal',
      discountValue: 20000,
    };

    const result = calculateSplit(people, items, extras);

    expect(result.unassignedItems).toHaveLength(1);
    expect(result.assignedSubtotal).toBe(100000);
    expect(result.totalDiscount).toBe(20000);
    expect(result.totalTax).toBe(8000); // 10% of 80,000
    expect(result.grandTotal).toBe(88000);

    const wafi = result.summaries.find((s) => s.person.id === 'p1')!;
    expect(wafi.discountShare).toBe(10000);
    expect(wafi.total).toBe(44000);
  });

  it('reconciles rounding remainders so sum of person totals equals grandTotal', () => {
    const items: BillItem[] = [
      { id: 'i1', name: 'Platter', price: 10000, qty: 1, assignedTo: ['p1', 'p2', 'p3'] },
    ];
    const extras: BillExtras = {
      servicePercent: 0,
      taxPercent: 0,
      discountType: 'nominal',
      discountValue: 0,
    };

    const result = calculateSplit(people, items, extras);
    const sumOfTotals = result.summaries.reduce((acc, s) => acc + s.total, 0);

    expect(result.grandTotal).toBe(10000);
    expect(sumOfTotals).toBe(result.grandTotal);
  });

  it('applies percentage discount capped at 100%', () => {
    const items: BillItem[] = [
      { id: 'i1', name: 'Steak', price: 100000, qty: 1, assignedTo: ['p1'] },
    ];
    const extras: BillExtras = {
      servicePercent: 5,
      taxPercent: 10,
      discountType: 'percent',
      discountValue: 20,
    };

    const result = calculateSplit(people, items, extras);
    // 100,000 - 20% = 80,000; service 5% = 4,000; tax 10% on 84,000 = 8,400 -> 92,400
    expect(result.totalDiscount).toBe(20000);
    expect(result.totalService).toBe(4000);
    expect(result.totalTax).toBe(8400);
    expect(result.grandTotal).toBe(92400);
  });

  it('splits delivery/app fee equally among active participants without taxing it', () => {
    const items: BillItem[] = [
      { id: 'i1', name: 'Ayam Geprek', price: 25000, qty: 1, assignedTo: ['p1'] },
      { id: 'i2', name: 'Nasi Padang', price: 75000, qty: 1, assignedTo: ['p2'] },
    ];
    const extras: BillExtras = {
      servicePercent: 0,
      taxPercent: 10,
      discountType: 'nominal',
      discountValue: 0,
      deliveryFee: 16000, // split equally between p1 and p2 (8,000 each), p3 has no items -> 0
    };

    const result = calculateSplit(people, items, extras);
    // Tax 10% applies only to food (100,000) = 10,000, NOT deliveryFee
    expect(result.totalTax).toBe(10000);
    expect(result.totalDelivery).toBe(16000);
    expect(result.grandTotal).toBe(126000);

    const p1 = result.summaries.find((s) => s.person.id === 'p1')!;
    const p2 = result.summaries.find((s) => s.person.id === 'p2')!;
    const p3 = result.summaries.find((s) => s.person.id === 'p3')!;

    expect(p1.deliveryShare).toBe(8000);
    expect(p1.total).toBe(35500); // 25,000 + 2,500 tax + 8,000 delivery
    expect(p2.deliveryShare).toBe(8000);
    expect(p2.total).toBe(90500); // 75,000 + 7,500 tax + 8,000 delivery
    expect(p3.deliveryShare).toBe(0);
    expect(p3.total).toBe(0);
  });
});
