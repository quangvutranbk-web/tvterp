import {
  useListUnits, useCreateUnit, useUpdateUnit, useDeleteUnit,
  getListUnitsQueryKey,
} from "@workspace/api-client-react";
import { MasterCatalogTable } from "@/components/MasterCatalogTable";
import { Ruler } from "lucide-react";

export function MasterUnits() {
  const { data, isLoading } = useListUnits();
  const createMut = useCreateUnit();
  const updateMut = useUpdateUnit();
  const deleteMut = useDeleteUnit();

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2 mb-4">
        <Ruler className="h-5 w-5 text-muted-foreground" />
        <span className="text-sm text-muted-foreground">Dữ liệu gốc / Đơn vị tính</span>
      </div>
      <MasterCatalogTable
        title="Đơn Vị Tính"
        entityName="đơn vị tính"
        items={data}
        isLoading={isLoading}
        queryKey={getListUnitsQueryKey()}
        onCreate={async (d) => { await createMut.mutateAsync({ data: d as any }); }}
        onUpdate={async (id, d) => { await updateMut.mutateAsync({ id, data: d as any }); }}
        onDelete={async (id) => { await deleteMut.mutateAsync({ id }); }}
      />
    </div>
  );
}
