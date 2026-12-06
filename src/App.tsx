import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Receipt,
  RotateCcw,
  Users,
  Utensils,
} from 'lucide-react';
import { AVATAR_COLORS, SAMPLE_DATA } from './constants';
import { ItemsStep } from './components/ItemsStep';
import { PeopleStep } from './components/PeopleStep';
import { SummaryStep } from './components/SummaryStep';
import { BillExtras, BillItem, PaymentInfo, Person } from './types';
import { calculateSplit } from './utils/calculateSplit';
import { formatRupiah } from './utils/formatters';

type Step = 'people' | 'items' | 'summary';

const STORAGE_PAYMENT_KEY = 'talangin_payment_v1';
const STORAGE_BILL_KEY = 'talangin_bill_v2';
const LEGACY_BILL_KEY = 'talangin_bill_v1';

interface SavedBillState {
  billTitle: string;
  people: Person[];
  items: BillItem[];
  extras: BillExtras;
}

const DEFAULT_EXTRAS: BillExtras = {
  taxPercent: 0,
  servicePercent: 0,
  discountType: 'nominal',
  discountValue: 0,
  deliveryFee: 0,
};

function loadSavedBill(): SavedBillState | null {
  try {
    localStorage.removeItem(LEGACY_BILL_KEY);
    const raw = localStorage.getItem(STORAGE_BILL_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedBillState;
    // Never restore leftover demo items if any exist
    if (parsed.people?.some((p) => p.id.startsWith('demo-'))) {
      localStorage.removeItem(STORAGE_BILL_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function loadSavedPayment(): PaymentInfo {
  try {
    const raw = localStorage.getItem(STORAGE_PAYMENT_KEY);
    if (raw) return JSON.parse(raw) as PaymentInfo;
  } catch {
    // ignore
  }
  return { bankName: '', accountNumber: '', accountHolder: '' };
}

export default function App() {
  const saved = useMemo(() => loadSavedBill(), []);

  const [step, setStep] = useState<Step>('people');
  const [billTitle, setBillTitle] = useState(saved?.billTitle ?? '');
  const [people, setPeople] = useState<Person[]>(saved?.people ?? []);
  const [items, setItems] = useState<BillItem[]>(saved?.items ?? []);
  const [extras, setExtras] = useState<BillExtras>(saved?.extras ?? DEFAULT_EXTRAS);
  const [payment, setPayment] = useState<PaymentInfo>(() => loadSavedPayment());
  const [toast, setToast] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [isDemoData, setIsDemoData] = useState(false);

  useEffect(() => {
    if (isDemoData) return;
    try {
      const isEmpty =
        !billTitle.trim() &&
        people.length === 0 &&
        items.length === 0 &&
        extras.taxPercent === 0 &&
        extras.servicePercent === 0 &&
        extras.discountValue === 0 &&
        (extras.deliveryFee ?? 0) === 0;
      if (isEmpty) {
        localStorage.removeItem(STORAGE_BILL_KEY);
        return;
      }
      const payload: SavedBillState = { billTitle, people, items, extras };
      localStorage.setItem(STORAGE_BILL_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota errors
    }
  }, [billTitle, people, items, extras, isDemoData]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PAYMENT_KEY, JSON.stringify(payment));
    } catch {
      // ignore
    }
  }, [payment]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const result = useMemo(
    () => calculateSplit(people, items, extras),
    [people, items, extras]
  );

  const handleAddPerson = (name: string) => {
    setPeople((prev) => [
      ...prev,
      {
        id: `p-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name,
        color: AVATAR_COLORS[prev.length % AVATAR_COLORS.length],
      },
    ]);
  };

  const handleRemovePerson = (id: string) => {
    setPeople((prev) => prev.filter((p) => p.id !== id));
    setItems((prev) =>
      prev.map((item) => ({
        ...item,
        assignedTo: item.assignedTo.filter((pid) => pid !== id),
      }))
    );
  };

  const handleAddItem = (draft: Omit<BillItem, 'id'>) => {
    const newItem: BillItem = {
      ...draft,
      id: `i-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setItems((prev) => [newItem, ...prev]);
  };

  const handleRemoveItem = (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const handleToggleAssign = (itemId: string, personId: string) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        const exists = item.assignedTo.includes(personId);
        return {
          ...item,
          assignedTo: exists
            ? item.assignedTo.filter((id) => id !== personId)
            : [...item.assignedTo, personId],
        };
      })
    );
  };

  const handleAssignAll = (itemId: string) => {
    const allIds = people.map((p) => p.id);
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        const isAll = item.assignedTo.length === allIds.length;
        return { ...item, assignedTo: isAll ? [] : allIds };
      })
    );
  };

  const handleUpdateQty = (itemId: string, delta: number) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, qty: Math.max(1, item.qty + delta) } : item
      )
    );
  };

  const handleLoadSample = () => {
    setIsDemoData(true);
    setBillTitle(SAMPLE_DATA.title);
    setPeople(SAMPLE_DATA.people);
    setItems(SAMPLE_DATA.items);
    setExtras(SAMPLE_DATA.extras);
    showToast('Contoh tagihan dimuat.');
  };

  const handleReset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      window.setTimeout(() => setConfirmReset(false), 3000);
      return;
    }
    setConfirmReset(false);
    setIsDemoData(false);
    setBillTitle('');
    setPeople([]);
    setItems([]);
    setExtras(DEFAULT_EXTRAS);
    setStep('people');
    try {
      localStorage.removeItem(STORAGE_BILL_KEY);
    } catch {
      // ignore
    }
    showToast('Tagihan dikosongkan. Info rekening tetap tersimpan.');
  };

  const tabs: { id: Step; label: string; icon: typeof Users; badge?: number }[] = [
    { id: 'people', label: '1. Orang', icon: Users, badge: people.length || undefined },
    { id: 'items', label: '2. Menu', icon: Utensils, badge: items.length || undefined },
    { id: 'summary', label: '3. Struk', icon: Receipt },
  ];

  return (
    <div className="min-h-dvh bg-[var(--surface-canvas)] pb-28 text-[var(--ink-primary)]">
      <div className="mx-auto max-w-md px-4 pt-4">
        {/* Top App Bar */}
        <header className="flex items-center justify-between pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#141413] text-emerald-400">
              <Receipt className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-base font-extrabold leading-tight tracking-tight text-[#141413]">
                Talangin
              </h1>
              <p className="text-xs font-medium text-neutral-600">
                Bagi tagihan makan bareng
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {people.length === 0 && items.length === 0 ? (
              <button
                type="button"
                onClick={handleLoadSample}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-800 transition-colors duration-150 hover:bg-neutral-50"
              >
                <ClipboardList className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                Isi Contoh
              </button>
            ) : (
              <button
                type="button"
                onClick={handleReset}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors duration-150 ${
                  confirmReset
                    ? 'border-rose-600 bg-rose-600 text-white hover:bg-rose-700'
                    : 'border-neutral-200 bg-white text-neutral-700 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700'
                }`}
                title="Kosongkan tagihan"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                {confirmReset ? 'Yakin Hapus?' : 'Reset'}
              </button>
            )}
          </div>
        </header>

        {/* Stepper Navigation */}
        <nav
          aria-label="Tahapan bagi tagihan"
          className="sticky top-2 z-20 mb-4 grid grid-cols-3 gap-1 rounded-xl border border-neutral-200/90 bg-white/95 p-1 backdrop-blur"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = step === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStep(tab.id)}
                aria-current={active ? 'step' : undefined}
                className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-colors duration-150 ${
                  active
                    ? 'bg-[#141413] text-white'
                    : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
                {tab.badge !== undefined && (
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                      active
                        ? 'bg-emerald-500 text-neutral-950'
                        : 'bg-neutral-200/80 text-neutral-700'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Active Step Content */}
        <main>
          {step === 'people' && (
            <PeopleStep
              billTitle={billTitle}
              onBillTitleChange={setBillTitle}
              people={people}
              onAddPerson={handleAddPerson}
              onRemovePerson={handleRemovePerson}
              onLoadSample={handleLoadSample}
            />
          )}

          {step === 'items' && (
            <ItemsStep
              people={people}
              items={items}
              extras={extras}
              onAddItem={handleAddItem}
              onRemoveItem={handleRemoveItem}
              onToggleAssign={handleToggleAssign}
              onAssignAll={handleAssignAll}
              onUpdateQty={handleUpdateQty}
              onExtrasChange={setExtras}
            />
          )}

          {step === 'summary' && (
            <SummaryStep
              billTitle={billTitle}
              result={result}
              extras={extras}
              payment={payment}
              onPaymentChange={setPayment}
              onGoToItems={() => setStep('items')}
              onNotify={showToast}
            />
          )}
        </main>
      </div>

      {/* Bottom Sticky Bar (shown on Step 1 & Step 2) */}
      {step !== 'summary' && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-neutral-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
          <div className="mx-auto flex max-w-md items-center justify-between gap-3 px-4 py-3">
            <div>
              <p className="text-xs font-medium text-neutral-600">
                Total Sementara
              </p>
              <p className="font-mono-num text-base font-extrabold text-[#141413]">
                {formatRupiah(result.grandTotal)}
              </p>
            </div>

            {step === 'people' ? (
              <button
                type="button"
                onClick={() => setStep('items')}
                disabled={people.length === 0}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white transition-colors duration-150 hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Lanjut ke Menu
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStep('summary')}
                disabled={items.length === 0}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white transition-colors duration-150 hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Lihat Struk
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed inset-x-0 top-4 z-50 mx-auto flex max-w-md justify-center px-4"
        >
          <div className="animate-fade-up inline-flex items-center gap-2 rounded-xl bg-[#141413] px-4 py-2.5 text-xs font-semibold text-white shadow-lg">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
            {toast}
          </div>
        </div>
      )}
    </div>
  );
}
