import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET(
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
      include: {
        category: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    if (!expense) {
      return NextResponse.json({ error: "Spesa non trovata" }, { status: 404 });
    }

    // Verifica che l'utente sia il proprietario o un admin
    if (expense.userId !== session.user.id && session.user.role !== "admin") {
      return NextResponse.json({ error: "Non autorizzato" }, { status: 403 });
    }

    return NextResponse.json(expense);
  } catch {
    return NextResponse.json(
      { error: "Errore nel recupero della spesa" },
      { status: 500 }
    );
  }
}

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

    // Se l'utente non è admin, può modificare solo spese in pending
    // e non può cambiare lo status
    if (session.user.role !== "admin") {
      if (expense.status !== "pending") {
        return NextResponse.json(
          { error: "Puoi modificare solo le spese in attesa di approvazione" },
          { status: 403 }
        );
      }
      // Rimuovi status dai dati se l'utente non è admin
      delete data.status;
    }

    const updatedExpense = await db.expense.update({
      where: { id },
      data: {
        ...(data.merchant && { merchant: data.merchant }),
        ...(data.amount !== undefined && { amount: data.amount }),
        ...(data.date && { date: new Date(data.date) }),
        ...(data.categoryId !== undefined && { categoryId: data.categoryId || null }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.status && { status: data.status }),
      },
      include: {
        category: true,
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

    // Se l'utente non è admin, può eliminare solo spese in pending
    if (session.user.role !== "admin" && expense.status !== "pending") {
      return NextResponse.json(
        { error: "Puoi eliminare solo le spese in attesa di approvazione" },
        { status: 403 }
      );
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
