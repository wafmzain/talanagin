import { FormEvent, useState } from 'react';
import { ClipboardList, Plus, UserPlus, Users, X } from 'lucide-react';
import { Person } from '../types';

interface PeopleStepProps {
  billTitle: string;
  onBillTitleChange: (value: string) => void;
  people: Person[];
  onAddPerson: (name: string) => void;
  onRemovePerson: (id: string) => void;
  onLoadSample: () => void;
}

export function PeopleStep({
  billTitle,
  onBillTitleChange,
  people,
  onAddPerson,
  onRemovePerson,
  onLoadSample,
}: PeopleStepProps) {
  const [nameInput, setNameInput] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) return;

    // Support comma-separated quick entry e.g. "John Doe, Jane Doe, Alex"
    const names = trimmed
      .split(',')
      .map((n) => n.trim())
      .filter(Boolean);

    names.forEach((n) => onAddPerson(n));
    setNameInput('');
  };

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Bill Title Card */}
      <section className="rounded-2xl border border-neutral-200/90 bg-white p-4">
        <label
          htmlFor="bill-title"
          className="block text-xs font-bold uppercase tracking-wider text-neutral-600"
        >
          Nama Acara / Tempat
        </label>
        <input
          id="bill-title"
          type="text"
          value={billTitle}
          onChange={(e) => onBillTitleChange(e.target.value)}
          placeholder="Misal: Makan siang tim, Kopi Kenangan"
          className="mt-2 min-h-[44px] w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-sm font-semibold text-[#141413] placeholder:font-normal placeholder:text-neutral-500 focus:border-emerald-700 focus:bg-white focus:outline-none"
        />
      </section>

      {/* Add People Card */}
      <section className="rounded-2xl border border-neutral-200/90 bg-white p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-[#141413]">
              <Users className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              Daftar Orang
            </h2>
            <p className="mt-0.5 text-xs text-neutral-600">
              Ketik satu per satu atau pisahkan dengan koma.
            </p>
          </div>
          <span className="shrink-0 rounded-lg bg-neutral-100 px-2.5 py-1 text-xs font-bold text-neutral-700">
            {people.length} orang
          </span>
        </div>

        <form onSubmit={handleSubmit} className="mt-3.5 flex gap-2">
          <div className="relative flex-1">
            <UserPlus
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500"
              aria-hidden="true"
            />
            <input
              type="text"
              aria-label="Nama orang"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="John Doe, Jane Doe, Alex..."
              className="min-h-[44px] w-full rounded-xl border border-neutral-200 bg-neutral-50 py-2.5 pl-9 pr-3 text-sm font-medium text-[#141413] placeholder:text-neutral-500 focus:border-emerald-700 focus:bg-white focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={!nameInput.trim()}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-[#141413] px-4 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tambah
          </button>
        </form>

        {/* People Chips */}
        {people.length > 0 ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {people.map((person) => (
              <div
                key={person.id}
                className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-neutral-50 py-1.5 pl-1.5 pr-2.5 text-sm font-semibold text-[#141413]"
              >
                <span
                  className="flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold text-white"
                  style={{ backgroundColor: person.color }}
                  aria-hidden="true"
                >
                  {person.name.charAt(0).toUpperCase()}
                </span>
                <span>{person.name}</span>
                <button
                  type="button"
                  onClick={() => onRemovePerson(person.id)}
                  aria-label={`Hapus ${person.name}`}
                  className="ml-0.5 flex h-5 w-5 items-center justify-center rounded-full text-neutral-500 transition-colors duration-150 hover:bg-rose-100 hover:text-rose-700"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-dashed border-neutral-300 bg-neutral-50/70 px-4 py-6 text-center">
            <p className="text-sm font-semibold text-neutral-800">
              Belum ada nama
            </p>
            <p className="mt-1 text-xs text-neutral-600">
              Masukkan nama yang ikut patungan, atau pakai data contoh.
            </p>
            <button
              type="button"
              onClick={onLoadSample}
              className="mt-3 inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-neutral-800 transition-colors duration-150 hover:bg-neutral-100"
            >
              <ClipboardList className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
              Pakai Data Contoh
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
