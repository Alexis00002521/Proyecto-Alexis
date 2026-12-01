"use client";

import Image from "next/image";
import { useState } from "react";

import { formatMoney, formatQty } from "~/lib/format";
import { api, type RouterOutputs } from "~/trpc/react";

type Product = RouterOutputs["product"]["list"][number];
type Sale = RouterOutputs["sale"]["create"];
type Mode = "unit" | "dollar_offer" | "weight_lb";

type CartLine = {
  lineId: string;
  productId: string;
  name: string;
  mode: Mode;
  modeLabel: string;
  qty: number;
  price: number;
  stockDeduction: number;
  stockPerUnit: number;
};

const QUICK_CASH = [1, 5, 10, 20];
const round3 = (n: number) => Math.round(n * 1000) / 1000;
const round2 = (n: number) => Math.round(n * 100) / 100;

export function PosScreen() {
  const utils = api.useUtils();
  const products = api.product.list.useQuery();
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [cash, setCash] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [lastSale, setLastSale] = useState<Sale | null>(null);

  const createSale = api.sale.create.useMutation({
    onSuccess: async (sale) => {
      setLastSale(sale);
      setCart([]);
      setCash("");
      setError(null);
      await Promise.all([
        utils.product.list.invalidate(),
        utils.sale.list.invalidate(),
      ]);
    },
    onError: (e) => setError(e.message),
  });

  const reserved = (productId: string, exceptLineId?: string) =>
    cart
      .filter((c) => c.productId === productId && c.lineId !== exceptLineId)
      .reduce((sum, c) => sum + c.stockDeduction, 0);

  const total = round2(cart.reduce((sum, c) => sum + c.price * c.qty, 0));
  const cashNum = parseFloat(cash) || 0;
  const diff = round2(cashNum - total);

  function addLine(p: Product, mode: Mode, amount: number) {
    let qty = amount;
    let price: number;
    let stockDeduction: number;
    let modeLabel: string;

    if (mode === "dollar_offer") {
      if (!p.unitsPerDollar) return;
      price = 1;
      stockDeduction = round3(amount * p.unitsPerDollar);
      modeLabel = `${formatQty(p.unitsPerDollar)} por $1`;
    } else if (mode === "weight_lb") {
      if (!p.pricePerLb) return;
      qty = round3(amount);
      price = p.pricePerLb;
      stockDeduction = round3(qty * p.stockPerLb);
      modeLabel = "Por libra";
    } else {
      if (!p.sellByUnit) return;
      price = p.price;
      stockDeduction = amount;
      modeLabel = "Unidad";
    }

    const existing = cart.find((c) => c.productId === p.id && c.mode === mode);
    const reservedOther = cart
      .filter((c) => c.productId === p.id && c.mode !== mode)
      .reduce((sum, c) => sum + c.stockDeduction, 0);
    const currentDeduction = existing?.stockDeduction ?? 0;

    if (reservedOther + currentDeduction + stockDeduction > p.stock + 0.0001) {
      setError("No hay suficiente stock disponible para esa cantidad");
      return;
    }
    setError(null);
    setLastSale(null);

    if (existing) {
      setCart(
        cart.map((c) =>
          c.lineId === existing.lineId
            ? {
                ...c,
                qty: round3(c.qty + qty),
                stockDeduction: round3(c.stockDeduction + stockDeduction),
              }
            : c,
        ),
      );
    } else {
      setCart([
        ...cart,
        {
          lineId: `${p.id}_${mode}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          productId: p.id,
          name: p.name,
          mode,
          modeLabel,
          qty,
          price,
          stockDeduction,
          stockPerUnit: qty > 0 ? stockDeduction / qty : 1,
        },
      ]);
    }
  }

  function promptWeight(p: Product) {
    if (!p.pricePerLb) return;
    const input = window.prompt(
      `¿Cuántas libras (lb) de "${p.name}" deseas agregar? (${formatMoney(p.pricePerLb)} por lb):`,
      "0.5",
    );
    if (input === null) return;
    const lbs = parseFloat(input.replace(",", "."));
    if (isNaN(lbs) || lbs <= 0) {
      setError("Ingresa una cantidad válida de libras");
      return;
    }
    addLine(p, "weight_lb", lbs);
  }

  function changeLine(lineId: string, delta: number) {
    const item = cart.find((c) => c.lineId === lineId);
    const product = products.data?.find((p) => p.id === item?.productId);
    if (!item || !product) return;

    const step = item.mode === "weight_lb" ? 0.5 : 1;
    const newQty = round3(item.qty + delta * step);
    if (newQty <= 0.0001) {
      setCart(cart.filter((c) => c.lineId !== lineId));
      return;
    }
    const newDeduction = round3(newQty * item.stockPerUnit);
    if (reserved(product.id, lineId) + newDeduction > product.stock + 0.0001) {
      setError("Stock máximo alcanzado para este producto");
      return;
    }
    setError(null);
    setCart(
      cart.map((c) =>
        c.lineId === lineId ? { ...c, qty: newQty, stockDeduction: newDeduction } : c,
      ),
    );
  }

  const term = search.trim().toLowerCase();
  const visible = (products.data ?? []).filter((p) => p.name.toLowerCase().includes(term));

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-7 xl:col-span-8">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h2 className="text-lg font-bold">Productos disponibles</h2>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar refresco, frijoles..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 sm:w-64"
          />
        </div>

        {products.isLoading && <p className="text-sm text-slate-400">Cargando catálogo…</p>}

        <div className="grid max-h-[620px] grid-cols-2 gap-3.5 overflow-y-auto pr-1 sm:grid-cols-3">
          {visible.map((p) => {
            const available = Math.max(0, round3(p.stock - reserved(p.id)));
            const outOfStock = available <= 0.001;
            const off = "cursor-not-allowed bg-slate-100 text-slate-400";
            return (
              <div
                key={p.id}
                className={`flex flex-col overflow-hidden rounded-2xl border transition ${
                  outOfStock ? "border-slate-200 bg-slate-50 opacity-60" : "border-slate-200 bg-white hover:border-emerald-400"
                }`}
              >
                <div className="relative h-24 w-full bg-slate-100">
                  <Image src={p.imageUrl} alt={p.name} fill sizes="200px" unoptimized className="object-cover" />
                  <span className="absolute left-2 top-2 rounded-md bg-white/95 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                    {outOfStock ? "Agotado" : `Disp: ${formatQty(available)}`}
                  </span>
                  <span className="absolute bottom-2 right-2 rounded-lg bg-slate-900/90 px-2 py-0.5 text-xs font-extrabold text-white">
                    {formatMoney(p.price)}
                  </span>
                </div>
                <div className="flex flex-1 flex-col justify-between gap-2 p-2.5">
                  <p className="line-clamp-1 text-xs font-bold text-slate-800 sm:text-sm">{p.name}</p>
                  <div className="flex flex-col gap-1">
                    {p.sellByUnit && (
                      <button
                        type="button"
                        disabled={available < 1}
                        onClick={() => addLine(p, "unit", 1)}
                        className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[11px] font-bold transition ${
                          available < 1 ? off : "bg-slate-900 text-white hover:bg-slate-800"
                        }`}
                      >
                        <span>+ Unidad</span>
                        <span>{formatMoney(p.price)}</span>
                      </button>
                    )}
                    {p.unitsPerDollar && (
                      <button
                        type="button"
                        disabled={available < p.unitsPerDollar}
                        onClick={() => addLine(p, "dollar_offer", 1)}
                        className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[11px] font-bold transition ${
                          available < p.unitsPerDollar
                            ? off
                            : "border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                        }`}
                      >
                        <span>+ {formatQty(p.unitsPerDollar)} uds por $1</span>
                        <span>$1.00</span>
                      </button>
                    )}
                    {p.pricePerLb && (
                      <div className="flex gap-1">
                        <button
                          type="button"
                          disabled={available < p.stockPerLb}
                          onClick={() => addLine(p, "weight_lb", 1)}
                          className={`flex flex-1 items-center justify-between rounded-lg px-2 py-1.5 text-left text-[11px] font-bold transition ${
                            available < p.stockPerLb
                              ? off
                              : "border border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100"
                          }`}
                        >
                          <span>+ 1 lb</span>
                          <span>{formatMoney(p.pricePerLb)}</span>
                        </button>
                        <button
                          type="button"
                          disabled={outOfStock}
                          onClick={() => promptWeight(p)}
                          title="Elegir cantidad de libras"
                          className={`rounded-lg px-2 py-1.5 text-[11px] font-bold transition ${
                            outOfStock ? off : "border border-amber-300 bg-amber-100 text-amber-900 hover:bg-amber-200"
                          }`}
                        >
                          lb...
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          {!products.isLoading && visible.length === 0 && (
            <p className="col-span-full py-8 text-center text-xs text-slate-400">No se encontraron productos.</p>
          )}
        </div>
      </section>

      <section className="sticky top-20 space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-md lg:col-span-5 xl:col-span-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="font-bold">Ticket de venta</h2>
          <button
            type="button"
            onClick={() => {
              setCart([]);
              setCash("");
              setError(null);
            }}
            className="text-xs font-medium text-rose-500 hover:text-rose-700"
          >
            Vaciar carrito
          </button>
        </div>

        <div className="max-h-56 space-y-2.5 overflow-y-auto pr-1">
          {cart.length === 0 ? (
            <p className="py-8 text-center text-xs font-medium text-slate-400">
              Selecciona productos del catálogo para iniciar la venta.
            </p>
          ) : (
            cart.map((item) => {
              const suffix = item.mode === "weight_lb" ? " lb" : item.mode === "dollar_offer" ? "x ($1)" : " ud";
              return (
                <div key={item.lineId} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-2.5">
                  <div className="min-w-0 pr-2">
                    <p className="truncate text-xs font-bold text-slate-800">{item.name}</p>
                    <p className="text-[11px] text-slate-500">
                      {item.modeLabel} • {formatMoney(item.price)} c/u • Desc: {formatQty(item.stockDeduction)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <div className="flex items-center rounded-lg border border-slate-200 bg-white">
                      <button type="button" onClick={() => changeLine(item.lineId, -1)} className="px-2 py-0.5 font-bold text-slate-600 hover:bg-slate-100">-</button>
                      <span className="px-1.5 text-xs font-extrabold">{formatQty(item.qty)}{suffix}</span>
                      <button type="button" onClick={() => changeLine(item.lineId, 1)} className="px-2 py-0.5 font-bold text-slate-600 hover:bg-slate-100">+</button>
                    </div>
                    <span className="w-14 text-right text-xs font-extrabold">{formatMoney(item.price * item.qty)}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="space-y-4 border-t border-slate-200 pt-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-600">Total a pagar:</span>
            <span className="text-3xl font-extrabold">{formatMoney(total)}</span>
          </div>

          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                Efectivo recibido del cliente ($)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={cash}
                onChange={(e) => setCash(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xl font-extrabold focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              <button
                type="button"
                disabled={total <= 0}
                onClick={() => setCash(total.toFixed(2))}
                className="col-span-2 rounded-lg bg-emerald-100 px-2 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-200 disabled:opacity-50"
              >
                Monto exacto
              </button>
              <button type="button" onClick={() => setCash(((parseFloat(cash) || 0) + 0.25).toFixed(2))} className="rounded-lg border border-slate-200 bg-white py-1.5 text-xs font-semibold hover:bg-slate-100">+$0.25</button>
              <button type="button" onClick={() => setCash(((parseFloat(cash) || 0) + 0.5).toFixed(2))} className="rounded-lg border border-slate-200 bg-white py-1.5 text-xs font-semibold hover:bg-slate-100">+$0.50</button>
              {QUICK_CASH.map((n) => (
                <button key={n} type="button" onClick={() => setCash(n.toFixed(2))} className="rounded-lg border border-slate-200 bg-white py-1.5 text-xs font-semibold hover:bg-slate-100">
                  {formatMoney(n)}
                </button>
              ))}
            </div>

            <div
              className={`flex items-center justify-between rounded-xl p-3 ${
                cart.length === 0 || cashNum === 0
                  ? "bg-slate-200/70"
                  : diff < 0
                    ? "border border-rose-200 bg-rose-100"
                    : "border border-emerald-300 bg-emerald-100"
              }`}
            >
              <span className="text-xs font-bold uppercase text-slate-600">
                {cart.length === 0 || cashNum === 0
                  ? "Cambio a devolver:"
                  : diff < 0
                    ? "Falta por pagar:"
                    : "Cambio a devolver:"}
              </span>
              <span className={`text-2xl font-extrabold ${diff < 0 && cart.length > 0 && cashNum > 0 ? "text-rose-700" : "text-emerald-700"}`}>
                {cart.length === 0 || cashNum === 0 ? formatMoney(0) : formatMoney(Math.abs(diff))}
              </span>
            </div>
          </div>

          {error && <p className="rounded-lg bg-rose-50 p-2 text-xs font-semibold text-rose-700">{error}</p>}

          <button
            type="button"
            disabled={cart.length === 0 || cashNum < total || createSale.isPending}
            onClick={() =>
              createSale.mutate({
                items: cart.map((c) => ({ productId: c.productId, mode: c.mode, qty: c.qty })),
                cashReceived: cashNum,
              })
            }
            className="w-full rounded-xl bg-emerald-600 px-4 py-3.5 font-bold text-white shadow-md transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
          >
            {createSale.isPending ? "Registrando…" : "Marcar como vendido"}
          </button>

          {lastSale && (
            <div className="space-y-1 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm">
              <p className="font-bold text-emerald-900">¡Venta registrada!</p>
              <div className="flex justify-between"><span>Total</span><span className="font-bold">{formatMoney(lastSale.total)}</span></div>
              <div className="flex justify-between"><span>Efectivo</span><span>{formatMoney(lastSale.cashReceived)}</span></div>
              <div className="flex justify-between"><span>Cambio entregado</span><span className="font-extrabold text-emerald-700">{formatMoney(lastSale.change)}</span></div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
