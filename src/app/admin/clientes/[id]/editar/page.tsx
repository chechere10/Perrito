import { getClientById } from "@/actions/clients";
import { ClientForm } from "@/components/admin/client-form";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Editar Cliente | OPEN Admin",
};

export default async function EditarClientePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const client = await getClientById(id);

  if (!client) {
    notFound();
  }

  return (
    <div className="p-6">
      <ClientForm
        client={{
          id: client.id,
          fullName: client.fullName,
          document: client.document,
          phone: client.phone,
          address: client.address,
          notes: client.notes,
        }}
      />
    </div>
  );
}
