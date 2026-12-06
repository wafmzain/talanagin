import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Receipt,
  RotateCcw,
  Sparkles,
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
const STORAGE_BILL_KEY = 'talangin_bill_v1';

interface SavedBillState {
  billTitle: string;
  people: Person[];
  items: BillItem[];
  extras: BillExtras;
}

const DEFAULT_EXTRAS: BillExtras = {
  taxPercent: 10,
  servicePercent: 0,
  discountType: 'nominal',
  discountValue: 0,
};

function loadSavedBill(): SavedBillState | null {
  try {
    const raw = localStorage.getItem(STORAGE_BILL_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SavedBillState;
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

  useEffect(() => {
    try {
      const payload: SavedBillState = { billTitle, people, items, extras };
      localStorage.setItem(STORAGE_BILL_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota errors
    }
  }, [billTitle, people, items, extras]);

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

  const [confirmReset, setConfirmReset] = useState(false);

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
    setBillTitle(SAMPLE_DATA.title);
    setPeople(SAMPLE_DATA.people);
    setItems(SAMPLE_DATA.items);
    setExtras(SAMPLE_DATA.extras);
    showToast('Contoh struk nongkrong dimuat!');
  };

  const handleReset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      window.setTimeout(() => setConfirmReset(false), 3000);
      return;
    }
    setConfirmReset(false);
    setBillTitle('');
    setPeople([]);
    setItems([]);
    setExtras(DEFAULT_EXTRAS);
    setStep('people');
    showToast('Struk direset. Info rekeningmu tetap aman tersimpan.');
  };

  const tabs: { id: Step; label: string; icon: typeof Users; badge?: number }[] = [
    { id: 'people', label: '1. Teman', icon: Users, badge: people.length || undefined },
    { id: 'items', label: '2. Menu', icon: Utensils, badge: items.length || undefined },
    { id: 'summary', label: '3. Hasil', icon: Receipt },
  ];

  return (
    <div className="min-h-dvh bg-slate-100/80 pb-28">
      <div className="mx-auto max-w-md px-4 pt-4">
        {/* Top App Bar */}
        <header className="flex items-center justify-between pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-emerald-400 shadow-sm">
              <Receipt className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold leading-tight tracking-tight text-slate-900">
                Talangin
              </h1>
              <p className="text-[11px] font-medium text-slate-500">
                Split bill adil dalam 10 detik
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {people.length === 0 && items.length === 0 ? (
              <button
                type="button"
                onClick={handleLoadSample}
                className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-emerald-700 shadow-xs ring-1 ring-slate-200 transition hover:bg-emerald-50 active:scale-95"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Demo
              </button>
            ) : (
              <button
                type="button"
                onClick={handleReset}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold shadow-xs ring-1 transition active:scale-95 ${
                  confirmReset
                    ? 'bg-rose-600 text-white ring-rose-600 hover:bg-rose-700'
                    : 'bg-white text-slate-600 ring-slate-200 hover:bg-rose-50 hover:text-rose-600'
                }`}
                title="Reset struk"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {confirmReset ? 'Yakin Reset?' : 'Reset'}
              </button>
            )}
          </div>
        </header>

        {/* Stepper Navigation */}
        <nav
          aria-label="Langkah split bill"
          className="sticky top-2 z-20 mb-4 grid grid-cols-3 gap-1 rounded-2xl bg-white/95 p-1.5 shadow-sm ring-1 ring-slate-200/80 backdrop-blur"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = step === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStep(tab.id)}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
                  active
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
                {tab.badge !== undefined && (
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                      active
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-slate-200 text-slate-700'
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
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/80 bg-white/95 backdrop-blur">
          <div className="mx-auto flex max-w-md items-center justify-between gap-3 px-4 py-3">
            <div>
              <p className="text-[11px] font-semibold text-slate-500">
                Estimasi Total
              </p>
              <p className="font-mono-num text-base font-extrabold text-slate-900">
                {formatRupiah(result.grandTotal)}
              </p>
            </div>

            {step === 'people' ? (
              <button
                type="button"
                onClick={() => setStep('items')}
                disabled={people.length === 0}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm shadow-emerald-600/20 transition hover:bg-emerald-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Lanjut Menu
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStep('summary')}
                disabled={items.length === 0}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm shadow-emerald-600/20 transition hover:bg-emerald-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Lihat Hasil
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed inset-x-0 top-4 z-50 mx-auto flex max-w-md justify-center px-4 pointer-events-none">
          <div className="animate-fade-up inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            {toast}
          </div>
        </div>
      )}
    </div>
  );
}
