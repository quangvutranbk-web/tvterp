import {
  useListMaterialTypes, useCreateMaterialType, useUpdateMaterialType, useDeleteMaterialType,
  getListMaterialTypesQueryKey,
} from "@workspace/api-client-react";
import { MasterCatalogTable } from "@/components/MasterCatalogTable";
import { FlaskConical } from "lucide-react";

export function MasterMaterialTypes() {
  const { data, isLoading } = useListMaterialTypes();
  const createMut = useCreateMaterialType();
  const updateMut = useUpdateMaterialType();
  const deleteMut = useDeleteMaterialType();

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2 mb-4">
        <FlaskConical className="h-5 w-5 text-muted-foreground" />
        <span className="text-sm text-muted-foreground">Dữ liệu gốc / Loại vật liệu</span>
      </div>
      <MasterCatalogTable
        title="Loại Vật Liệu (Nhựa)"
        entityName="loại vật liệu"
        items={data}
        isLoading={isLoading}
        queryKey={getListMaterialTypesQueryKey()}
        onCreate={async (d) => { await createMut.mutateAsync({ data: d as any }); }}
        onUpdate={async (id, d) => { await updateMut.mutateAsync({ id, data: d as any }); }}
        onDelete={async (id) => { await deleteMut.mutateAsync({ id }); }}
      />
    </div>
  );
}
