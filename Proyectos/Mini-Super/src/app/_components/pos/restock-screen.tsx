"use client";

import { useState } from "react";

import { formatDate, formatMoney, formatTime } from "~/lib/format";
import { api } from "~/trpc/react";

export function RestockScreen() {
  const utils = api.useUtils();
  const products = api.product.list.useQuery();
  const restocks = api.restock.list.useQuery();
  const [productId, setProductId] = useState("");
  const [supplier, setSupplier] = useState("");
  const [quantity, setQuantity] = useState("");
  const [cost, setCost] = useState("");
  const [message, setMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);

  const createRestock = api.restock.create.useMutation({
    onSuccess: async (res) => {
      setMessage({ type: "ok", text: `Entrada registrada. Nuevo stock: ${res.product.stock}` });
      setQuantity("");
      setCost("");
      await Promise.all([utils.product.list.invalidate(), utils.restock.list.invalidate()]);
    },
    onError: (e) => setMessage({ type: "error", text: e.message }),
  });

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <form
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5"
        onSubmit={(e) => {
          e.preventDefault();
          setMessage(null);
          createRestock.mutate({
            productId,
            supplier,
            quantity: Number(quantity),
            cost: cost ? Number(cost) : 0,
          });
        }}
      >
        <h2 className="text-lg font-bold">Entrada de mercancía</h2>

        <label className="block space-y-1 text-sm">
          <span className="font-semibold text-slate-600">Producto</span>
          <select required value={productId} onChange={(e) => setProductId(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            <option value="">Selecciona…</option>
            {products.data?.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} (stock {p.stock})
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1 text-sm">
          <span className="font-semibold text-slate-600">Proveedor</span>
          <input required value={supplier} onChange={(e) => setSupplier(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="block space-y-1 text-sm">
            <span className="font-semibold text-slate-600">Unidades recibidas</span>
            <input required type="number" min="1" step="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
          </label>
          <label className="block space-y-1 text-sm">
            <span className="font-semibold text-slate-600">Costo total ($)</span>
            <input type="number" min="0" step="0.01" value={cost} onChange={(e) => setCost(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
          </label>
        </div>

        {message && (
          <p className={`rounded-lg p-2 text-sm font-semibold ${message.type === "ok" ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-700"}`}>
            {message.text}
          </p>
        )}

        <button type="submit" disabled={createRestock.isPending} className="w-full rounded-xl bg-slate-900 py-2.5 font-bold text-white hover:bg-slate-800 disabled:opacity-60">
          Registrar entrada
        </button>
      </form>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-7">
        <h2 className="mb-3 text-lg font-bold">Historial de reabastecimiento</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2">Fecha</th>
                <th>Producto</th>
                <th>Proveedor</th>
                <th className="text-right">Uds</th>
                <th className="text-right">Costo</th>
                <th>Registró</th>
              </tr>
            </thead>
            <tbody>
              {restocks.data?.map((r) => (
                <tr key={r.id} className="border-b border-slate-100">
                  <td className="py-2 text-slate-500">{formatDate(r.createdAt)} {formatTime(r.createdAt)}</td>
                  <td className="font-semibold">{r.productName}</td>
                  <td>{r.supplier}</td>
                  <td className="text-right">{r.quantity}</td>
                  <td className="text-right">{formatMoney(r.cost)}</td>
                  <td>{r.userName}</td>
                </tr>
              ))}
              {restocks.data?.length === 0 && (
                <tr><td colSpan={6} className="py-6 text-center text-slate-400">Sin entradas registradas.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
