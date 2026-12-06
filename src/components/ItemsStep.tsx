import { FormEvent, useState } from 'react';
import {
  Check,
  Minus,
  Percent,
  Plus,
  ReceiptText,
  Tag,
  Trash2,
  Users,
} from 'lucide-react';
import { BillExtras, BillItem, DiscountType, Person } from '../types';
import { formatNumberInput, formatRupiah, parseRupiahInput } from '../utils/formatters';

interface ItemsStepProps {
  people: Person[];
  items: BillItem[];
  extras: BillExtras;
  onAddItem: (item: Omit<BillItem, 'id'>) => void;
  onRemoveItem: (id: string) => void;
  onToggleAssign: (itemId: string, personId: string) => void;
  onAssignAll: (itemId: string) => void;
  onUpdateQty: (itemId: string, delta: number) => void;
  onExtrasChange: (extras: BillExtras) => void;
}

export function ItemsStep({
  people,
  items,
  extras,
  onAddItem,
  onRemoveItem,
  onToggleAssign,
  onAssignAll,
  onUpdateQty,
  onExtrasChange,
}: ItemsStepProps) {
  const [name, setName] = useState('');
  const [price, setPrice] = useState(0);
  const [qty, setQty] = useState(1);
  const [selectedPeople, setSelectedPeople] = useState<string[]>(() =>
    people.length === 1 ? [people[0].id] : []
  );

  const toggleDraftPerson = (id: string) => {
    setSelectedPeople((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  const toggleDraftAll = () => {
    if (selectedPeople.length === people.length) {
      setSelectedPeople([]);
    } else {
      setSelectedPeople(people.map((p) => p.id));
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || price <= 0) return;

    const validIds = new Set(people.map((p) => p.id));
    const cleanedAssigned = selectedPeople.filter((id) => validIds.has(id));

    onAddItem({
      name: name.trim(),
      price,
      qty,
      assignedTo: cleanedAssigned,
    });

    setName('');
    setPrice(0);
    setQty(1);
    setSelectedPeople(people.length === 1 ? [people[0].id] : []);
  };

  const setDiscountType = (discountType: DiscountType) => {
    onExtrasChange({ ...extras, discountType, discountValue: 0 });
  };

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Add New Menu Form */}
      <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/80">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <ReceiptText className="h-4 w-4 text-emerald-600" />
          Tambah Menu
        </h2>

        <form onSubmit={handleSubmit} className="mt-3 space-y-3">
          <div>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nama menu (misal: Kopi Susu Gula Aren)"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div className="grid grid-cols-12 gap-2">
            {/* Price input */}
            <div className="relative col-span-7">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                Rp
              </span>
              <input
                type="text"
                inputMode="numeric"
                value={formatNumberInput(price)}
                onChange={(e) => setPrice(parseRupiahInput(e.target.value))}
                placeholder="Harga satuan"
                className="font-mono-num w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm font-semibold text-slate-900 placeholder:font-sans placeholder:font-normal placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            {/* Qty Stepper */}
            <div className="col-span-5 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-1.5">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 transition hover:bg-white hover:shadow-xs active:scale-95"
                aria-label="Kurangi jumlah"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="font-mono-num text-sm font-bold text-slate-900">
                {qty}x
              </span>
              <button
                type="button"
                onClick={() => setQty((q) => q + 1)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 transition hover:bg-white hover:shadow-xs active:scale-95"
                aria-label="Tambah jumlah"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Quick Assign People */}
          {people.length > 0 && (
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  Siapa yang pesan? {selectedPeople.length > 1 && '(Patungan rata)'}
                </span>
                <button
                  type="button"
                  onClick={toggleDraftAll}
                  className="text-xs font-semibold text-emerald-600 hover:text-emerald-700"
                >
                  {selectedPeople.length === people.length ? 'Batal semua' : 'Pilih semua'}
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {people.map((person) => {
                  const active = selectedPeople.includes(person.id);
                  return (
                    <button
                      key={person.id}
                      type="button"
                      onClick={() => toggleDraftPerson(person.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition active:scale-95 ${
                        active
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {active ? (
                        <Check className="h-3 w-3" />
                      ) : (
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: person.color }}
                        />
                      )}
                      {person.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={!name.trim() || price <= 0}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-4 w-4" />
            Tambah ke Struk
            {price > 0 && (
              <span className="font-mono-num ml-1 text-emerald-300">
                ({formatRupiah(price * qty)})
              </span>
            )}
          </button>
        </form>
      </section>

      {/* Menu List */}
      {items.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Daftar Menu ({items.length})
            </h3>
            <span className="text-xs text-slate-400">Tap nama buat bagi menu</span>
          </div>

          {items.map((item) => {
            const lineTotal = item.price * item.qty;
            const isAllAssigned =
              people.length > 0 && item.assignedTo.length === people.length;
            const isUnassigned = item.assignedTo.length === 0;

            return (
              <div
                key={item.id}
                className={`rounded-2xl bg-white p-3.5 shadow-sm ring-1 transition ${
                  isUnassigned ? 'ring-amber-300 bg-amber-50/30' : 'ring-slate-200/80'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-bold text-slate-900">
                        {item.name}
                      </p>
                      {item.assignedTo.length > 1 && (
                        <span className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                          <Users className="h-2.5 w-2.5" />÷{item.assignedTo.length}
                        </span>
                      )}
                    </div>
                    <p className="font-mono-num mt-0.5 text-xs text-slate-500">
                      {formatRupiah(item.price)} × {item.qty} ={' '}
                      <span className="font-bold text-slate-900">
                        {formatRupiah(lineTotal)}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onUpdateQty(item.id, -1)}
                      disabled={item.qty <= 1}
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-30"
                      aria-label="Kurangi qty"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateQty(item.id, 1)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50"
                      aria-label="Tambah qty"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.id)}
                      className="ml-1 flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      aria-label={`Hapus ${item.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Assign chips */}
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  {people.map((person) => {
                    const active = item.assignedTo.includes(person.id);
                    return (
                      <button
                        key={person.id}
                        type="button"
                        onClick={() => onToggleAssign(item.id, person.id)}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition active:scale-95 ${
                          active
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {active && <Check className="h-3 w-3" />}
                        {person.name}
                      </button>
                    );
                  })}
                  {people.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onAssignAll(item.id)}
                      className={`rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                        isAllAssigned
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-dashed border-slate-300 text-slate-500 hover:border-slate-400'
                      }`}
                    >
                      Semua
                    </button>
                  )}
                </div>

                {isUnassigned && (
                  <p className="mt-2 text-[11px] font-medium text-amber-700">
                    Pilih minimal 1 orang agar item ini masuk hitungan.
                  </p>
                )}
              </div>
            );
          })}
        </section>
      )}

      {/* Tax, Service, Discount Card */}
      <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/80">
        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <Percent className="h-4 w-4 text-emerald-600" />
          Pajak, Service & Diskon
        </h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Dibagi proporsional sesuai pesanan masing-masing biar adil.
        </p>

        <div className="mt-3.5 space-y-3.5">
          {/* Pajak / PB1 */}
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-slate-800">Pajak / PB1 (%)</p>
              <div className="mt-1 flex gap-1">
                {[0, 10, 11].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => onExtrasChange({ ...extras, taxPercent: preset })}
                    className={`rounded-lg px-2 py-0.5 text-[11px] font-semibold transition ${
                      extras.taxPercent === preset
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {preset}%
                  </button>
                ))}
              </div>
            </div>
            <div className="relative w-24">
              <input
                type="number"
                min={0}
                max={100}
                step="0.5"
                value={extras.taxPercent || ''}
                onChange={(e) =>
                  onExtrasChange({
                    ...extras,
                    taxPercent: Math.max(0, parseFloat(e.target.value) || 0),
                  })
                }
                placeholder="0"
                className="font-mono-num w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-3 pr-7 text-right text-sm font-bold text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
              />
              <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                %
              </span>
            </div>
          </div>

          {/* Service Charge */}
          <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
            <div>
              <p className="text-xs font-bold text-slate-800">Service Charge (%)</p>
              <div className="mt-1 flex gap-1">
                {[0, 5, 7].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() =>
                      onExtrasChange({ ...extras, servicePercent: preset })
                    }
                    className={`rounded-lg px-2 py-0.5 text-[11px] font-semibold transition ${
                      extras.servicePercent === preset
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {preset}%
                  </button>
                ))}
              </div>
            </div>
            <div className="relative w-24">
              <input
                type="number"
                min={0}
                max={100}
                step="0.5"
                value={extras.servicePercent || ''}
                onChange={(e) =>
                  onExtrasChange({
                    ...extras,
                    servicePercent: Math.max(0, parseFloat(e.target.value) || 0),
                  })
                }
                placeholder="0"
                className="font-mono-num w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-3 pr-7 text-right text-sm font-bold text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
              />
              <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                %
              </span>
            </div>
          </div>

          {/* Discount */}
          <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
            <div>
              <p className="flex items-center gap-1 text-xs font-bold text-slate-800">
                <Tag className="h-3 w-3 text-emerald-600" />
                Diskon / Promo
              </p>
              <div className="mt-1 inline-flex rounded-lg bg-slate-100 p-0.5">
                <button
                  type="button"
                  onClick={() => setDiscountType('nominal')}
                  className={`rounded-md px-2 py-0.5 text-[11px] font-semibold transition ${
                    extras.discountType === 'nominal'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500'
                  }`}
                >
                  Rp
                </button>
                <button
                  type="button"
                  onClick={() => setDiscountType('percent')}
                  className={`rounded-md px-2 py-0.5 text-[11px] font-semibold transition ${
                    extras.discountType === 'percent'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500'
                  }`}
                >
                  %
                </button>
              </div>
            </div>

            {extras.discountType === 'nominal' ? (
              <div className="relative w-36">
                <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                  Rp
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={formatNumberInput(extras.discountValue)}
                  onChange={(e) =>
                    onExtrasChange({
                      ...extras,
                      discountValue: parseRupiahInput(e.target.value),
                    })
                  }
                  placeholder="0"
                  className="font-mono-num w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-8 pr-3 text-right text-sm font-bold text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
                />
              </div>
            ) : (
              <div className="relative w-24">
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={extras.discountValue || ''}
                  onChange={(e) =>
                    onExtrasChange({
                      ...extras,
                      discountValue: Math.min(
                        100,
                        Math.max(0, parseFloat(e.target.value) || 0)
                      ),
                    })
                  }
                  placeholder="0"
                  className="font-mono-num w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-3 pr-7 text-right text-sm font-bold text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
                />
                <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                  %
                </span>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
