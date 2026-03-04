import { ClientForm } from "@/components/admin/client-form";

export const metadata = {
  title: "Nuevo Cliente | OPEN Admin",
};

export default function NuevoClientePage() {
  return (
    <div className="p-6">
      <ClientForm />
    </div>
  );
}
