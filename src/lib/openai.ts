import { Mistral } from "@mistralai/mistralai";

const mistral = new Mistral({
  apiKey: process.env.MISTRAL_API_KEY,
});

export interface ExtractedReceiptData {
  merchant: string;
  amount: number;
  currency: string;
  date: string;
  category: string;
  items: Array<{
    name: string;
    quantity: number;
    price: number;
  }>;
}

export async function extractReceiptData(
  imageBase64: string
): Promise<ExtractedReceiptData> {
  // Usa l'API OCR dedicata di Mistral ($1/1000 pagine)
  const ocrResponse = await mistral.ocr.process({
    model: "mistral-ocr-latest",
    document: {
      type: "image_url",
      imageUrl: `data:image/jpeg;base64,${imageBase64}`,
    },
  });

  // Estrai il testo OCR
  const ocrText = ocrResponse.pages?.map(page => page.markdown).join("\n") || "";

  console.log("Testo OCR estratto:", ocrText);

  // Ora usa un modello economico per strutturare i dati
  const response = await mistral.chat.complete({
    model: "mistral-small-latest",
    messages: [
      {
        role: "system",
        content: `Sei un assistente che struttura dati da scontrini.
Dato il testo OCR di uno scontrino, restituisci un JSON con:
- merchant: nome del negozio/commerciante
- amount: importo totale (numero)
- currency: valuta (default "EUR")
- date: data in formato YYYY-MM-DD
- category: una tra (cibo, trasporti, alloggio, intrattenimento, ufficio, altro)
- items: array di { name, quantity, price }

Data di oggi: ${new Date().toISOString().split("T")[0]}
Rispondi SOLO con JSON valido.`,
      },
      {
        role: "user",
        content: `Struttura questi dati OCR di uno scontrino:\n\n${ocrText}`,
      },
    ],
  });

  const content = response.choices?.[0]?.message?.content;
  if (!content || typeof content !== "string") {
    throw new Error("Nessuna risposta dall'AI");
  }

  console.log("Risposta strutturata:", content);

  try {
    let jsonContent = content.trim();
    if (jsonContent.startsWith("```json")) {
      jsonContent = jsonContent.slice(7);
    }
    if (jsonContent.startsWith("```")) {
      jsonContent = jsonContent.slice(3);
    }
    if (jsonContent.endsWith("```")) {
      jsonContent = jsonContent.slice(0, -3);
    }
    jsonContent = jsonContent.trim();

    const data = JSON.parse(jsonContent) as ExtractedReceiptData;

    return {
      merchant: data.merchant || "Sconosciuto",
      amount: typeof data.amount === "number" ? data.amount : parseFloat(data.amount) || 0,
      currency: data.currency || "EUR",
      date: data.date || new Date().toISOString().split("T")[0],
      category: data.category || "altro",
      items: Array.isArray(data.items) ? data.items : [],
    };
  } catch (error) {
    console.error("Errore parsing JSON:", error, "Content:", content);
    throw new Error("Errore nel parsing della risposta AI");
  }
}
