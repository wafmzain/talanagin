import { useRef, useState } from 'react';
import { toBlob, toPng } from 'html-to-image';
import {
  AlertTriangle,
  Check,
  Copy,
  CreditCard,
  Download,
  Image as ImageIcon,
  Loader2,
  MessageCircle,
  Receipt,
  Share2,
} from 'lucide-react';
import { BANK_PRESETS } from '../constants';
import { BillExtras, PaymentInfo, SplitResult } from '../types';
import { buildWhatsAppMessage, formatRupiah } from '../utils/formatters';

interface SummaryStepProps {
  billTitle: string;
  result: SplitResult;
  extras: BillExtras;
  payment: PaymentInfo;
  onPaymentChange: (payment: PaymentInfo) => void;
  onGoToItems: () => void;
  onNotify: (message: string) => void;
}

const EXPORT_PADDING = 20;

export function SummaryStep({
  billTitle,
  result,
  extras,
  payment,
  onPaymentChange,
  onGoToItems,
  onNotify,
}: SummaryStepProps) {
  const receiptRef = useRef<HTMLDivElement>(null);
  const [copyingImage, setCopyingImage] = useState(false);
  const [copiedImage, setCopiedImage] = useState(false);
  const [copiedText, setCopiedText] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [sharingImage, setSharingImage] = useState(false);

  const activeSummaries = result.summaries.filter((s) => s.items.length > 0);
  const todayLabel = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date());

  const getSafeFileName = () => {
    const cleaned = (billTitle.trim() || 'talangin-struk')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    return `${cleaned || 'talangin-struk'}.png`;
  };

  const canShareFiles = (() => {
    if (
      typeof navigator === 'undefined' ||
      typeof navigator.share !== 'function' ||
      typeof navigator.canShare !== 'function' ||
      typeof File === 'undefined'
    ) {
      return false;
    }
    try {
      const dummy = new File([''], 'struk.png', { type: 'image/png' });
      return navigator.canShare({ files: [dummy] });
    } catch {
      return false;
    }
  })();

  const getExportOptions = (el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    const width = Math.ceil(rect.width) + EXPORT_PADDING * 2;
    const height = Math.ceil(rect.height) + EXPORT_PADDING * 2;
    return {
      cacheBust: true,
      pixelRatio: 2,
      backgroundColor: '#f6f6f4',
      width,
      height,
      style: {
        margin: '0',
        padding: `${EXPORT_PADDING}px`,
        width: `${width}px`,
        height: `${height}px`,
        boxSizing: 'border-box',
        borderRadius: '0px',
      },
    };
  };

  const renderReceiptBlob = async (): Promise<Blob> => {
    if (!receiptRef.current) {
      throw new Error('Struk tidak ditemukan');
    }
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
    const blob = await toBlob(
      receiptRef.current,
      getExportOptions(receiptRef.current)
    );
    if (!blob) {
      throw new Error('Gagal membuat gambar struk');
    }
    return blob;
  };

  const triggerDownloadFromBlob = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = getSafeFileName();
    link.href = url;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleCopyImage = async () => {
    if (!receiptRef.current) return;
    setCopyingImage(true);
    try {
      if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
        try {
          // Pass Promise<Blob> directly so Safari preserves the user-gesture context
          const item = new ClipboardItem({ 'image/png': renderReceiptBlob() });
          await navigator.clipboard.write([item]);
        } catch {
          // Fallback for browsers that require a resolved Blob
          const blob = await renderReceiptBlob();
          const item = new ClipboardItem({ 'image/png': blob });
          await navigator.clipboard.write([item]);
        }

        setCopiedImage(true);
        onNotify('Gambar struk disalin. Tinggal paste di WhatsApp.');
        window.setTimeout(() => setCopiedImage(false), 2200);
        return;
      }

      // Fallback when Clipboard image write is unavailable
      const blob = await renderReceiptBlob();
      if (canShareFiles) {
        const file = new File([blob], getSafeFileName(), { type: 'image/png' });
        await navigator.share({
          files: [file],
          title: billTitle.trim() || 'Struk Talangin',
        });
        return;
      }

      triggerDownloadFromBlob(blob);
      onNotify('Browser tidak mendukung salin gambar — file PNG sudah diunduh.');
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      onNotify('Gagal menyalin gambar. Coba pakai tombol Simpan PNG.');
    } finally {
      setCopyingImage(false);
    }
  };

  const handleShareImage = async () => {
    if (!receiptRef.current) return;
    setSharingImage(true);
    try {
      const blob = await renderReceiptBlob();
      const file = new File([blob], getSafeFileName(), { type: 'image/png' });
      const title = billTitle.trim() || 'Patungan Makan';
      const transferText =
        payment.bankName.trim() || payment.accountNumber.trim()
          ? `Transfer ke ${[payment.bankName.trim(), payment.accountNumber.trim()]
              .filter(Boolean)
              .join(' — ')}${
              payment.accountHolder.trim() ? ` a.n. ${payment.accountHolder.trim()}` : ''
            }`
          : undefined;

      await navigator.share({
        files: [file],
        title,
        text: transferText,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      onNotify('Gagal membagikan gambar. Coba salin gambar atau simpan PNG.');
    } finally {
      setSharingImage(false);
    }
  };

  const handleCopyWhatsApp = async () => {
    const text = buildWhatsAppMessage(billTitle, result, extras, payment);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedText(true);
    onNotify('Teks ringkasan disalin.');
    window.setTimeout(() => setCopiedText(false), 2200);
  };

  const handleOpenWhatsApp = () => {
    const text = buildWhatsAppMessage(billTitle, result, extras, payment);
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleDownloadImage = async () => {
    if (!receiptRef.current) return;
    setDownloading(true);
    try {
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }
      const dataUrl = await toPng(
        receiptRef.current,
        getExportOptions(receiptRef.current)
      );
      const link = document.createElement('a');
      link.download = getSafeFileName();
      link.href = dataUrl;
      link.click();
      onNotify('Gambar struk disimpan.');
    } catch {
      onNotify('Gagal menyimpan gambar. Coba lagi.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Unassigned items warning */}
      {result.unassignedItems.length > 0 && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-amber-950">
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
            aria-hidden="true"
          />
          <div className="flex-1 text-xs">
            <p className="font-bold">
              {result.unassignedItems.length} menu belum dipilih pemesannya
            </p>
            <p className="mt-0.5 text-amber-900">
              Menu ini belum dihitung ke total tagihan.
            </p>
            <button
              type="button"
              onClick={onGoToItems}
              className="mt-2 font-bold text-amber-950 underline underline-offset-2"
            >
              Atur di tab Menu
            </button>
          </div>
        </div>
      )}

      {/* Printable / Exportable Receipt Card */}
      {activeSummaries.length > 0 ? (
        <div ref={receiptRef}>
          <div className="overflow-hidden rounded-2xl border border-neutral-200/90 bg-white shadow-xs">
            {/* Receipt Header */}
            <div className="bg-[#141413] px-5 py-4 text-white">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-400/25 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold tracking-wide text-emerald-300">
                  <Receipt className="h-3 w-3" aria-hidden="true" />
                  TALANGIN
                </span>
                <span className="text-xs font-medium text-neutral-300">
                  {todayLabel}
                </span>
              </div>
              <h2 className="mt-2.5 text-lg font-bold leading-snug tracking-tight text-white">
                {billTitle.trim() || 'Patungan Makan'}
              </h2>
              <p className="mt-1 text-xs text-neutral-300">
                {activeSummaries.length} orang
                {result.totalTax > 0 || result.totalService > 0 || result.totalDiscount > 0
                  ? ' · Pajak & biaya dibagi proporsional'
                  : ' · Ringkasan patungan'}
              </p>
            </div>

            {/* Per Person List */}
            <div className="divide-y divide-neutral-100 px-5 py-1">
              {activeSummaries.map((summary) => {
                const extraItems: { label: string; highlight?: boolean }[] = [];
                if (summary.discountShare > 0) {
                  extraItems.push({
                    label: `Diskon -${formatRupiah(summary.discountShare)}`,
                    highlight: true,
                  });
                }
                if (summary.serviceShare > 0) {
                  extraItems.push({
                    label: `Service +${formatRupiah(summary.serviceShare)}`,
                  });
                }
                if (summary.taxShare > 0) {
                  extraItems.push({
                    label: `Pajak +${formatRupiah(summary.taxShare)}`,
                  });
                }
                if (summary.deliveryShare > 0) {
                  extraItems.push({
                    label: `Ongkir +${formatRupiah(summary.deliveryShare)}`,
                  });
                }

                return (
                  <div key={summary.person.id} className="py-3.5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                          style={{ backgroundColor: summary.person.color }}
                          aria-hidden="true"
                        >
                          {summary.person.name.charAt(0).toUpperCase()}
                        </span>
                        <span className="truncate text-sm font-bold text-[#141413]">
                          {summary.person.name}
                        </span>
                      </div>
                      <span className="font-mono-num shrink-0 text-[15px] font-bold text-emerald-700">
                        {formatRupiah(summary.total)}
                      </span>
                    </div>

                    {/* Item lines */}
                    <ul className="mt-2 space-y-1.5 pl-[38px] text-xs text-neutral-600">
                      {summary.items.map((item) => (
                        <li
                          key={`${summary.person.id}-${item.itemId}`}
                          className="flex items-baseline justify-between gap-3"
                        >
                          <span className="min-w-0 flex-1 leading-snug text-neutral-700">
                            {item.qty > 1 ? `${item.qty}× ` : ''}
                            {item.itemName}
                            {item.sharedByCount > 1 && (
                              <span className="ml-1.5 inline-flex items-center rounded bg-neutral-100 px-1.5 py-0.5 align-middle text-[10px] font-semibold leading-none text-neutral-600">
                                ÷{item.sharedByCount}
                              </span>
                            )}
                          </span>
                          <span className="font-mono-num shrink-0 font-medium text-neutral-800">
                            {formatRupiah(item.shareAmount)}
                          </span>
                        </li>
                      ))}

                      {extraItems.length > 0 && (
                        <li className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 pt-0.5 text-[11px] font-medium text-neutral-500">
                          {extraItems.map((extra, idx) => (
                            <span
                              key={extra.label}
                              className="inline-flex items-center gap-1.5"
                            >
                              {idx > 0 && (
                                <span aria-hidden="true" className="text-neutral-300">
                                  ·
                                </span>
                              )}
                              <span
                                className={
                                  extra.highlight ? 'text-emerald-700' : undefined
                                }
                              >
                                {extra.label}
                              </span>
                            </span>
                          ))}
                        </li>
                      )}
                    </ul>
                  </div>
                );
              })}
            </div>

            {/* Totals Breakdown */}
            <div className="px-5">
              <div className="border-t border-dashed border-neutral-300" />
            </div>

            <div className="space-y-1.5 px-5 py-4 text-xs text-neutral-600">
              <div className="flex items-baseline justify-between gap-3">
                <span>Subtotal Menu</span>
                <span className="font-mono-num shrink-0 font-semibold text-neutral-800">
                  {formatRupiah(result.assignedSubtotal)}
                </span>
              </div>
              {result.totalDiscount > 0 && (
                <div className="flex items-baseline justify-between gap-3 text-emerald-700">
                  <span>Diskon</span>
                  <span className="font-mono-num shrink-0 font-semibold">
                    -{formatRupiah(result.totalDiscount)}
                  </span>
                </div>
              )}
              {result.totalService > 0 && (
                <div className="flex items-baseline justify-between gap-3">
                  <span>Service Charge ({extras.servicePercent}%)</span>
                  <span className="font-mono-num shrink-0 font-semibold text-neutral-800">
                    +{formatRupiah(result.totalService)}
                  </span>
                </div>
              )}
              {result.totalTax > 0 && (
                <div className="flex items-baseline justify-between gap-3">
                  <span>Pajak / PB1 ({extras.taxPercent}%)</span>
                  <span className="font-mono-num shrink-0 font-semibold text-neutral-800">
                    +{formatRupiah(result.totalTax)}
                  </span>
                </div>
              )}
              {result.totalDelivery > 0 && (
                <div className="flex items-baseline justify-between gap-3">
                  <span>Ongkir / Biaya Aplikasi (dibagi rata)</span>
                  <span className="font-mono-num shrink-0 font-semibold text-neutral-800">
                    +{formatRupiah(result.totalDelivery)}
                  </span>
                </div>
              )}

              <div className="mt-2.5 flex items-baseline justify-between gap-3 border-t border-neutral-100 pt-3 text-[#141413]">
                <span className="text-sm font-bold">Total Tagihan</span>
                <span className="font-mono-num shrink-0 text-lg font-extrabold text-[#141413]">
                  {formatRupiah(result.grandTotal)}
                </span>
              </div>
            </div>

            {/* Transfer Info inside Receipt if available */}
            {(payment.bankName.trim() || payment.accountNumber.trim()) && (
              <div className="mx-5 mb-4 rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-600">
                  Transfer Ke
                </p>
                <p className="mt-1 text-sm font-bold text-[#141413]">
                  {payment.bankName.trim()}{' '}
                  <span className="font-mono-num text-emerald-700">
                    {payment.accountNumber.trim()}
                  </span>
                </p>
                {payment.accountHolder.trim() && (
                  <p className="mt-0.5 text-xs font-medium text-neutral-700">
                    a.n. {payment.accountHolder.trim()}
                  </p>
                )}
              </div>
            )}

            {/* Receipt Footer */}
            <div className="flex items-center justify-between border-t border-neutral-100 bg-neutral-50/80 px-5 py-2.5 text-[11px] font-medium text-neutral-500">
              <span>talangin</span>
              <span>{todayLabel}</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-neutral-300 bg-white p-8 text-center">
          <p className="text-sm font-bold text-[#141413]">Belum ada struk</p>
          <p className="mt-1 text-xs text-neutral-600">
            Tambahkan menu dan pilih pemesannya di tab Menu.
          </p>
          <button
            type="button"
            onClick={onGoToItems}
            className="mt-4 min-h-[40px] rounded-xl bg-[#141413] px-4 py-2 text-xs font-semibold text-white transition-colors duration-150 hover:bg-neutral-800"
          >
            Buka Tab Menu
          </button>
        </div>
      )}

      {/* Share Actions */}
      {activeSummaries.length > 0 && (
        <section className="space-y-2.5">
          {/* Primary CTA: Copy Receipt Image directly to Clipboard for WhatsApp */}
          <button
            type="button"
            onClick={handleCopyImage}
            disabled={copyingImage}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white transition-colors duration-150 hover:bg-emerald-800 disabled:opacity-60"
          >
            {copyingImage ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Menyiapkan Gambar...
              </>
            ) : copiedImage ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                Gambar Disalin — Paste di WA
              </>
            ) : (
              <>
                <ImageIcon className="h-4 w-4" aria-hidden="true" />
                Salin Gambar ke WA
              </>
            )}
          </button>

          {/* Secondary Actions: Copy Text & Save PNG */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleCopyWhatsApp}
              className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-xs font-bold text-[#141413] transition-colors duration-150 hover:bg-neutral-50"
            >
              {copiedText ? (
                <>
                  <Check className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                  Teks Disalin
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 text-neutral-600" aria-hidden="true" />
                  Salin Teks WA
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadImage}
              disabled={downloading}
              className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#141413] px-4 py-2.5 text-xs font-bold text-white transition-colors duration-150 hover:bg-neutral-800 disabled:opacity-60"
            >
              {downloading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Menyimpan...
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Simpan PNG
                </>
              )}
            </button>
          </div>

          {canShareFiles ? (
            <button
              type="button"
              onClick={handleShareImage}
              disabled={sharingImage}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-900 transition-colors duration-150 hover:bg-emerald-100 disabled:opacity-60"
            >
              {sharingImage ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Membuka Share...
                </>
              ) : (
                <>
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                  Bagikan Gambar ke WhatsApp
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleOpenWhatsApp}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-900 transition-colors duration-150 hover:bg-emerald-100"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Buka WhatsApp (Teks)
            </button>
          )}
        </section>
      )}

      {/* Payment Info Form (Auto-saved in localStorage) */}
      <section className="rounded-2xl border border-neutral-200/90 bg-white p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-bold text-[#141413]">
            <CreditCard className="h-4 w-4 text-emerald-700" aria-hidden="true" />
            Info Rekening (Opsional)
          </h3>
          <span className="rounded-md bg-neutral-100 px-2 py-0.5 text-[11px] font-semibold text-neutral-600">
            Tersimpan lokal
          </span>
        </div>
        <p className="mt-0.5 text-xs text-neutral-600">
          Muncul di struk dan teks WA. Disimpan di browser ini saja.
        </p>

        {/* Bank Quick Presets */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {BANK_PRESETS.map((bank) => {
            const active = payment.bankName.toLowerCase() === bank.toLowerCase();
            return (
              <button
                key={bank}
                type="button"
                aria-pressed={active}
                onClick={() => onPaymentChange({ ...payment, bankName: bank })}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors duration-150 ${
                  active
                    ? 'bg-[#141413] text-white'
                    : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                }`}
              >
                {bank}
              </button>
            );
          })}
        </div>

        <div className="mt-3 space-y-2.5">
          <div className="grid grid-cols-12 gap-2">
            <input
              type="text"
              aria-label="Nama bank atau e-wallet"
              value={payment.bankName}
              onChange={(e) =>
                onPaymentChange({ ...payment, bankName: e.target.value })
              }
              placeholder="Bank / E-Wallet"
              className="col-span-5 min-h-[40px] rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs font-semibold text-[#141413] placeholder:font-normal placeholder:text-neutral-500 focus:border-emerald-700 focus:bg-white focus:outline-none"
            />
            <input
              type="text"
              inputMode="numeric"
              aria-label="Nomor rekening atau HP"
              value={payment.accountNumber}
              onChange={(e) =>
                onPaymentChange({ ...payment, accountNumber: e.target.value })
              }
              placeholder="Nomor rekening / HP"
              className="font-mono-num col-span-7 min-h-[40px] rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs font-semibold text-[#141413] placeholder:font-sans placeholder:font-normal placeholder:text-neutral-500 focus:border-emerald-700 focus:bg-white focus:outline-none"
            />
          </div>
          <input
            type="text"
            aria-label="Nama pemilik rekening"
            value={payment.accountHolder}
            onChange={(e) =>
              onPaymentChange({ ...payment, accountHolder: e.target.value })
            }
            placeholder="Nama pemilik rekening"
            className="min-h-[40px] w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs font-semibold text-[#141413] placeholder:font-normal placeholder:text-neutral-500 focus:border-emerald-700 focus:bg-white focus:outline-none"
          />
        </div>
      </section>
    </div>
  );
}
