// Datos de ejemplo. Las fechas de la papelera se calculan relativas a "ahora"
// para que siempre se vean usuarios con días restantes al reiniciar la base.
const MS_PER_DAY = 1000 * 60 * 60 * 24;
const daysAgo = (n) => new Date(Date.now() - n * MS_PER_DAY).toISOString();

export const buildSeedData = () => ({
  users: [
    { id: "u1", name: "Carlos Mendoza", role: "admin", status: "active" },
    { id: "u2", name: "Ana Gómez", role: "seller", status: "active" },
    { id: "u3", name: "Luis Pérez", role: "seller", status: "active" },
    { id: "u4", name: "Elena Torres", role: "seller", status: "suspended" }
  ],
  deletedUsers: [
    { id: "u_del_1", name: "Marco Rivera", role: "seller", deletedAt: daysAgo(12) },
    { id: "u_del_2", name: "Valeria Soto", role: "seller", deletedAt: daysAgo(85) }
  ],
  products: [
    {
      id: "p1", name: "Lata de Refresco Cola 355ml", price: 0.5, stock: 45, category: "Bebidas",
      image: "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=400&q=80",
      saleModes: { unit: true, dollarOfferQty: null, pricePerLb: null, stockPerLb: 1 }
    },
    {
      id: "p2", name: "Frijoles Rojos (Bolsa / Libra)", price: 4.25, stock: 25, category: "Granos y Despensa",
      image: "https://images.unsplash.com/photo-1551462147-ff29053bfc14?auto=format&fit=crop&w=400&q=80",
      saleModes: { unit: true, dollarOfferQty: null, pricePerLb: 1.15, stockPerLb: 1 }
    },
    {
      id: "p3", name: "Jugo de Naranja Natural 1L", price: 2.5, stock: 4, category: "Bebidas",
      image: "https://images.unsplash.com/photo-1613478223719-2ab802602423?auto=format&fit=crop&w=400&q=80",
      saleModes: { unit: true, dollarOfferQty: null, pricePerLb: null, stockPerLb: 1 }
    },
    {
      id: "p4", name: "Pan de Molde Blanco", price: 3.0, stock: 12, category: "Panadería",
      image: "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=400&q=80",
      saleModes: { unit: true, dollarOfferQty: null, pricePerLb: null, stockPerLb: 1 }
    },
    {
      id: "p5", name: "Leche Entera 1 Litro", price: 1.75, stock: 22, category: "Lácteos y Huevos",
      image: "https://images.unsplash.com/photo-1563636619-e9143da7973b?auto=format&fit=crop&w=400&q=80",
      saleModes: { unit: true, dollarOfferQty: null, pricePerLb: null, stockPerLb: 1 }
    },
    {
      id: "p6", name: "Huevos Frescos (Cartón / $1)", price: 3.5, stock: 30, category: "Lácteos y Huevos",
      image: "https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?auto=format&fit=crop&w=400&q=80",
      saleModes: { unit: true, dollarOfferQty: 4, pricePerLb: null, stockPerLb: 1 }
    },
    {
      id: "p7", name: "Arroz Blanco (Bolsa / Libra)", price: 2.25, stock: 30, category: "Granos y Despensa",
      image: "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=400&q=80",
      saleModes: { unit: true, dollarOfferQty: null, pricePerLb: 0.9, stockPerLb: 1 }
    },
    {
      id: "p8", name: "Papas Fritas Clásicas", price: 1.5, stock: 0, category: "Snacks y Otros",
      image: "https://images.unsplash.com/photo-1566478989037-eec170784d0b?auto=format&fit=crop&w=400&q=80",
      saleModes: { unit: true, dollarOfferQty: null, pricePerLb: null, stockPerLb: 1 }
    }
  ],
  sales: [
    {
      id: "s1", sellerId: "u2", sellerName: "Ana Gómez",
      items: [
        { productId: "p1", name: "Lata de Refresco Cola 355ml", mode: "unit", modeLabel: "Unidad", qty: 4, stockDeduction: 4, price: 0.5 },
        { productId: "p2", name: "Frijoles Rojos (Bolsa / Libra)", mode: "unit", modeLabel: "Unidad", qty: 2, stockDeduction: 2, price: 4.25 }
      ],
      total: 10.5, cashReceived: 20, change: 9.5, date: daysAgo(0), time: "09:15"
    },
    {
      id: "s2", sellerId: "u3", sellerName: "Luis Pérez",
      items: [
        { productId: "p4", name: "Pan de Molde Blanco", mode: "unit", modeLabel: "Unidad", qty: 3, stockDeduction: 3, price: 3.0 },
        { productId: "p5", name: "Leche Entera 1 Litro", mode: "unit", modeLabel: "Unidad", qty: 2, stockDeduction: 2, price: 1.75 }
      ],
      total: 12.5, cashReceived: 15, change: 2.5, date: daysAgo(0), time: "10:30"
    },
    {
      id: "s3", sellerId: "u2", sellerName: "Ana Gómez",
      items: [
        { productId: "p3", name: "Jugo de Naranja Natural 1L", mode: "unit", modeLabel: "Unidad", qty: 5, stockDeduction: 5, price: 2.5 }
      ],
      total: 12.5, cashReceived: 20, change: 7.5, date: daysAgo(0), time: "11:45"
    }
  ],
  restocks: [
    { id: "r1", productId: "p3", productName: "Jugo de Naranja Natural 1L", supplier: "Distribuidora de Jugos del Valle", quantity: 10, cost: 15.0, userId: "u2", userName: "Ana Gómez", date: daysAgo(0), time: "08:30" },
    { id: "r2", productId: "p1", productName: "Lata de Refresco Cola 355ml", supplier: "Embotelladora Central", quantity: 24, cost: 7.2, userId: "u3", userName: "Luis Pérez", date: daysAgo(0), time: "09:00" }
  ]
});
