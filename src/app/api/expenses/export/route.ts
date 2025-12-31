import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const session = await auth();

  if (!session?.user) {
    return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const startDate = searchParams.get("startDate");
  const endDate = searchParams.get("endDate");
  const status = searchParams.get("status");
  const userId = searchParams.get("userId");
  const categoryId = searchParams.get("categoryId");

  // Costruisci il filtro
  const where: {
    userId?: string;
    status?: string;
    categoryId?: string;
    date?: { gte?: Date; lte?: Date };
  } = {};

  // Se non è admin, può vedere solo le proprie spese
  if (session.user.role !== "admin") {
    where.userId = session.user.id;
  } else if (userId && userId !== "all") {
    // Admin può filtrare per utente
    where.userId = userId;
  }

  // Filtro per stato
  if (status && status !== "all") {
    where.status = status;
  }

  // Filtro per categoria
  if (categoryId && categoryId !== "all") {
    where.categoryId = categoryId;
  }

  // Filtro per date
  if (startDate || endDate) {
    where.date = {};
    if (startDate) {
      where.date.gte = new Date(startDate);
    }
    if (endDate) {
      // Aggiungi un giorno per includere la data di fine
      const end = new Date(endDate);
      end.setDate(end.getDate() + 1);
      where.date.lte = end;
    }
  }

  try {
    const expenses = await db.expense.findMany({
      where,
      include: {
        category: true,
        user: {
          select: {
            name: true,
            email: true,
          },
        },
      },
      orderBy: { date: "desc" },
    });

    // Genera CSV
    const isAdmin = session.user.role === "admin";

    // Header CSV
    const headers = [
      "Data",
      "Commerciante",
      "Categoria",
      "Importo",
      "Valuta",
      "Stato",
      "Descrizione",
      ...(isAdmin ? ["Utente", "Email"] : []),
    ];

    // Righe CSV
    const rows = expenses.map((expense) => {
      const row = [
        formatDate(expense.date),
        escapeCsvField(expense.merchant),
        expense.category?.label || "",
        expense.amount.toFixed(2),
        expense.currency,
        translateStatus(expense.status),
        escapeCsvField(expense.description || ""),
      ];

      if (isAdmin) {
        row.push(escapeCsvField(expense.user?.name || ""));
        row.push(expense.user?.email || "");
      }

      return row.join(",");
    });

    // Combina header e righe
    const csv = [headers.join(","), ...rows].join("\n");

    // Aggiungi BOM per Excel (UTF-8)
    const bom = "\uFEFF";
    const csvWithBom = bom + csv;

    // Genera nome file con data
    const now = new Date();
    const filename = `spese_${now.toISOString().split("T")[0]}.csv`;

    return new NextResponse(csvWithBom, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error("Errore export:", error);
    return NextResponse.json(
      { error: "Errore durante l'export" },
      { status: 500 }
    );
  }
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("it-IT", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function translateStatus(status: string): string {
  const translations: Record<string, string> = {
    pending: "In attesa",
    approved: "Approvata",
    rejected: "Rifiutata",
  };
  return translations[status] || status;
}

function escapeCsvField(field: string): string {
  // Se il campo contiene virgole, virgolette o newline, va racchiuso tra virgolette
  if (field.includes(",") || field.includes('"') || field.includes("\n")) {
    // Escape delle virgolette raddoppiandole
    return `"${field.replace(/"/g, '""')}"`;
  }
  return field;
}
