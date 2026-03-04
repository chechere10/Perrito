import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 Iniciando seed de la base de datos...");

  // ─── Crear usuario ADMIN ─────────────────────────
  const adminPassword = await bcrypt.hash("admin123", 12);
  const adminUser = await prisma.user.upsert({
    where: { email: "admin@openviajes.com" },
    update: {},
    create: {
      email: "admin@openviajes.com",
      password: adminPassword,
      role: "ADMIN",
      admin: {
        create: {
          fullName: "Administrador OPEN",
          phone: "+504 0000-0000",
        },
      },
    },
  });
  console.log("✅ Admin creado:", adminUser.email);

  // ─── Crear cliente de prueba ─────────────────────
  const clientPassword = await bcrypt.hash("cliente123", 12);
  const clientUser = await prisma.user.upsert({
    where: { email: "cliente@ejemplo.com" },
    update: {},
    create: {
      email: "cliente@ejemplo.com",
      password: clientPassword,
      role: "CLIENT",
      client: {
        create: {
          fullName: "Juan Pérez García",
          document: "0801-1990-12345",
          phone: "+504 9999-8888",
          address: "Tegucigalpa, Honduras",
        },
      },
    },
  });
  console.log("✅ Cliente creado:", clientUser.email);

  // ─── Crear viajes de ejemplo ─────────────────────
  const trip1 = await prisma.trip.create({
    data: {
      name: "Cancún All Inclusive 2026",
      destination: "Cancún",
      country: "México",
      type: "INTERNATIONAL",
      departureDate: new Date("2026-07-15"),
      returnDate: new Date("2026-07-20"),
      hotel: "Grand Oasis Cancún",
      hotelStars: 5,
      meals: ["BREAKFAST", "LUNCH", "DINNER", "SNACK", "DRINKS"],
      includesTours: true,
      pricePerPerson: 1500000,
      maxCapacity: 30,
      status: "OPEN",
      description:
        "Disfruta de 5 noches en el paraíso de Cancún con todo incluido. Hotel 5 estrellas frente al mar, comidas ilimitadas, bebidas premium y actividades acuáticas.",
      itinerary:
        "Día 1: Llegada y check-in\nDía 2: Tour a Chichén Itzá\nDía 3: Snorkel en Isla Mujeres\nDía 4: Día libre - Playa y piscina\nDía 5: Xcaret Park\nDía 6: Check-out y regreso",
      enrollmentDeadline: new Date("2026-06-15"),
      tours: {
        create: [
          {
            dayNumber: 2,
            name: "Chichén Itzá",
            description: "Visita a la maravilla del mundo maya",
            included: true,
          },
          {
            dayNumber: 3,
            name: "Isla Mujeres Snorkel",
            description: "Snorkel en arrecifes de coral",
            included: true,
          },
          {
            dayNumber: 5,
            name: "Xcaret Park",
            description: "Parque eco-arqueológico",
            included: false,
            extraCost: 89000,
          },
        ],
      },
    },
  });
  console.log("✅ Viaje creado:", trip1.name);

  const trip2 = await prisma.trip.create({
    data: {
      name: "Roatán Fin de Semana",
      destination: "Roatán",
      country: "Honduras",
      type: "NATIONAL",
      departureDate: new Date("2026-05-01"),
      returnDate: new Date("2026-05-03"),
      hotel: "Infinity Bay Resort",
      hotelStars: 4,
      meals: ["BREAKFAST"],
      includesTours: false,
      pricePerPerson: 450000,
      maxCapacity: 20,
      status: "OPEN",
      description:
        "Escapada de fin de semana a la hermosa Isla de Roatán. Incluye hotel 4 estrellas con desayuno y traslados.",
      itinerary:
        "Día 1: Llegada a Roatán - Traslado al hotel\nDía 2: Día libre en la playa\nDía 3: Check-out y regreso",
      enrollmentDeadline: new Date("2026-04-15"),
    },
  });
  console.log("✅ Viaje creado:", trip2.name);

  const trip3 = await prisma.trip.create({
    data: {
      name: "San Andrés Colombia 2026",
      destination: "San Andrés",
      country: "Colombia",
      type: "INTERNATIONAL",
      departureDate: new Date("2026-09-10"),
      returnDate: new Date("2026-09-15"),
      hotel: "Decameron Aquarium",
      hotelStars: 4,
      meals: ["BREAKFAST", "LUNCH", "DINNER", "SNACK", "DRINKS"],
      includesTours: true,
      pricePerPerson: 1200000,
      maxCapacity: 25,
      status: "OPEN",
      description:
        "5 noches en el mar de los siete colores. Todo incluido con tours incluidos al Hoyo Soplador y Johnny Cay.",
      itinerary:
        "Día 1: Llegada y bienvenida\nDía 2: Tour vuelta a la isla\nDía 3: Johnny Cay\nDía 4: Acuario y día libre\nDía 5: Compras y exploración\nDía 6: Regreso",
      enrollmentDeadline: new Date("2026-08-01"),
      tours: {
        create: [
          {
            dayNumber: 2,
            name: "Vuelta a la Isla",
            description: "Tour completo por toda la isla en chiva",
            included: true,
          },
          {
            dayNumber: 3,
            name: "Johnny Cay",
            description: "Isla paradisíaca con playa cristalina",
            included: true,
          },
        ],
      },
    },
  });
  console.log("✅ Viaje creado:", trip3.name);

  // ─── Crear reservación de ejemplo ────────────────
  const client = await prisma.client.findFirst({
    where: { user: { email: "cliente@ejemplo.com" } },
  });

  if (client) {
    const reservation = await prisma.reservation.create({
      data: {
        clientId: client.id,
        tripId: trip2.id,
        agreedPrice: 450000,
        totalPaid: 150000,
        remainingBalance: 300000,
        paymentStatus: "PARTIAL",
        reservationStatus: "CONFIRMED",
        payments: {
          create: [
            {
              amount: 100000,
              method: "TRANSFER",
              reference: "TRANS-2026-001",
              verification: "VERIFIED",
              notes: "Primer abono - transferencia bancaria",
            },
            {
              amount: 50000,
              method: "CASH",
              verification: "VERIFIED",
              notes: "Segundo abono - efectivo",
            },
          ],
        },
      },
    });
    console.log("✅ Reservación creada para:", client.fullName, "→", trip2.name);
    console.log(
      `   Pagado: $150.000 / $450.000 (Resta: $300.000)`
    );
  }

  console.log("\n🎉 ¡Seed completado exitosamente!");
  console.log("─────────────────────────────────────");
  console.log("📧 Admin:   admin@openviajes.com / admin123");
  console.log("📧 Cliente: cliente@ejemplo.com / cliente123");
  console.log("─────────────────────────────────────\n");
}

main()
  .catch((e) => {
    console.error("❌ Error en seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
