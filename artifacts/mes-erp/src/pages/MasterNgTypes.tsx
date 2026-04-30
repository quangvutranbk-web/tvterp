import {
  useListNgDefectTypes, useCreateNgDefectType, useUpdateNgDefectType, useDeleteNgDefectType,
  getListNgDefectTypesQueryKey,
} from "@workspace/api-client-react";
import { MasterCatalogTable } from "@/components/MasterCatalogTable";
import { AlertTriangle } from "lucide-react";

export function MasterNgTypes() {
  const { data, isLoading } = useListNgDefectTypes();
  const createMut = useCreateNgDefectType();
  const updateMut = useUpdateNgDefectType();
  const deleteMut = useDeleteNgDefectType();

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2 mb-4">
        <AlertTriangle className="h-5 w-5 text-muted-foreground" />
        <span className="text-sm text-muted-foreground">Dữ liệu gốc / Loại lỗi NG</span>
      </div>
      <MasterCatalogTable
        title="Loại Lỗi NG"
        entityName="loại lỗi NG"
        items={data}
        isLoading={isLoading}
        hasCategory
        categoryLabel="Nhóm lỗi"
        queryKey={getListNgDefectTypesQueryKey()}
        onCreate={async (d) => { await createMut.mutateAsync({ data: d as any }); }}
        onUpdate={async (id, d) => { await updateMut.mutateAsync({ id, data: d as any }); }}
        onDelete={async (id) => { await deleteMut.mutateAsync({ id }); }}
      />
    </div>
  );
}
