export const formatMoney = (amount: number | null | undefined): string =>
  "$" + Number(amount ?? 0).toFixed(2);

export const formatQty = (qty: number | null | undefined): string => {
  const rounded = Math.round(Number(qty ?? 0) * 100) / 100;
  return Number.isInteger(rounded)
    ? String(rounded)
    : rounded.toFixed(2).replace(/\.?0+$/, "");
};

export const formatTime = (iso: string): string =>
  new Date(iso).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });

export const formatDate = (iso: string): string =>
  new Date(iso).toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
