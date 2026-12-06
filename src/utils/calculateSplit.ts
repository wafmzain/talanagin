import { BillExtras, BillItem, Person, PersonItemShare, PersonSummary, SplitResult } from '../types';

export function calculateSplit(
  people: Person[],
  items: BillItem[],
  extras: BillExtras
): SplitResult {
  const validPersonIds = new Set(people.map((p) => p.id));

  let allItemsSubtotal = 0;
  let assignedSubtotal = 0;
  const unassignedItems: BillItem[] = [];

  const personItemsMap = new Map<string, PersonItemShare[]>();
  const personSubtotalMap = new Map<string, number>();

  for (const person of people) {
    personItemsMap.set(person.id, []);
    personSubtotalMap.set(person.id, 0);
  }

  for (const item of items) {
    const safePrice = Math.max(0, Number.isFinite(item.price) ? item.price : 0);
    const safeQty = Math.max(1, Number.isFinite(item.qty) ? Math.floor(item.qty) : 1);
    const lineTotal = safePrice * safeQty;
    allItemsSubtotal += lineTotal;

    const assignedValid = item.assignedTo.filter((id) => validPersonIds.has(id));
    if (assignedValid.length === 0) {
      unassignedItems.push(item);
      continue;
    }

    assignedSubtotal += lineTotal;
    const shareAmount = lineTotal / assignedValid.length;

    for (const personId of assignedValid) {
      const list = personItemsMap.get(personId);
      if (list) {
        list.push({
          itemId: item.id,
          itemName: item.name,
          qty: safeQty,
          lineTotal,
          sharedByCount: assignedValid.length,
          shareAmount,
        });
      }
      personSubtotalMap.set(personId, (personSubtotalMap.get(personId) ?? 0) + shareAmount);
    }
  }

  const safeTaxPercent = Math.max(0, Number.isFinite(extras.taxPercent) ? extras.taxPercent : 0);
  const safeServicePercent = Math.max(
    0,
    Number.isFinite(extras.servicePercent) ? extras.servicePercent : 0
  );
  const safeDiscountValue = Math.max(
    0,
    Number.isFinite(extras.discountValue) ? extras.discountValue : 0
  );
  const safeDeliveryFee = Math.max(
    0,
    Number.isFinite(extras.deliveryFee ?? 0) ? (extras.deliveryFee ?? 0) : 0
  );

  const activePeopleCount = people.filter(
    (p) => (personItemsMap.get(p.id)?.length ?? 0) > 0
  ).length;
  const appliedDeliveryFee = activePeopleCount > 0 ? safeDeliveryFee : 0;

  const rawDiscount =
    extras.discountType === 'percent'
      ? assignedSubtotal * (Math.min(100, safeDiscountValue) / 100)
      : Math.min(safeDiscountValue, assignedSubtotal);

  const discountedSubtotal = Math.max(0, assignedSubtotal - rawDiscount);
  const totalService = discountedSubtotal * (safeServicePercent / 100);
  const totalTax = (discountedSubtotal + totalService) * (safeTaxPercent / 100);
  const exactGrandTotal =
    discountedSubtotal + totalService + totalTax + appliedDeliveryFee;

  const rawPersonTotals = people.map((person) => {
    const personItems = personItemsMap.get(person.id) ?? [];
    const isActive = personItems.length > 0;
    const subtotal = personSubtotalMap.get(person.id) ?? 0;
    const ratio = assignedSubtotal > 0 ? subtotal / assignedSubtotal : 0;

    const discountShare = rawDiscount * ratio;
    const serviceShare = totalService * ratio;
    const taxShare = totalTax * ratio;
    const deliveryShare =
      isActive && activePeopleCount > 0
        ? appliedDeliveryFee / activePeopleCount
        : 0;
    const exactTotal =
      subtotal - discountShare + serviceShare + taxShare + deliveryShare;

    return {
      person,
      items: personItems,
      subtotal,
      discountShare,
      serviceShare,
      taxShare,
      deliveryShare,
      exactTotal,
      flooredTotal: Math.floor(exactTotal),
      remainder: exactTotal - Math.floor(exactTotal),
    };
  });

  const roundedGrandTotal = Math.round(exactGrandTotal);
  const sumFloored = rawPersonTotals.reduce((acc, p) => acc + p.flooredTotal, 0);
  let rupiahDiff = roundedGrandTotal - sumFloored;

  // Distribute rounding remainder to active participants with largest fractional parts
  // so that the sum of individual totals always equals grandTotal exactly.
  const indicesByRemainder = rawPersonTotals
    .map((p, idx) => ({ idx, remainder: p.remainder, active: p.items.length > 0 }))
    .filter((entry) => entry.active)
    .sort((a, b) => b.remainder - a.remainder);

  const adjustedTotals = rawPersonTotals.map((p) => p.flooredTotal);
  for (let i = 0; i < indicesByRemainder.length && rupiahDiff > 0; i++) {
    adjustedTotals[indicesByRemainder[i].idx] += 1;
    rupiahDiff -= 1;
  }

  const summaries: PersonSummary[] = rawPersonTotals.map((p, idx) => ({
    person: p.person,
    items: p.items,
    subtotal: Math.round(p.subtotal),
    discountShare: Math.round(p.discountShare),
    serviceShare: Math.round(p.serviceShare),
    taxShare: Math.round(p.taxShare),
    deliveryShare: Math.round(p.deliveryShare),
    total: adjustedTotals[idx],
  }));

  return {
    summaries,
    unassignedItems,
    allItemsSubtotal: Math.round(allItemsSubtotal),
    assignedSubtotal: Math.round(assignedSubtotal),
    totalDiscount: Math.round(rawDiscount),
    totalService: Math.round(totalService),
    totalTax: Math.round(totalTax),
    totalDelivery: Math.round(appliedDeliveryFee),
    grandTotal: roundedGrandTotal,
  };
}
