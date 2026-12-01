"use client";

import { useState } from "react";

import { formatDate, formatMoney, formatQty, formatTime } from "~/lib/format";
import { api, type RouterOutputs } from "~/trpc/react";

type Tab = "dashboard" | "products" | "users" | "requests";

export function AdminScreen() {
  const [tab, setTab] = useState<Tab>("dashboard");
  const pending = api.auth.pendingRequestCount.useQuery(undefined, { refetchInterval: 30_000 });
  const tabs: Array<{ id: Tab; label: string }> = [
    { id: "dashboard", label: "Dashboard" },
    { id: "products", label: "Productos" },
    { id: "users", label: "Usuarios" },
    { id: "requests", label: pending.data ? `Solicitudes (${pending.data})` : "Solicitudes" },
  ];
  return (
    <div className="space-y-5">
      <div className="flex gap-1 rounded-xl bg-white p-1 shadow-sm w-fit">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              tab === t.id ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === "dashboard" && <Dashboard />}
      {tab === "products" && <Products />}
      {tab === "users" && <Users />}
      {tab === "requests" && <PasswordRequests />}
    </div>
  );
}

/** Solicitudes de vendedores que olvidaron su contraseña. */
function PasswordRequests() {
  const utils = api.useUtils();
  const list = api.auth.pendingRequests.useQuery();
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = async () => {
    await Promise.all([
      utils.auth.pendingRequests.invalidate(),
      utils.auth.pendingRequestCount.invalidate(),
    ]);
  };
  const onOk = async (r: { message: string }) => {
    setError(null);
    setNotice(r.message);
    await refresh();
  };
  const onError = (e: { message: string }) => {
    setNotice(null);
    setError(e.message);
  };

  return (
    <div className="space-y-4">
      {notice && <p className="rounded-lg bg-emerald-50 p-2 text-sm font-semibold text-emerald-800">{notice}</p>}
      {error && <p className="rounded-lg bg-rose-50 p-2 text-sm font-semibold text-rose-700">{error}</p>}
      {list.data?.length === 0 && (
        <p className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-400 shadow-sm">
          No hay solicitudes pendientes.
        </p>
      )}
      {list.data?.map((r) => (
        <RequestRow key={r.id} request={r} onOk={onOk} onError={onError} />
      ))}
    </div>
  );
}

function RequestRow({
  request,
  onOk,
  onError,
}: {
  request: { id: string; userName: string; username: string; createdAt: string };
  onOk: (r: { message: string }) => Promise<void>;
  onError: (e: { message: string }) => void;
}) {
  const [temp, setTemp] = useState("");
  const assign = api.auth.assignTempPassword.useMutation({
    onSuccess: async (r) => {
      setTemp("");
      await onOk(r);
    },
    onError,
  });
  const attend = api.auth.markRequestAttended.useMutation({ onSuccess: onOk, onError });

  return (
    <div className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div>
        <p className="font-bold">{request.userName}</p>
        <p className="text-xs text-slate-500">
          @{request.username} · solicitado {formatDate(request.createdAt)} {formatTime(request.createdAt)}
        </p>
      </div>
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          assign.mutate({ requestId: request.id, password: temp });
        }}
      >
        <label className="space-y-1 text-sm">
          <span className="font-semibold text-slate-600">Contraseña temporal</span>
          <input
            type="text"
            value={temp}
            onChange={(e) => setTemp(e.target.value)}
            placeholder="Mín. 8, letra y número"
            className="w-52 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
            required
          />
        </label>
        <button type="submit" disabled={assign.isPending} className="rounded-xl bg-slate-900 px-4 py-2 font-bold text-white disabled:opacity-50">
          Asignar nueva contraseña
        </button>
        <button
          type="button"
          onClick={() => attend.mutate({ requestId: request.id })}
          disabled={attend.isPending}
          className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          Marcar como atendida
        </button>
      </form>
    </div>
  );
}

function Dashboard() {
  const dash = api.dashboard.get.useQuery();
  const d = dash.data;
  if (!d) return <p className="text-slate-400">Cargando…</p>;

  const card = "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm";
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className={card}><p className="text-xs font-bold uppercase text-slate-500">Recaudación total</p><p className="mt-1 text-3xl font-extrabold">{formatMoney(d.totalRevenue)}</p></div>
        <div className={card}><p className="text-xs font-bold uppercase text-slate-500">Ventas</p><p className="mt-1 text-3xl font-extrabold">{d.totalTransactions}</p></div>
        <div className={card}><p className="text-xs font-bold uppercase text-slate-500">Mejor cajero</p><p className="mt-1 text-xl font-extrabold">{d.topSeller ? `${d.topSeller.name}` : "—"}</p><p className="text-sm text-slate-500">{d.topSeller ? formatMoney(d.topSeller.amount) : ""}</p></div>
        <div className={card}><p className="text-xs font-bold uppercase text-slate-500">Stock bajo (≤ {d.lowStockThreshold})</p><p className="mt-1 text-3xl font-extrabold text-amber-600">{d.lowStockCount}</p></div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className={card}>
          <h3 className="mb-3 font-bold">Artículos más vendidos</h3>
          {d.topProducts.length === 0 && <p className="text-sm text-slate-400">Sin ventas todavía.</p>}
          <ul className="space-y-2 text-sm">
            {d.topProducts.map((p) => (
              <li key={p.name} className="flex justify-between border-b border-slate-100 pb-2">
                <span>{p.name} <span className="text-slate-400">({formatQty(p.stockQty)} uds)</span></span>
                <span className="font-bold">{formatMoney(p.revenue)}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className={card}>
          <h3 className="mb-3 font-bold">Recaudación por cajero</h3>
          <ul className="space-y-2 text-sm">
            {d.sellerTotals.map((s) => (
              <li key={s.id} className="flex justify-between border-b border-slate-100 pb-2">
                <span>{s.name}</span>
                <span className="font-bold">{formatMoney(s.amount)}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className={`${card} lg:col-span-2`}>
          <h3 className="mb-3 font-bold">Últimas ventas</h3>
          <ul className="space-y-2 text-sm">
            {d.recentSales.map((s) => (
              <li key={s.id} className="flex justify-between border-b border-slate-100 pb-2">
                <span>{formatDate(s.createdAt)} {formatTime(s.createdAt)} • {s.sellerName}</span>
                <span className="font-bold">{formatMoney(s.total)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

type Product = RouterOutputs["product"]["list"][number];
const CATEGORIES = ["Bebidas", "Granos y Despensa", "Lácteos y Huevos", "Panadería", "Snacks y Otros"] as const;

type ProductForm = {
  name: string;
  category: (typeof CATEGORIES)[number];
  imageKey: string;
  price: string;
  stock: string;
  sellByUnit: boolean;
  unitsPerDollar: string;
  pricePerLb: string;
  stockPerLb: string;
};

const emptyForm: ProductForm = {
  name: "",
  category: "Snacks y Otros",
  imageKey: "",
  price: "",
  stock: "0",
  sellByUnit: true,
  unitsPerDollar: "",
  pricePerLb: "",
  stockPerLb: "1",
};

function Products() {
  const utils = api.useUtils();
  const products = api.product.list.useQuery();
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [error, setError] = useState<string | null>(null);

  const refresh = () => utils.product.list.invalidate();
  const onError = (e: { message: string }) => setError(e.message);
  const create = api.product.create.useMutation({ onSuccess: async () => { setEditing(null); await refresh(); }, onError });
  const update = api.product.update.useMutation({ onSuccess: async () => { setEditing(null); await refresh(); }, onError });
  const remove = api.product.delete.useMutation({ onSuccess: refresh, onError });

  const startEdit = (p: Product) => {
    setError(null);
    setEditing(p.id);
    setForm({
      name: p.name,
      category: p.category as ProductForm["category"],
      imageKey: p.imageUrl.startsWith("https://placehold.co") ? "" : p.imageUrl,
      price: String(p.price),
      stock: String(p.stock),
      sellByUnit: p.sellByUnit,
      unitsPerDollar: p.unitsPerDollar ? String(p.unitsPerDollar) : "",
      pricePerLb: p.pricePerLb ? String(p.pricePerLb) : "",
      stockPerLb: String(p.stockPerLb),
    });
  };

  const submit = () => {
    setError(null);
    const payload = {
      name: form.name,
      category: form.category,
      imageKey: form.imageKey !== "" ? form.imageKey : null,
      price: Number(form.price),
      stock: Number(form.stock),
      sellByUnit: form.sellByUnit,
      unitsPerDollar: form.unitsPerDollar ? Number(form.unitsPerDollar) : null,
      pricePerLb: form.pricePerLb ? Number(form.pricePerLb) : null,
      stockPerLb: Number(form.stockPerLb) || 1,
    };
    if (editing === "__new__") create.mutate(payload);
    else if (editing) update.mutate({ id: editing, ...payload });
  };

  const field = "w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm";

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">Catálogo</h2>
        <button onClick={() => { setError(null); setForm(emptyForm); setEditing("__new__"); }} className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white">
          + Nuevo producto
        </button>
      </div>

      {editing && (
        <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
          <label className="space-y-1 text-sm lg:col-span-2"><span className="font-semibold text-slate-600">Nombre</span><input className={field} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
          <label className="space-y-1 text-sm"><span className="font-semibold text-slate-600">Categoría</span>
            <select className={field} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as ProductForm["category"] })}>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label className="space-y-1 text-sm"><span className="font-semibold text-slate-600">URL de imagen (opcional)</span><input className={field} value={form.imageKey} onChange={(e) => setForm({ ...form, imageKey: e.target.value })} /></label>
          <label className="space-y-1 text-sm"><span className="font-semibold text-slate-600">Precio unitario ($)</span><input type="number" step="0.01" min="0" className={field} value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></label>
          <label className="space-y-1 text-sm"><span className="font-semibold text-slate-600">Stock</span><input type="number" step="0.001" min="0" className={field} value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} /></label>
          <label className="space-y-1 text-sm"><span className="font-semibold text-slate-600">Piezas por $1 (opcional)</span><input type="number" min="1" className={field} value={form.unitsPerDollar} onChange={(e) => setForm({ ...form, unitsPerDollar: e.target.value })} /></label>
          <label className="space-y-1 text-sm"><span className="font-semibold text-slate-600">Precio por libra (opcional)</span><input type="number" step="0.01" min="0" className={field} value={form.pricePerLb} onChange={(e) => setForm({ ...form, pricePerLb: e.target.value })} /></label>
          <label className="space-y-1 text-sm"><span className="font-semibold text-slate-600">Stock por libra</span><input type="number" step="0.001" min="0" className={field} value={form.stockPerLb} onChange={(e) => setForm({ ...form, stockPerLb: e.target.value })} /></label>
          <label className="flex items-center gap-2 text-sm font-semibold text-slate-600"><input type="checkbox" checked={form.sellByUnit} onChange={(e) => setForm({ ...form, sellByUnit: e.target.checked })} /> Vender por unidad</label>
          {error && <p className="rounded-lg bg-rose-50 p-2 text-sm font-semibold text-rose-700 sm:col-span-2 lg:col-span-4">{error}</p>}
          <div className="flex gap-2 sm:col-span-2 lg:col-span-4">
            <button onClick={submit} className="rounded-xl bg-emerald-600 px-4 py-2 font-bold text-white">Guardar</button>
            <button onClick={() => setEditing(null)} className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600">Cancelar</button>
          </div>
        </div>
      )}

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr><th className="p-3">Producto</th><th>Categoría</th><th className="text-right">Precio</th><th className="text-right">Stock</th><th>Modalidades</th><th /></tr>
          </thead>
          <tbody>
            {products.data?.map((p) => (
              <tr key={p.id} className="border-b border-slate-100">
                <td className="p-3 font-semibold">{p.name}</td>
                <td className="text-slate-500">{p.category}</td>
                <td className="text-right">{formatMoney(p.price)}</td>
                <td className={`text-right font-bold ${p.stock <= 5 ? "text-amber-600" : ""}`}>{formatQty(p.stock)}</td>
                <td className="space-x-1 text-xs">
                  {p.sellByUnit && <span className="rounded bg-slate-100 px-1.5 py-0.5 font-bold">Unidad</span>}
                  {p.unitsPerDollar && <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-bold text-emerald-800">{p.unitsPerDollar} por $1</span>}
                  {p.pricePerLb && <span className="rounded bg-amber-100 px-1.5 py-0.5 font-bold text-amber-900">{formatMoney(p.pricePerLb)}/lb</span>}
                </td>
                <td className="space-x-3 p-3 text-right">
                  <button onClick={() => startEdit(p)} className="font-semibold text-slate-700 hover:underline">Editar</button>
                  <button onClick={() => { if (confirm(`¿Eliminar "${p.name}" del catálogo?`)) remove.mutate({ id: p.id }); }} className="font-semibold text-rose-600 hover:underline">Eliminar</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Users() {
  const utils = api.useUtils();
  const users = api.user.list.useQuery();
  const trash = api.user.listDeleted.useQuery();
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"ADMIN" | "SELLER">("SELLER");
  const [error, setError] = useState<string | null>(null);

  const refresh = async () => {
    await Promise.all([utils.user.list.invalidate(), utils.user.listDeleted.invalidate()]);
  };
  const onError = (e: { message: string }) => setError(e.message);
  const create = api.user.create.useMutation({
    onSuccess: async () => {
      setName("");
      setUsername("");
      setPassword("");
      await refresh();
    },
    onError,
  });
  const toggle = api.user.toggleStatus.useMutation({ onSuccess: refresh, onError });
  const del = api.user.delete.useMutation({ onSuccess: refresh, onError });
  const restore = api.user.restore.useMutation({ onSuccess: refresh, onError });
  const purge = api.user.purge.useMutation({ onSuccess: refresh, onError });
  const changeRole = api.user.update.useMutation({ onSuccess: refresh, onError });

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-7">
        <form
          className="flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          onSubmit={(e) => { e.preventDefault(); setError(null); create.mutate({ name, role, username, password }); }}
        >
          <label className="flex-1 space-y-1 text-sm"><span className="font-semibold text-slate-600">Nombre</span><input required value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" /></label>
          <label className="flex-1 space-y-1 text-sm"><span className="font-semibold text-slate-600">Usuario</span><input required value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="off" placeholder="ej. ana.gomez" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" /></label>
          <label className="flex-1 space-y-1 text-sm"><span className="font-semibold text-slate-600">Contraseña inicial</span><input required type="text" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" placeholder="Mín. 8, letra y número" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" /></label>
          <label className="space-y-1 text-sm"><span className="font-semibold text-slate-600">Rol</span>
            <select value={role} onChange={(e) => setRole(e.target.value as "ADMIN" | "SELLER")} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              <option value="SELLER">Cajero</option>
              <option value="ADMIN">Administrador</option>
            </select>
          </label>
          <button type="submit" className="rounded-xl bg-slate-900 px-4 py-2 font-bold text-white">Agregar</button>
          {error && <p className="w-full rounded-lg bg-rose-50 p-2 text-sm font-semibold text-rose-700">{error}</p>}
        </form>

        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr><th className="p-3">Nombre</th><th>Rol</th><th>Estado</th><th /></tr>
            </thead>
            <tbody>
              {users.data?.map((u) => (
                <tr key={u.id} className="border-b border-slate-100">
                  <td className="p-3"><p className="font-semibold">{u.name}</p><p className="text-xs text-slate-500">@{u.username || "sin usuario"}</p></td>
                  <td>
                    <select
                      value={u.role}
                      onChange={(e) => changeRole.mutate({ id: u.id, name: u.name, role: e.target.value as "ADMIN" | "SELLER", status: u.status })}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs"
                    >
                      <option value="SELLER">Cajero</option>
                      <option value="ADMIN">Administrador</option>
                    </select>
                  </td>
                  <td>
                    <span className={`rounded px-1.5 py-0.5 text-xs font-bold ${u.status === "active" ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-700"}`}>
                      {u.status === "active" ? "Activo" : "Suspendido"}
                    </span>
                  </td>
                  <td className="space-x-3 p-3 text-right">
                    <button onClick={() => toggle.mutate({ id: u.id })} className="font-semibold text-slate-700 hover:underline">
                      {u.status === "active" ? "Suspender" : "Activar"}
                    </button>
                    <button onClick={() => { if (confirm(`¿Mover a "${u.name}" a la papelera?`)) del.mutate({ id: u.id }); }} className="font-semibold text-rose-600 hover:underline">Papelera</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5">
        <h3 className="font-bold">Papelera <span className="text-xs font-normal text-slate-500">(retención de 90 días)</span></h3>
        {trash.data?.length === 0 && <p className="text-sm text-slate-400">La papelera está vacía.</p>}
        {trash.data?.map((u) => (
          <div key={u.id} className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2 text-sm">
            <div>
              <p className="font-semibold">{u.name}</p>
              <p className="text-xs text-slate-500">{u.remainingDays} días restantes</p>
            </div>
            <div className="space-x-3 whitespace-nowrap">
              <button onClick={() => restore.mutate({ id: u.id })} className="font-semibold text-emerald-700 hover:underline">Restaurar</button>
              <button onClick={() => { if (confirm(`¿Eliminar a "${u.name}" permanentemente?`)) purge.mutate({ id: u.id }); }} className="font-semibold text-rose-600 hover:underline">Eliminar</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
