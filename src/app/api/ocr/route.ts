import { auth } from "@/lib/auth";
import { extractReceiptData } from "@/lib/openai";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const session = await auth();

  if (!session?.user) {
    return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
  }

  try {
    const { image } = await req.json();

    if (!image) {
      return NextResponse.json(
        { error: "Immagine richiesta" },
        { status: 400 }
      );
    }

    // Rimuovi il prefisso data:image/...;base64, se presente
    const base64Image = image.replace(/^data:image\/\w+;base64,/, "");

    const extractedData = await extractReceiptData(base64Image);

    return NextResponse.json(extractedData);
  } catch (error) {
    console.error("Errore OCR:", error);
    return NextResponse.json(
      { error: "Errore durante l'analisi dello scontrino" },
      { status: 500 }
    );
  }
}
