"use client";

import { useState, useCallback, useEffect } from "react";
import { useDropzone } from "react-dropzone";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Upload, Loader2, Check, X, ImageIcon } from "lucide-react";
import Image from "next/image";

interface ExtractedData {
  merchant: string;
  amount: number;
  currency: string;
  date: string;
  category: string;
  items?: Array<{
    name: string;
    quantity: number;
    price: number;
  }>;
}

interface Category {
  id: string;
  value: string;
  label: string;
  color: string | null;
}

export function ReceiptUpload() {
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [extractedData, setExtractedData] = useState<ExtractedData | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await fetch("/api/categories");
        if (res.ok) {
          const data = await res.json();
          setCategories(data);
        }
      } catch (err) {
        console.error("Errore caricamento categorie:", err);
      }
    };
    fetchCategories();
  }, []);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    setError(null);
    setExtractedData(null);
    setSaved(false);

    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result as string;
      setImage(base64);

      // Invia all'OCR
      setLoading(true);
      try {
        const res = await fetch("/api/ocr", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ image: base64 }),
        });

        if (!res.ok) {
          throw new Error("Errore nell'analisi dello scontrino");
        }

        const data = await res.json();
        setExtractedData(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Errore sconosciuto");
      } finally {
        setLoading(false);
      }
    };
    reader.readAsDataURL(file);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "image/*": [".jpeg", ".jpg", ".png", ".webp"],
    },
    maxFiles: 1,
  });

  const handleSave = async () => {
    if (!extractedData) return;

    setSaving(true);
    setError(null);

    try {
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...extractedData,
          receiptUrl: image,
          rawOcrData: extractedData,
        }),
      });

      if (!res.ok) {
        throw new Error("Errore nel salvataggio");
      }

      setSaved(true);
      // Reset dopo qualche secondo
      setTimeout(() => {
        setImage(null);
        setExtractedData(null);
        setSaved(false);
      }, 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Errore nel salvataggio");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setImage(null);
    setExtractedData(null);
    setError(null);
    setSaved(false);
  };

  const updateField = (field: keyof ExtractedData, value: string | number) => {
    if (extractedData) {
      setExtractedData({ ...extractedData, [field]: value });
    }
  };

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {/* Upload Area */}
      <Card>
        <CardHeader>
          <CardTitle>Carica Scontrino</CardTitle>
          <CardDescription>
            Trascina un&apos;immagine o clicca per selezionare
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!image ? (
            <div
              {...getRootProps()}
              className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
                isDragActive
                  ? "border-primary bg-primary/5"
                  : "border-muted-foreground/25 hover:border-primary"
              }`}
            >
              <input {...getInputProps()} />
              <Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">
                {isDragActive
                  ? "Rilascia l'immagine qui..."
                  : "Trascina uno scontrino o clicca per selezionare"}
              </p>
              <p className="text-xs text-muted-foreground mt-2">
                Formati supportati: JPG, PNG, WEBP
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="relative aspect-[3/4] w-full max-w-xs mx-auto rounded-lg overflow-hidden border">
                <Image
                  src={image}
                  alt="Scontrino caricato"
                  fill
                  className="object-contain"
                />
              </div>
              <Button
                variant="outline"
                onClick={handleReset}
                className="w-full"
              >
                <X className="h-4 w-4 mr-2" />
                Rimuovi e carica altro
              </Button>
            </div>
          )}

          {loading && (
            <div className="flex items-center justify-center gap-2 mt-4 text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Analisi in corso con AI...
            </div>
          )}

          {error && (
            <div className="mt-4 p-3 bg-destructive/10 text-destructive text-sm rounded-md">
              {error}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Extracted Data Form */}
      <Card>
        <CardHeader>
          <CardTitle>Dati Estratti</CardTitle>
          <CardDescription>
            Verifica e modifica i dati prima di salvare
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!extractedData && !loading ? (
            <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
              <ImageIcon className="h-12 w-12 mb-4" />
              <p>Carica uno scontrino per estrarre i dati</p>
            </div>
          ) : loading ? (
            <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
              <Loader2 className="h-12 w-12 mb-4 animate-spin" />
              <p>Analizzando lo scontrino...</p>
            </div>
          ) : extractedData ? (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="merchant">Negozio/Commerciante</Label>
                <Input
                  id="merchant"
                  value={extractedData.merchant}
                  onChange={(e) => updateField("merchant", e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="amount">Importo</Label>
                  <Input
                    id="amount"
                    type="number"
                    step="0.01"
                    value={extractedData.amount}
                    onChange={(e) =>
                      updateField("amount", parseFloat(e.target.value))
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="currency">Valuta</Label>
                  <Input
                    id="currency"
                    value={extractedData.currency}
                    onChange={(e) => updateField("currency", e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="date">Data</Label>
                <Input
                  id="date"
                  type="date"
                  value={extractedData.date}
                  onChange={(e) => updateField("date", e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="category">Categoria</Label>
                <Select
                  value={extractedData.category}
                  onValueChange={(value) => updateField("category", value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Seleziona categoria" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        <span className="flex items-center gap-2">
                          {cat.color && (
                            <span
                              className="w-3 h-3 rounded-full"
                              style={{ backgroundColor: cat.color }}
                            />
                          )}
                          {cat.label}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {extractedData.items && extractedData.items.length > 0 && (
                <div className="space-y-2">
                  <Label>Articoli</Label>
                  <div className="border rounded-md p-3 space-y-1 text-sm max-h-32 overflow-auto">
                    {extractedData.items.map((item, i) => (
                      <div key={i} className="flex justify-between">
                        <span>
                          {item.quantity}x {item.name}
                        </span>
                        <span className="text-muted-foreground">
                          €{item.price.toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <Button
                onClick={handleSave}
                disabled={saving || saved}
                className="w-full"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Salvataggio...
                  </>
                ) : saved ? (
                  <>
                    <Check className="h-4 w-4 mr-2" />
                    Salvato!
                  </>
                ) : (
                  "Salva Spesa"
                )}
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
