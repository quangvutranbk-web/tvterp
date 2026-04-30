import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

import { AppLayout } from "@/components/layout/AppLayout";
import { Login } from "@/pages/Login";
import { Dashboard } from "@/pages/Dashboard";
import { Machines } from "@/pages/Machines";
import { MachinesRealtime } from "@/pages/MachinesRealtime";
import { Materials } from "@/pages/Materials";
import { Molds } from "@/pages/Molds";
import { Workers } from "@/pages/Workers";
import { CustomerOrders } from "@/pages/CustomerOrders";
import { Products } from "@/pages/Products";
import { ProductionOrders } from "@/pages/ProductionOrders";
import { ProductionPlanning } from "@/pages/ProductionPlanning";
import { Gantt } from "@/pages/Gantt";
import { Inventory } from "@/pages/Inventory";
import { Deliveries } from "@/pages/Deliveries";
import { Receivables } from "@/pages/Receivables";
import { Barcode } from "@/pages/Barcode";
import { Suppliers } from "@/pages/Suppliers";
import { PurchaseOrders } from "@/pages/PurchaseOrders";
import { QualityControl } from "@/pages/QualityControl";
import { Maintenance } from "@/pages/Maintenance";
import { Reports } from "@/pages/Reports";
import { ISOForms } from "@/pages/ISOForms";
import { ISOFormValidation } from "@/pages/ISOFormValidation";
import { ISOValidateSearch } from "@/pages/ISOValidateSearch";
import { LabelPrinting } from "@/pages/LabelPrinting";
import { LabelTemplates } from "@/pages/LabelTemplates";
import { LabelScan } from "@/pages/LabelScan";
import { MRPPlanning } from "@/pages/MRPPlanning";
import { Recycling } from "@/pages/Recycling";
import { MaterialReceiving } from "@/pages/MaterialReceiving";
import { MachineLoanManagement } from "@/pages/MachineLoanManagement";
import { CostConfig } from "@/pages/CostConfig";
import { ProfitLossPage } from "@/pages/ProfitLossPage";
import { UsersManagement } from "@/pages/UsersManagement";
import { RolePermissions } from "@/pages/RolePermissions";
import { HRDepartments } from "@/pages/HRDepartments";
import { HRPositions } from "@/pages/HRPositions";
import { HREmployees } from "@/pages/HREmployees";
import { TaskAssignments } from "@/pages/TaskAssignments";
import { AuditLog } from "@/pages/AuditLog";
import { CycleTimeMaster } from "@/pages/CycleTimeMaster";
import { CapaPlanning } from "@/pages/CapaPlanning";
import { ProductionInstruction } from "@/pages/ProductionInstruction";
import { MixingInstruction } from "@/pages/MixingInstruction";
import { ScrapMaterials } from "@/pages/ScrapMaterials";
import ProductivityManagement from "@/pages/ProductivityManagement";
import DowntimeManagement from "@/pages/DowntimeManagement";
import EquipmentAssets from "@/pages/EquipmentAssets";
import MaterialLotWMS from "@/pages/MaterialLotWMS";
import MachineKpi from "@/pages/MachineKpi";
import PlanMonitoring from "@/pages/PlanMonitoring";
import WorkerSkills from "@/pages/WorkerSkills";
import QcInspection from "@/pages/QcInspection";
import NgManagement from "@/pages/NgManagement";
import NgDashboard from "@/pages/NgDashboard";
import Countermeasures from "@/pages/Countermeasures";
import QualityDashboard from "@/pages/QualityDashboard";
import ReturnExchange from "@/pages/ReturnExchange";
import CustomerComplaints from "@/pages/CustomerComplaints";
import NonConformingProducts from "@/pages/NonConformingProducts";
import QualityCapa from "@/pages/QualityCapa";
import Traceability from "@/pages/Traceability";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Switch>
            <Route path="/login" component={Login} />
            <Route path="/iso-forms/validate/:formCode" component={ISOFormValidation} />
            <Route>
              <AppLayout>
                <Switch>
                  <Route path="/" component={Dashboard} />
                  <Route path="/customer-orders" component={CustomerOrders} />
                  <Route path="/suppliers" component={Suppliers} />
                  <Route path="/purchase-orders" component={PurchaseOrders} />
                  <Route path="/products" component={Products} />
                  <Route path="/materials" component={Materials} />
                  <Route path="/machines" component={Machines} />
                  <Route path="/machines/realtime" component={MachinesRealtime} />
                  <Route path="/molds" component={Molds} />
                  <Route path="/production-orders" component={ProductionOrders} />
                  <Route path="/production-planning" component={ProductionPlanning} />
                  <Route path="/gantt" component={Gantt} />
                  <Route path="/quality-control" component={QualityControl} />
                  <Route path="/maintenance" component={Maintenance} />
                  <Route path="/workers" component={Workers} />
                  <Route path="/inventory" component={Inventory} />
                  <Route path="/deliveries" component={Deliveries} />
                  <Route path="/receivables" component={Receivables} />
                  <Route path="/barcode" component={Barcode} />
                  <Route path="/iso-forms" component={ISOForms} />
                  <Route path="/iso-validate-search" component={ISOValidateSearch} />
                  <Route path="/label-printing" component={LabelPrinting} />
                  <Route path="/label-templates" component={LabelTemplates} />
                  <Route path="/label-scan" component={LabelScan} />
                  <Route path="/material-receiving" component={MaterialReceiving} />
                  <Route path="/mrp-planning" component={MRPPlanning} />
                  <Route path="/recycling" component={Recycling} />
                  <Route path="/machine-loans" component={MachineLoanManagement} />
                  <Route path="/cost-config" component={CostConfig} />
                  <Route path="/profit-loss" component={ProfitLossPage} />
                  <Route path="/reports" component={Reports} />
                  <Route path="/users" component={UsersManagement} />
                  <Route path="/roles" component={RolePermissions} />
                  <Route path="/hr/departments" component={HRDepartments} />
                  <Route path="/hr/positions" component={HRPositions} />
                  <Route path="/hr/employees" component={HREmployees} />
                  <Route path="/hr/task-assignments" component={TaskAssignments} />
                  <Route path="/audit-log" component={AuditLog} />
                  <Route path="/cycle-time-master" component={CycleTimeMaster} />
                  <Route path="/capa-planning" component={CapaPlanning} />
                  <Route path="/production-instructions" component={ProductionInstruction} />
                  <Route path="/mixing-instructions" component={MixingInstruction} />
                  <Route path="/scrap-materials" component={ScrapMaterials} />
                  <Route path="/productivity" component={ProductivityManagement} />
                  <Route path="/downtime" component={DowntimeManagement} />
                  <Route path="/equipment-assets" component={EquipmentAssets} />
                  <Route path="/material-lot-wms" component={MaterialLotWMS} />
                  <Route path="/machine-kpi" component={MachineKpi} />
                  <Route path="/plan-monitoring" component={PlanMonitoring} />
                  <Route path="/worker-skills" component={WorkerSkills} />
                  <Route path="/qc-inspection" component={QcInspection} />
                  <Route path="/ng-management" component={NgManagement} />
                  <Route path="/ng-dashboard" component={NgDashboard} />
                  <Route path="/countermeasures" component={Countermeasures} />
                  <Route path="/quality-dashboard" component={QualityDashboard} />
                  <Route path="/customer-complaints" component={CustomerComplaints} />
                  <Route path="/non-conforming-products" component={NonConformingProducts} />
                  <Route path="/quality-capa" component={QualityCapa} />
                  <Route path="/traceability" component={Traceability} />
                  <Route path="/return-exchange" component={ReturnExchange} />
                  <Route component={NotFound} />
                </Switch>
              </AppLayout>
            </Route>
          </Switch>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
