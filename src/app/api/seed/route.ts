import { db } from "@/lib/db";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";

const DEFAULT_CATEGORIES = [
  { value: "cibo", label: "Cibo & Bevande", color: "#22c55e", icon: "utensils", order: 0 },
  { value: "trasporti", label: "Trasporti", color: "#3b82f6", icon: "car", order: 1 },
  { value: "alloggio", label: "Alloggio", color: "#a855f7", icon: "bed", order: 2 },
  { value: "intrattenimento", label: "Intrattenimento", color: "#f97316", icon: "film", order: 3 },
  { value: "ufficio", label: "Materiale Ufficio", color: "#6b7280", icon: "briefcase", order: 4 },
  { value: "altro", label: "Altro", color: "#78716c", icon: "tag", order: 5 },
];

export async function GET() {
  try {
    // Crea categorie di default
    const categories: Record<string, string> = {};
    for (const cat of DEFAULT_CATEGORIES) {
      const category = await db.category.upsert({
        where: { value: cat.value },
        update: {},
        create: cat,
      });
      categories[cat.value] = category.id;
    }

    // Crea utente admin
    const adminPassword = await bcrypt.hash("admin123", 10);

    const admin = await db.user.upsert({
      where: { email: "admin@example.com" },
      update: {},
      create: {
        email: "admin@example.com",
        name: "Admin",
        password: adminPassword,
        role: "admin",
      },
    });

    // Crea utente di test
    const userPassword = await bcrypt.hash("user123", 10);

    const user = await db.user.upsert({
      where: { email: "user@example.com" },
      update: {},
      create: {
        email: "user@example.com",
        name: "Mario Rossi",
        password: userPassword,
        role: "user",
      },
    });

    // Verifica se ci sono già spese per l'utente
    const existingExpenses = await db.expense.count({
      where: { userId: user.id },
    });

    if (existingExpenses === 0) {
      // Crea alcune spese di esempio per l'utente
      await db.expense.createMany({
        data: [
          {
            userId: user.id,
            merchant: "Ristorante Da Mario",
            amount: 45.5,
            currency: "EUR",
            date: new Date("2024-12-10"),
            categoryId: categories["cibo"],
            description: "Pranzo di lavoro",
            status: "pending",
          },
          {
            userId: user.id,
            merchant: "Trenitalia",
            amount: 65.0,
            currency: "EUR",
            date: new Date("2024-12-08"),
            categoryId: categories["trasporti"],
            description: "Biglietto treno Roma-Milano",
            status: "approved",
          },
          {
            userId: user.id,
            merchant: "Hotel Centrale",
            amount: 120.0,
            currency: "EUR",
            date: new Date("2024-12-07"),
            categoryId: categories["alloggio"],
            description: "Pernottamento trasferta",
            status: "pending",
          },
        ],
      });
    }

    return NextResponse.json({
      success: true,
      admin: admin.email,
      user: user.email,
      categories: Object.keys(categories).length,
      message: "Seed completato! Credenziali: admin@example.com/admin123, user@example.com/user123",
    });
  } catch (error) {
    console.error("Seed error:", error);
    return NextResponse.json(
      { error: "Errore durante il seed" },
      { status: 500 }
    );
  }
}
