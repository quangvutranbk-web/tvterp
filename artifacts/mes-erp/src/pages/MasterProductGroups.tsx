import {
  useListProductGroups, useCreateProductGroup, useUpdateProductGroup, useDeleteProductGroup,
  getListProductGroupsQueryKey,
} from "@workspace/api-client-react";
import { MasterCatalogTable } from "@/components/MasterCatalogTable";
import { Tag } from "lucide-react";

export function MasterProductGroups() {
  const { data, isLoading } = useListProductGroups();
  const createMut = useCreateProductGroup();
  const updateMut = useUpdateProductGroup();
  const deleteMut = useDeleteProductGroup();

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2 mb-4">
        <Tag className="h-5 w-5 text-muted-foreground" />
        <span className="text-sm text-muted-foreground">Dữ liệu gốc / Nhóm sản phẩm</span>
      </div>
      <MasterCatalogTable
        title="Nhóm Sản Phẩm"
        entityName="nhóm sản phẩm"
        items={data}
        isLoading={isLoading}
        queryKey={getListProductGroupsQueryKey()}
        onCreate={async (d) => { await createMut.mutateAsync({ data: d as any }); }}
        onUpdate={async (id, d) => { await updateMut.mutateAsync({ id, data: d as any }); }}
        onDelete={async (id) => { await deleteMut.mutateAsync({ id }); }}
      />
    </div>
  );
}
