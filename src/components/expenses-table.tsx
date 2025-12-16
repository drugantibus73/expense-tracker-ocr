"use client";

import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MoreHorizontal, Eye, Trash2, CheckCircle, XCircle } from "lucide-react";
import Image from "next/image";

interface Expense {
  id: string;
  merchant: string;
  amount: number;
  currency: string;
  date: string;
  category: string | null;
  description: string | null;
  receiptUrl: string | null;
  status: string;
  createdAt: string;
  user?: {
    id: string;
    name: string | null;
    email: string;
  };
}

interface ExpensesTableProps {
  expenses: Expense[];
  isAdmin?: boolean;
  onRefresh?: () => void;
}

const CATEGORY_LABELS: Record<string, string> = {
  cibo: "Cibo",
  trasporti: "Trasporti",
  alloggio: "Alloggio",
  intrattenimento: "Intrattenimento",
  ufficio: "Ufficio",
  altro: "Altro",
};

const STATUS_VARIANTS: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  pending: "secondary",
  approved: "default",
  rejected: "destructive",
};

const STATUS_LABELS: Record<string, string> = {
  pending: "In attesa",
  approved: "Approvata",
  rejected: "Rifiutata",
};

export function ExpensesTable({ expenses, isAdmin, onRefresh }: ExpensesTableProps) {
  const [selectedReceipt, setSelectedReceipt] = useState<string | null>(null);
  const [loading, setLoading] = useState<string | null>(null);

  const handleStatusChange = async (id: string, status: string) => {
    setLoading(id);
    try {
      await fetch(`/api/expenses/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      onRefresh?.();
    } catch (error) {
      console.error("Errore:", error);
    } finally {
      setLoading(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Sei sicuro di voler eliminare questa spesa?")) return;

    setLoading(id);
    try {
      await fetch(`/api/expenses/${id}`, {
        method: "DELETE",
      });
      onRefresh?.();
    } catch (error) {
      console.error("Errore:", error);
    } finally {
      setLoading(null);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("it-IT", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  const formatAmount = (amount: number, currency: string) => {
    return new Intl.NumberFormat("it-IT", {
      style: "currency",
      currency: currency,
    }).format(amount);
  };

  if (expenses.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        Nessuna spesa trovata
      </div>
    );
  }

  return (
    <>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              {isAdmin && <TableHead>Utente</TableHead>}
              <TableHead>Data</TableHead>
              <TableHead>Commerciante</TableHead>
              <TableHead>Categoria</TableHead>
              <TableHead className="text-right">Importo</TableHead>
              <TableHead>Stato</TableHead>
              <TableHead className="w-[70px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {expenses.map((expense) => (
              <TableRow key={expense.id}>
                {isAdmin && (
                  <TableCell>
                    <div>
                      <p className="font-medium">{expense.user?.name || "N/A"}</p>
                      <p className="text-xs text-muted-foreground">
                        {expense.user?.email}
                      </p>
                    </div>
                  </TableCell>
                )}
                <TableCell>{formatDate(expense.date)}</TableCell>
                <TableCell className="font-medium">{expense.merchant}</TableCell>
                <TableCell>
                  {expense.category
                    ? CATEGORY_LABELS[expense.category] || expense.category
                    : "-"}
                </TableCell>
                <TableCell className="text-right font-medium">
                  {formatAmount(expense.amount, expense.currency)}
                </TableCell>
                <TableCell>
                  <Badge variant={STATUS_VARIANTS[expense.status]}>
                    {STATUS_LABELS[expense.status] || expense.status}
                  </Badge>
                </TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={loading === expense.id}
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {expense.receiptUrl && (
                        <DropdownMenuItem
                          onClick={() => setSelectedReceipt(expense.receiptUrl)}
                        >
                          <Eye className="h-4 w-4 mr-2" />
                          Vedi Scontrino
                        </DropdownMenuItem>
                      )}
                      {isAdmin && expense.status === "pending" && (
                        <>
                          <DropdownMenuItem
                            onClick={() =>
                              handleStatusChange(expense.id, "approved")
                            }
                          >
                            <CheckCircle className="h-4 w-4 mr-2" />
                            Approva
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() =>
                              handleStatusChange(expense.id, "rejected")
                            }
                          >
                            <XCircle className="h-4 w-4 mr-2" />
                            Rifiuta
                          </DropdownMenuItem>
                        </>
                      )}
                      <DropdownMenuItem
                        onClick={() => handleDelete(expense.id)}
                        className="text-destructive"
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Elimina
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Dialog per visualizzare lo scontrino */}
      <Dialog open={!!selectedReceipt} onOpenChange={() => setSelectedReceipt(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Scontrino</DialogTitle>
          </DialogHeader>
          {selectedReceipt && (
            <div className="relative aspect-[3/4] w-full">
              <Image
                src={selectedReceipt}
                alt="Scontrino"
                fill
                className="object-contain rounded-md"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
