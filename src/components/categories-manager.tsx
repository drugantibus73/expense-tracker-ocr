"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Plus, Pencil, Trash2, GripVertical } from "lucide-react";
import { toast } from "sonner";

interface Category {
  id: string;
  value: string;
  label: string;
  color: string | null;
  icon: string | null;
  order: number;
  isActive: boolean;
}

interface CategoryFormData {
  value: string;
  label: string;
  color: string;
  icon: string;
}

export function CategoriesManager() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [formData, setFormData] = useState<CategoryFormData>({
    value: "",
    label: "",
    color: "#6b7280",
    icon: "",
  });
  const [saving, setSaving] = useState(false);

  const fetchCategories = async () => {
    try {
      const res = await fetch("/api/categories");
      if (res.ok) {
        const data = await res.json();
        setCategories(data);
      }
    } catch (error) {
      console.error("Errore:", error);
      toast.error("Errore nel caricamento delle categorie");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const resetForm = () => {
    setFormData({ value: "", label: "", color: "#6b7280", icon: "" });
    setEditingCategory(null);
  };

  const openCreateDialog = () => {
    resetForm();
    setDialogOpen(true);
  };

  const openEditDialog = (category: Category) => {
    setEditingCategory(category);
    setFormData({
      value: category.value,
      label: category.label,
      color: category.color || "#6b7280",
      icon: category.icon || "",
    });
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (!formData.label.trim()) {
      toast.error("Il nome della categoria è obbligatorio");
      return;
    }

    setSaving(true);
    try {
      const url = editingCategory
        ? `/api/categories/${editingCategory.id}`
        : "/api/categories";
      const method = editingCategory ? "PUT" : "POST";

      const payload = {
        ...formData,
        value: formData.value || formData.label.toLowerCase().replace(/\s+/g, "-"),
      };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        toast.success(
          editingCategory
            ? "Categoria modificata con successo"
            : "Categoria creata con successo"
        );
        setDialogOpen(false);
        resetForm();
        fetchCategories();
      } else {
        const error = await res.json();
        toast.error(error.error || "Errore nel salvataggio");
      }
    } catch (error) {
      console.error("Errore:", error);
      toast.error("Errore nel salvataggio della categoria");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (category: Category) => {
    if (!confirm(`Sei sicuro di voler eliminare la categoria "${category.label}"?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/categories/${category.id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        toast.success("Categoria eliminata");
        fetchCategories();
      } else {
        const error = await res.json();
        toast.error(error.error || "Errore nell'eliminazione");
      }
    } catch (error) {
      console.error("Errore:", error);
      toast.error("Errore nell'eliminazione della categoria");
    }
  };

  const toggleActive = async (category: Category) => {
    try {
      const res = await fetch(`/api/categories/${category.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !category.isActive }),
      });

      if (res.ok) {
        toast.success(
          category.isActive ? "Categoria disattivata" : "Categoria attivata"
        );
        fetchCategories();
      }
    } catch (error) {
      console.error("Errore:", error);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="py-8">
          <p className="text-center text-muted-foreground">Caricamento...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Gestione Categorie</CardTitle>
            <CardDescription>
              Aggiungi, modifica o elimina le categorie di spesa
            </CardDescription>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={openCreateDialog}>
                <Plus className="h-4 w-4 mr-2" />
                Nuova Categoria
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {editingCategory ? "Modifica Categoria" : "Nuova Categoria"}
                </DialogTitle>
                <DialogDescription>
                  {editingCategory
                    ? "Modifica i dettagli della categoria"
                    : "Inserisci i dettagli della nuova categoria"}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="label">Nome *</Label>
                  <Input
                    id="label"
                    placeholder="es. Cibo & Bevande"
                    value={formData.label}
                    onChange={(e) =>
                      setFormData({ ...formData, label: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="value">Valore tecnico</Label>
                  <Input
                    id="value"
                    placeholder="es. cibo (opzionale, generato dal nome)"
                    value={formData.value}
                    onChange={(e) =>
                      setFormData({ ...formData, value: e.target.value })
                    }
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="color">Colore</Label>
                    <div className="flex gap-2">
                      <Input
                        id="color"
                        type="color"
                        className="w-12 h-10 p-1 cursor-pointer"
                        value={formData.color}
                        onChange={(e) =>
                          setFormData({ ...formData, color: e.target.value })
                        }
                      />
                      <Input
                        value={formData.color}
                        onChange={(e) =>
                          setFormData({ ...formData, color: e.target.value })
                        }
                        placeholder="#6b7280"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="icon">Icona</Label>
                    <Input
                      id="icon"
                      placeholder="es. utensils"
                      value={formData.icon}
                      onChange={(e) =>
                        setFormData({ ...formData, icon: e.target.value })
                      }
                    />
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setDialogOpen(false)}
                  disabled={saving}
                >
                  Annulla
                </Button>
                <Button onClick={handleSubmit} disabled={saving}>
                  {saving ? "Salvataggio..." : "Salva"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12"></TableHead>
              <TableHead>Nome</TableHead>
              <TableHead>Valore</TableHead>
              <TableHead>Colore</TableHead>
              <TableHead>Attiva</TableHead>
              <TableHead className="text-right">Azioni</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {categories.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8">
                  <p className="text-muted-foreground">
                    Nessuna categoria presente. Creane una nuova!
                  </p>
                </TableCell>
              </TableRow>
            ) : (
              categories.map((category) => (
                <TableRow key={category.id}>
                  <TableCell>
                    <GripVertical className="h-4 w-4 text-muted-foreground" />
                  </TableCell>
                  <TableCell className="font-medium">{category.label}</TableCell>
                  <TableCell>
                    <code className="text-sm bg-muted px-2 py-1 rounded">
                      {category.value}
                    </code>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div
                        className="w-6 h-6 rounded-full border"
                        style={{ backgroundColor: category.color || "#6b7280" }}
                      />
                      <span className="text-sm text-muted-foreground">
                        {category.color || "-"}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Switch
                      checked={category.isActive}
                      onCheckedChange={() => toggleActive(category)}
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openEditDialog(category)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(category)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
