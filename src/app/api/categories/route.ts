import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";

// GET - Lista tutte le categorie
export async function GET() {
  try {
    const categories = await db.category.findMany({
      where: { isActive: true },
      orderBy: { order: "asc" },
    });

    return NextResponse.json(categories);
  } catch (error) {
    console.error("Errore nel recupero categorie:", error);
    return NextResponse.json(
      { error: "Errore nel recupero delle categorie" },
      { status: 500 }
    );
  }
}

// POST - Crea nuova categoria (solo admin)
export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
    }

    // Verifica che l'utente sia admin
    const user = await db.user.findUnique({
      where: { id: session.user.id },
    });

    if (user?.role !== "admin") {
      return NextResponse.json(
        { error: "Solo gli admin possono gestire le categorie" },
        { status: 403 }
      );
    }

    const data = await request.json();

    // Validazione
    if (!data.value || !data.label) {
      return NextResponse.json(
        { error: "Value e label sono obbligatori" },
        { status: 400 }
      );
    }

    // Verifica che il value non esista già
    const existing = await db.category.findUnique({
      where: { value: data.value },
    });

    if (existing) {
      return NextResponse.json(
        { error: "Una categoria con questo valore esiste già" },
        { status: 400 }
      );
    }

    // Trova l'ordine massimo attuale
    const maxOrder = await db.category.aggregate({
      _max: { order: true },
    });

    const category = await db.category.create({
      data: {
        value: data.value.toLowerCase().replace(/\s+/g, "-"),
        label: data.label,
        color: data.color || null,
        icon: data.icon || null,
        order: data.order ?? (maxOrder._max.order ?? -1) + 1,
        isActive: data.isActive ?? true,
      },
    });

    return NextResponse.json(category, { status: 201 });
  } catch (error) {
    console.error("Errore nella creazione categoria:", error);
    return NextResponse.json(
      { error: "Errore nella creazione della categoria" },
      { status: 500 }
    );
  }
}
