import { db } from "@/lib/db";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";

export async function GET() {
  try {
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
            category: "cibo",
            description: "Pranzo di lavoro",
            status: "pending",
          },
          {
            userId: user.id,
            merchant: "Trenitalia",
            amount: 65.0,
            currency: "EUR",
            date: new Date("2024-12-08"),
            category: "trasporti",
            description: "Biglietto treno Roma-Milano",
            status: "approved",
          },
          {
            userId: user.id,
            merchant: "Hotel Centrale",
            amount: 120.0,
            currency: "EUR",
            date: new Date("2024-12-07"),
            category: "alloggio",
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
