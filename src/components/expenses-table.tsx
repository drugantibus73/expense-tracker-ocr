"use client";

import { useState, useEffect } from "react";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MoreHorizontal, Eye, Trash2, CheckCircle, XCircle, Pencil } from "lucide-react";
import Image from "next/image";
import { toast } from "sonner";

interface Category {
  id: string;
  value: string;
  label: string;
  color: string | null;
}

interface Expense {
  id: string;
  merchant: string;
  amount: number;
  currency: string;
  date: string;
  category: Category | null;
  categoryId: string | null;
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

interface EditFormData {
  merchant: string;
  amount: number;
  date: string;
  categoryId: string;
  description: string;
}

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
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [saving, setSaving] = useState(false);
  const [editForm, setEditForm] = useState<EditFormData>({
    merchant: "",
    amount: 0,
    date: "",
    categoryId: "",
    description: "",
  });

  // Carica categorie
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

  const handleStatusChange = async (id: string, status: string) => {
    setLoading(id);
    try {
      const res = await fetch(`/api/expenses/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        toast.success(status === "approved" ? "Spesa approvata" : "Spesa rifiutata");
        onRefresh?.();
      } else {
        toast.error("Errore nell'aggiornamento");
      }
    } catch (error) {
      console.error("Errore:", error);
      toast.error("Errore nell'aggiornamento");
    } finally {
      setLoading(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Sei sicuro di voler eliminare questa spesa?")) return;

    setLoading(id);
    try {
      const res = await fetch(`/api/expenses/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        toast.success("Spesa eliminata");
        onRefresh?.();
      } else {
        const error = await res.json();
        toast.error(error.error || "Errore nell'eliminazione");
      }
    } catch (error) {
      console.error("Errore:", error);
      toast.error("Errore nell'eliminazione");
    } finally {
      setLoading(null);
    }
  };

  const openEditDialog = (expense: Expense) => {
    setEditingExpense(expense);
    setEditForm({
      merchant: expense.merchant,
      amount: expense.amount,
      date: expense.date.split("T")[0],
      categoryId: expense.categoryId || "",
      description: expense.description || "",
    });
    setEditDialogOpen(true);
  };

  const handleEditSave = async () => {
    if (!editingExpense) return;

    setSaving(true);
    try {
      const res = await fetch(`/api/expenses/${editingExpense.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          merchant: editForm.merchant,
          amount: editForm.amount,
          date: editForm.date,
          categoryId: editForm.categoryId || null,
          description: editForm.description || null,
        }),
      });

      if (res.ok) {
        toast.success("Spesa modificata con successo");
        setEditDialogOpen(false);
        setEditingExpense(null);
        onRefresh?.();
      } else {
        const error = await res.json();
        toast.error(error.error || "Errore nella modifica");
      }
    } catch (error) {
      console.error("Errore:", error);
      toast.error("Errore nella modifica");
    } finally {
      setSaving(false);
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
                  {expense.category ? (
                    <span className="flex items-center gap-2">
                      {expense.category.color && (
                        <span
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: expense.category.color }}
                        />
                      )}
                      {expense.category.label}
                    </span>
                  ) : (
                    "-"
                  )}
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
                      {expense.status === "pending" && (
                        <DropdownMenuItem onClick={() => openEditDialog(expense)}>
                          <Pencil className="h-4 w-4 mr-2" />
                          Modifica
                        </DropdownMenuItem>
                      )}
                      {isAdmin && expense.status === "pending" && (
                        <>
                          <DropdownMenuSeparator />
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
                      <DropdownMenuSeparator />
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

      {/* Dialog per modificare la spesa */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Modifica Spesa</DialogTitle>
            <DialogDescription>
              Modifica i dettagli della nota spese. Le modifiche sono possibili solo per spese in attesa.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-merchant">Commerciante</Label>
              <Input
                id="edit-merchant"
                value={editForm.merchant}
                onChange={(e) =>
                  setEditForm({ ...editForm, merchant: e.target.value })
                }
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-amount">Importo</Label>
                <Input
                  id="edit-amount"
                  type="number"
                  step="0.01"
                  value={editForm.amount}
                  onChange={(e) =>
                    setEditForm({ ...editForm, amount: parseFloat(e.target.value) || 0 })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-date">Data</Label>
                <Input
                  id="edit-date"
                  type="date"
                  value={editForm.date}
                  onChange={(e) =>
                    setEditForm({ ...editForm, date: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-category">Categoria</Label>
              <Select
                value={editForm.categoryId}
                onValueChange={(value) =>
                  setEditForm({ ...editForm, categoryId: value })
                }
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

            <div className="space-y-2">
              <Label htmlFor="edit-description">Descrizione (opzionale)</Label>
              <Input
                id="edit-description"
                value={editForm.description}
                onChange={(e) =>
                  setEditForm({ ...editForm, description: e.target.value })
                }
                placeholder="Aggiungi una descrizione..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditDialogOpen(false)}
              disabled={saving}
            >
              Annulla
            </Button>
            <Button onClick={handleEditSave} disabled={saving}>
              {saving ? "Salvataggio..." : "Salva Modifiche"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
