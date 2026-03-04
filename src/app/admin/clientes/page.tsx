import { getClients } from "@/actions/clients";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus, Pencil, Eye, Phone } from "lucide-react";
import Link from "next/link";
import { formatCurrency } from "@/lib/utils";
import { ClientSearch } from "@/components/admin/client-search";
import { DeleteClientButton } from "@/components/admin/delete-client-button";

export const dynamic = "force-dynamic";

const paymentBadge: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  PENDING: { label: "Pendiente", variant: "destructive" },
  PARTIAL: { label: "Parcial", variant: "outline" },
  PAID: { label: "Pagado", variant: "default" },
  OVERDUE: { label: "Vencido", variant: "destructive" },
};

interface PageProps {
  searchParams: Promise<{ search?: string }>;
}

export default async function AdminClientesPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const clients = await getClients({ search: params.search });

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Gestión de Clientes</h1>
          <p className="text-slate-500 text-sm">
            {clients.length} cliente{clients.length !== 1 ? "s" : ""} registrado{clients.length !== 1 ? "s" : ""}
          </p>
        </div>
        <Button asChild className="w-full sm:w-auto">
          <Link href="/admin/clientes/nuevo">
            <Plus className="mr-2 h-4 w-4" />
            Nuevo Cliente
          </Link>
        </Button>
      </div>

      <ClientSearch />

      <Card className="border-0 shadow-sm">
        <CardContent className="p-0 overflow-x-auto">
          <Table className="min-w-[700px]">
            <TableHeader>
              <TableRow>
                <TableHead>Cliente</TableHead>
                <TableHead>Teléfono</TableHead>
                <TableHead>Documento</TableHead>
                <TableHead className="text-center">Reservaciones</TableHead>
                <TableHead>Saldo Pendiente</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {clients.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-12 text-center text-slate-400">
                    No se encontraron clientes
                  </TableCell>
                </TableRow>
              ) : (
                clients.map((client) => {
                  const totalBalance = client.reservations.reduce(
                    (sum, r) => sum + Number(r.remainingBalance),
                    0
                  );
                  const hasDebt = totalBalance > 0;

                  return (
                    <TableRow key={client.id}>
                      <TableCell>
                        <p className="font-medium text-slate-900">{client.fullName}</p>
                        {client.notes && (
                          <p className="text-xs text-slate-400 truncate max-w-[200px]">
                            {client.notes}
                          </p>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 text-sm">
                            <Phone className="h-3.5 w-3.5 text-slate-400" />
                            {client.phone}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {client.document}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="secondary">
                          {client._count.reservations}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {hasDebt ? (
                          <span className="font-medium text-red-600">
                            {formatCurrency(totalBalance)}
                          </span>
                        ) : (
                          <span className="text-sm text-slate-400">Sin saldo</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="sm" asChild>
                            <Link href={`/admin/clientes/${client.id}`}>
                              <Eye className="h-4 w-4" />
                            </Link>
                          </Button>
                          <Button variant="ghost" size="sm" asChild>
                            <Link href={`/admin/clientes/${client.id}/editar`}>
                              <Pencil className="h-4 w-4" />
                            </Link>
                          </Button>
                          <DeleteClientButton
                            clientId={client.id}
                            clientName={client.fullName}
                          />
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
