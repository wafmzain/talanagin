import { BillExtras, BillItem, Person } from './types';

export const AVATAR_COLORS = [
  '#10B981', // emerald
  '#3B82F6', // blue
  '#F59E0B', // amber
  '#EC4899', // pink
  '#8B5CF6', // violet
  '#06B6D4', // cyan
  '#F97316', // orange
  '#EF4444', // red
];

export const BANK_PRESETS = ['BCA', 'Mandiri', 'BRI', 'BNI', 'SeaBank', 'GoPay', 'DANA', 'OVO'];

export const SAMPLE_DATA: {
  title: string;
  people: Person[];
  items: BillItem[];
  extras: BillExtras;
} = {
  title: 'Nongkrong Kopi Kenangan',
  people: [
    { id: 'demo-1', name: 'John Doe', color: AVATAR_COLORS[0] },
    { id: 'demo-2', name: 'Jane Doe', color: AVATAR_COLORS[1] },
    { id: 'demo-3', name: 'Alex Smith', color: AVATAR_COLORS[2] },
    { id: 'demo-4', name: 'Chris Lee', color: AVATAR_COLORS[3] },
  ],
  items: [
    {
      id: 'item-1',
      name: 'Nasi Goreng Spesial',
      price: 42000,
      qty: 1,
      assignedTo: ['demo-1'],
    },
    {
      id: 'item-2',
      name: 'Chicken Katsu Curry',
      price: 48000,
      qty: 1,
      assignedTo: ['demo-2'],
    },
    {
      id: 'item-3',
      name: 'Pasta Carbonara',
      price: 52000,
      qty: 1,
      assignedTo: ['demo-3'],
    },
    {
      id: 'item-4',
      name: 'Matcha Latte Ice',
      price: 34000,
      qty: 2,
      assignedTo: ['demo-3', 'demo-4'],
    },
    {
      id: 'item-5',
      name: 'Platter Kentang & Sosis',
      price: 56000,
      qty: 1,
      assignedTo: ['demo-1', 'demo-2', 'demo-3', 'demo-4'],
    },
  ],
  extras: {
    servicePercent: 5,
    taxPercent: 10,
    discountType: 'nominal',
    discountValue: 0,
  },
};
