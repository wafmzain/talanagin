import { BillExtras, PaymentInfo, SplitResult } from '../types';

export function formatRupiah(amount: number): string {
  const rounded = Math.round(amount);
  const absFormatted = new Intl.NumberFormat('id-ID').format(Math.abs(rounded));
  return rounded < 0 ? `-Rp ${absFormatted}` : `Rp ${absFormatted}`;
}

export function formatNumberInput(value: number): string {
  if (!value) return '';
  return new Intl.NumberFormat('id-ID').format(value);
}

export function parseRupiahInput(raw: string): number {
  const digits = raw.replace(/\D/g, '');
  return digits ? parseInt(digits, 10) : 0;
}

export function buildWhatsAppMessage(
  billTitle: string,
  result: SplitResult,
  extras: BillExtras,
  payment: PaymentInfo
): string {
  const title = billTitle.trim() || 'Patungan Makan';
  const today = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date());

  const lines: string[] = [
    `*${title}*`,
    today,
    `───────────────`,
  ];

  const activeSummaries = result.summaries.filter((s) => s.items.length > 0);

  for (const summary of activeSummaries) {
    lines.push(`*${summary.person.name}* — *${formatRupiah(summary.total)}*`);
    for (const item of summary.items) {
      const qtyLabel = item.qty > 1 ? `${item.qty}x ` : '';
      const sharedLabel = item.sharedByCount > 1 ? ` (÷${item.sharedByCount})` : '';
      lines.push(`- ${qtyLabel}${item.itemName}${sharedLabel}: ${formatRupiah(item.shareAmount)}`);
    }

    const extraParts: string[] = [];
    if (summary.discountShare > 0) extraParts.push(`Diskon -${formatRupiah(summary.discountShare)}`);
    if (summary.serviceShare > 0) extraParts.push(`Service +${formatRupiah(summary.serviceShare)}`);
    if (summary.taxShare > 0) extraParts.push(`Pajak +${formatRupiah(summary.taxShare)}`);
    if (summary.deliveryShare > 0) extraParts.push(`Ongkir +${formatRupiah(summary.deliveryShare)}`);

    if (extraParts.length > 0) {
      lines.push(`  _${extraParts.join(' · ')}_`);
    }
    lines.push('');
  }

  lines.push(`───────────────`);
  lines.push(`*Total: ${formatRupiah(result.grandTotal)}*`);

  const metaNotes: string[] = [];
  if (extras.servicePercent > 0) metaNotes.push(`Service ${extras.servicePercent}%`);
  if (extras.taxPercent > 0) metaNotes.push(`Pajak ${extras.taxPercent}%`);
  if (result.totalDiscount > 0) metaNotes.push(`Diskon ${formatRupiah(result.totalDiscount)}`);
  if (result.totalDelivery > 0) metaNotes.push(`Ongkir ${formatRupiah(result.totalDelivery)}`);
  if (metaNotes.length > 0) {
    lines.push(`_(${metaNotes.join(', ')})_`);
  }

  if (payment.bankName.trim() || payment.accountNumber.trim()) {
    lines.push('');
    lines.push(`*Transfer ke:*`);
    const bankLine = [payment.bankName.trim(), payment.accountNumber.trim()].filter(Boolean).join(' — ');
    lines.push(bankLine);
    if (payment.accountHolder.trim()) {
      lines.push(`a.n. ${payment.accountHolder.trim()}`);
    }
  }

  return lines.join('\n');
}
