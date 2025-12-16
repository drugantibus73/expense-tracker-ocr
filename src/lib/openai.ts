import OpenAI from "openai";

export const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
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
  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content: `Sei un assistente specializzato nell'estrazione di dati da scontrini e ricevute.
Analizza l'immagine e restituisci SEMPRE un oggetto JSON valido con i seguenti campi:
- merchant: nome del negozio/commerciante (stringa)
- amount: importo totale (numero decimale)
- currency: valuta (stringa, default "EUR")
- date: data dello scontrino in formato ISO (YYYY-MM-DD)
- category: categoria della spesa (una tra: cibo, trasporti, alloggio, intrattenimento, ufficio, altro)
- items: array di oggetti con { name: stringa, quantity: numero, price: numero }

Se non riesci a leggere un campo, usa un valore ragionevole o "sconosciuto" per le stringhe.
La data di oggi è ${new Date().toISOString().split("T")[0]}, usala se non riesci a leggere la data.`,
      },
      {
        role: "user",
        content: [
          {
            type: "text",
            text: "Estrai i dati da questo scontrino e restituisci un JSON:",
          },
          {
            type: "image_url",
            image_url: {
              url: `data:image/jpeg;base64,${imageBase64}`,
            },
          },
        ],
      },
    ],
    max_tokens: 1000,
  });

  const content = response.choices[0].message.content;
  if (!content) {
    throw new Error("Nessuna risposta dall'AI");
  }

  console.log("Risposta AI:", content);

  try {
    // Rimuovi eventuale markdown code block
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

    // Valida e normalizza i dati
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
