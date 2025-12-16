import { ReceiptUpload } from "@/components/receipt-upload";

export default function UploadPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Carica Scontrino</h1>
        <p className="text-muted-foreground">
          Carica un&apos;immagine dello scontrino e l&apos;AI estrarrà automaticamente i dati
        </p>
      </div>

      <ReceiptUpload />
    </div>
  );
}
