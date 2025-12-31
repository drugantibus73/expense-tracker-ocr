import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";

// GET - Ottieni singola categoria
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const category = await db.category.findUnique({
      where: { id },
    });

    if (!category) {
      return NextResponse.json(
        { error: "Categoria non trovata" },
        { status: 404 }
      );
    }

    return NextResponse.json(category);
  } catch (error) {
    console.error("Errore nel recupero categoria:", error);
    return NextResponse.json(
      { error: "Errore nel recupero della categoria" },
      { status: 500 }
    );
  }
}

// PUT - Modifica categoria (solo admin)
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
    }

    const user = await db.user.findUnique({
      where: { id: session.user.id },
    });

    if (user?.role !== "admin") {
      return NextResponse.json(
        { error: "Solo gli admin possono gestire le categorie" },
        { status: 403 }
      );
    }

    const { id } = await params;
    const data = await request.json();

    // Verifica che la categoria esista
    const existing = await db.category.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Categoria non trovata" },
        { status: 404 }
      );
    }

    // Se sta cambiando il value, verifica che non esista già
    if (data.value && data.value !== existing.value) {
      const duplicate = await db.category.findUnique({
        where: { value: data.value },
      });

      if (duplicate) {
        return NextResponse.json(
          { error: "Una categoria con questo valore esiste già" },
          { status: 400 }
        );
      }
    }

    const category = await db.category.update({
      where: { id },
      data: {
        ...(data.value && { value: data.value.toLowerCase().replace(/\s+/g, "-") }),
        ...(data.label && { label: data.label }),
        ...(data.color !== undefined && { color: data.color || null }),
        ...(data.icon !== undefined && { icon: data.icon || null }),
        ...(data.order !== undefined && { order: data.order }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
      },
    });

    return NextResponse.json(category);
  } catch (error) {
    console.error("Errore nella modifica categoria:", error);
    return NextResponse.json(
      { error: "Errore nella modifica della categoria" },
      { status: 500 }
    );
  }
}

// DELETE - Elimina categoria (solo admin)
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
    }

    const user = await db.user.findUnique({
      where: { id: session.user.id },
    });

    if (user?.role !== "admin") {
      return NextResponse.json(
        { error: "Solo gli admin possono gestire le categorie" },
        { status: 403 }
      );
    }

    const { id } = await params;

    // Verifica che la categoria esista
    const existing = await db.category.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Categoria non trovata" },
        { status: 404 }
      );
    }

    // Elimina la categoria (le spese avranno categoryId = null grazie a onDelete: SetNull)
    await db.category.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Errore nell'eliminazione categoria:", error);
    return NextResponse.json(
      { error: "Errore nell'eliminazione della categoria" },
      { status: 500 }
    );
  }
}
