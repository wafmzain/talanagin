import { FormEvent, useState } from 'react';
import { Plus, Sparkles, UserPlus, Users, X } from 'lucide-react';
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

    // Support comma-separated quick entry e.g. "Wafi, Budi, Rina"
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
      <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/80">
        <label
          htmlFor="bill-title"
          className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
        >
          Nama Acara / Tempat
        </label>
        <input
          id="bill-title"
          type="text"
          value={billTitle}
          onChange={(e) => onBillTitleChange(e.target.value)}
          placeholder="Contoh: Bukber Kopi Kenangan"
          className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
        />
      </section>

      {/* Add People Card */}
      <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/80">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Users className="h-4 w-4 text-emerald-600" />
              Siapa Aja yang Ikut?
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Bisa ketik satu-satu atau pisah koma (misal: Budi, Rina)
            </p>
          </div>
          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
            {people.length} orang
          </span>
        </div>

        <form onSubmit={handleSubmit} className="mt-3.5 flex gap-2">
          <div className="relative flex-1">
            <UserPlus className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Tambah nama teman..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>
          <button
            type="submit"
            disabled={!nameInput.trim()}
            className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-4 w-4" />
            Tambah
          </button>
        </form>

        {/* People Chips */}
        {people.length > 0 ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {people.map((person) => (
              <div
                key={person.id}
                className="group inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 py-1.5 pl-1.5 pr-2.5 text-sm font-semibold text-slate-800 transition hover:border-slate-300"
              >
                <span
                  className="flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold text-white shadow-xs"
                  style={{ backgroundColor: person.color }}
                >
                  {person.name.charAt(0).toUpperCase()}
                </span>
                <span>{person.name}</span>
                <button
                  type="button"
                  onClick={() => onRemovePerson(person.id)}
                  aria-label={`Hapus ${person.name}`}
                  className="ml-0.5 rounded-full p-0.5 text-slate-400 transition hover:bg-rose-100 hover:text-rose-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center">
            <p className="text-sm font-medium text-slate-600">
              Belum ada teman yang ditambahkan
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Tambahkan minimal 1 orang, atau coba isi contoh struk dulu.
            </p>
            <button
              type="button"
              onClick={onLoadSample}
              className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200 transition hover:bg-emerald-100 active:scale-95"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Coba Isi Contoh Nongkrong
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
