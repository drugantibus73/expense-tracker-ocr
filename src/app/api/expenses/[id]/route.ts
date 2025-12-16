import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { NextResponse } from "next/server";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  const { id } = await params;

  if (!session?.user) {
    return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
  }

  try {
    const data = await req.json();

    // Verifica che l'utente sia il proprietario o un admin
    const expense = await db.expense.findUnique({
      where: { id },
    });

    if (!expense) {
      return NextResponse.json({ error: "Spesa non trovata" }, { status: 404 });
    }

    if (expense.userId !== session.user.id && session.user.role !== "admin") {
      return NextResponse.json({ error: "Non autorizzato" }, { status: 403 });
    }

    const updatedExpense = await db.expense.update({
      where: { id },
      data: {
        ...(data.merchant && { merchant: data.merchant }),
        ...(data.amount && { amount: data.amount }),
        ...(data.date && { date: new Date(data.date) }),
        ...(data.category && { category: data.category }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.status && { status: data.status }),
      },
    });

    return NextResponse.json(updatedExpense);
  } catch {
    return NextResponse.json(
      { error: "Errore durante l'aggiornamento" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  const { id } = await params;

  if (!session?.user) {
    return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
  }

  try {
    const expense = await db.expense.findUnique({
      where: { id },
    });

    if (!expense) {
      return NextResponse.json({ error: "Spesa non trovata" }, { status: 404 });
    }

    if (expense.userId !== session.user.id && session.user.role !== "admin") {
      return NextResponse.json({ error: "Non autorizzato" }, { status: 403 });
    }

    await db.expense.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "Errore durante l'eliminazione" },
      { status: 500 }
    );
  }
}
