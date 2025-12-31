import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const session = await auth();

  if (!session?.user) {
    return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const userId = searchParams.get("userId");

  // Se è admin può vedere tutte le spese o filtrare per utente
  if (session.user.role === "admin") {
    const where = userId ? { userId } : {};
    const expenses = await db.expense.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        category: true,
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(expenses);
  }

  // Utente normale vede solo le proprie spese
  const expenses = await db.expense.findMany({
    where: { userId: session.user.id },
    include: {
      category: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(expenses);
}

export async function POST(req: Request) {
  const session = await auth();

  if (!session?.user) {
    return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
  }

  try {
    const data = await req.json();

    const expense = await db.expense.create({
      data: {
        userId: session.user.id,
        merchant: data.merchant,
        amount: data.amount,
        currency: data.currency || "EUR",
        date: new Date(data.date),
        categoryId: data.category || null,
        description: data.description,
        receiptUrl: data.receiptUrl,
        rawOcrData: data.rawOcrData ? JSON.stringify(data.rawOcrData) : null,
        status: "pending",
      },
      include: {
        category: true,
      },
    });

    return NextResponse.json(expense);
  } catch {
    return NextResponse.json(
      { error: "Errore durante il salvataggio" },
      { status: 500 }
    );
  }
}
