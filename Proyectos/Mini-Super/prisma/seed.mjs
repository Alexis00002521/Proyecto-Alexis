// Datos de ejemplo del POS (portados de Minisuper/backend/src/data/seed.js).
// Ejecutar con: npm run db:seed   (BORRA los datos de usuarios, productos, ventas y reabastecimiento)
import bcrypt from "bcryptjs";
import pkg from "../generated/prisma/index.js";

const { PrismaClient } = pkg;
const db = new PrismaClient();

const MS_PER_DAY = 1000 * 60 * 60 * 24;
const daysAgo = (n) => new Date(Date.now() - n * MS_PER_DAY);
const img = (id) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=400&q=80`;

const products = [
  { name: "Lata de Refresco Cola 355ml", price: 0.5, stock: 45, category: "Bebidas", imageKey: img("1622483767028-3f66f32aef97") },
  { name: "Frijoles Rojos (Bolsa / Libra)", price: 4.25, stock: 25, category: "Granos y Despensa", pricePerLb: 1.15, imageKey: img("1551462147-ff29053bfc14") },
  { name: "Jugo de Naranja Natural 1L", price: 2.5, stock: 4, category: "Bebidas", imageKey: img("1613478223719-2ab802602423") },
  { name: "Pan de Molde Blanco", price: 3.0, stock: 12, category: "Panadería", imageKey: img("1509440159596-0249088772ff") },
  { name: "Leche Entera 1 Litro", price: 1.75, stock: 22, category: "Lácteos y Huevos", imageKey: img("1563636619-e9143da7973b") },
  { name: "Huevos Frescos (Cartón / $1)", price: 3.5, stock: 30, category: "Lácteos y Huevos", unitsPerDollar: 4, imageKey: img("1582722872445-44dc5f7e3c8f") },
  { name: "Arroz Blanco (Bolsa / Libra)", price: 2.25, stock: 30, category: "Granos y Despensa", pricePerLb: 0.9, imageKey: img("1586201375761-83865001e31c") },
  { name: "Papas Fritas Clásicas", price: 1.5, stock: 0, category: "Snacks y Otros", imageKey: img("1566478989037-eec170784d0b") },
];

async function main() {
  // Orden: primero lo que referencia a usuarios y productos
  await db.passwordResetRequest.deleteMany();
  await db.adminResetCode.deleteMany();
  await db.posSession.deleteMany();
  await db.saleItem.deleteMany();
  await db.sale.deleteMany();
  await db.restock.deleteMany();
  await db.post.deleteMany();
  await db.session.deleteMany();
  await db.account.deleteMany();
  await db.user.deleteMany();
  await db.product.deleteMany();

  // Contraseñas de desarrollo (solo para datos de ejemplo): admin / Admin1234, alexis / Alexis1234 y cajeros / Cajero1234
  const adminHash = await bcrypt.hash("Admin1234", 10);
  const alexisHash = await bcrypt.hash("Alexis1234", 10);
  const sellerHash = await bcrypt.hash("Cajero1234", 10);

  await db.user.create({
    data: {
      name: "Carlos Mendoza",
      role: "ADMIN",
      username: "admin",
      passwordHash: adminHash,
      email: "carlos.mendoza@minisuper.local",
    },
  });
  await db.user.create({
    data: {
      name: "Alexis",
      role: "ADMIN",
      username: "alexis",
      passwordHash: alexisHash,
      email: "ccrostiam@gmail.com",
    },
  });
  const ana = await db.user.create({ data: { name: "Ana Gómez", role: "SELLER", username: "ana", passwordHash: sellerHash } });
  const luis = await db.user.create({ data: { name: "Luis Pérez", role: "SELLER", username: "luis", passwordHash: sellerHash } });
  await db.user.create({ data: { name: "Elena Torres", role: "SELLER", username: "elena", passwordHash: sellerHash, isSuspended: true } });
  await db.user.create({ data: { name: "Marco Rivera", role: "SELLER", username: "marco", passwordHash: sellerHash, deletedAt: daysAgo(12) } });
  await db.user.create({ data: { name: "Valeria Soto", role: "SELLER", username: "valeria", passwordHash: sellerHash, deletedAt: daysAgo(85) } });

  const created = {};
  for (const p of products) {
    created[p.name] = await db.product.create({
      data: {
        name: p.name,
        category: p.category,
        imageKey: p.imageKey,
        price: p.price.toFixed(2),
        stock: p.stock.toFixed(3),
        sellByUnit: true,
        unitsPerDollar: p.unitsPerDollar ?? null,
        pricePerLb: p.pricePerLb ? p.pricePerLb.toFixed(2) : null,
      },
    });
  }
  const byName = (n) => created[n];

  const sale = (seller, items, cash, when) => {
    const total = items.reduce((s, i) => s + i.price * i.qty, 0);
    return db.sale.create({
      data: {
        sellerId: seller.id,
        sellerName: seller.name,
        total: total.toFixed(2),
        cashReceived: cash.toFixed(2),
        change: (cash - total).toFixed(2),
        createdAt: when,
        items: {
          create: items.map((i) => ({
            productId: byName(i.name).id,
            productName: i.name,
            mode: "unit",
            modeLabel: "Unidad",
            qty: i.qty.toFixed(3),
            price: i.price.toFixed(2),
            stockDeduction: i.qty.toFixed(3),
          })),
        },
      },
    });
  };

  await sale(ana, [
    { name: "Lata de Refresco Cola 355ml", qty: 4, price: 0.5 },
    { name: "Frijoles Rojos (Bolsa / Libra)", qty: 2, price: 4.25 },
  ], 20, daysAgo(0));
  await sale(luis, [
    { name: "Pan de Molde Blanco", qty: 3, price: 3.0 },
    { name: "Leche Entera 1 Litro", qty: 2, price: 1.75 },
  ], 15, daysAgo(0));
  await sale(ana, [{ name: "Jugo de Naranja Natural 1L", qty: 5, price: 2.5 }], 20, daysAgo(0));

  await db.restock.create({
    data: {
      productId: byName("Jugo de Naranja Natural 1L").id,
      productName: "Jugo de Naranja Natural 1L",
      supplier: "Distribuidora de Jugos del Valle",
      quantity: 10,
      cost: "15.00",
      userId: ana.id,
      userName: ana.name,
    },
  });
  await db.restock.create({
    data: {
      productId: byName("Lata de Refresco Cola 355ml").id,
      productName: "Lata de Refresco Cola 355ml",
      supplier: "Embotelladora Central",
      quantity: 24,
      cost: "7.20",
      userId: luis.id,
      userName: luis.name,
    },
  });

  console.log(`Seed listo: ${products.length} productos, 6 usuarios, 3 ventas, 2 reabastecimientos.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
