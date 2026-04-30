import { lazy, Suspense } from "react";
import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { AppLayout } from "@/components/layout/AppLayout";

const Login = lazy(() => import("@/pages/Login").then((m) => ({ default: m.Login })));
const Dashboard = lazy(() => import("@/pages/Dashboard").then((m) => ({ default: m.Dashboard })));
const Machines = lazy(() => import("@/pages/Machines").then((m) => ({ default: m.Machines })));
const MachinesRealtime = lazy(() => import("@/pages/MachinesRealtime").then((m) => ({ default: m.MachinesRealtime })));
const Materials = lazy(() => import("@/pages/Materials").then((m) => ({ default: m.Materials })));
const Molds = lazy(() => import("@/pages/Molds").then((m) => ({ default: m.Molds })));
const Workers = lazy(() => import("@/pages/Workers").then((m) => ({ default: m.Workers })));
const CustomerOrders = lazy(() => import("@/pages/CustomerOrders").then((m) => ({ default: m.CustomerOrders })));
const Products = lazy(() => import("@/pages/Products").then((m) => ({ default: m.Products })));
const ProductionOrders = lazy(() => import("@/pages/ProductionOrders").then((m) => ({ default: m.ProductionOrders })));
const ProductionPlanning = lazy(() => import("@/pages/ProductionPlanning").then((m) => ({ default: m.ProductionPlanning })));
const Gantt = lazy(() => import("@/pages/Gantt").then((m) => ({ default: m.Gantt })));
const Inventory = lazy(() => import("@/pages/Inventory").then((m) => ({ default: m.Inventory })));
const Deliveries = lazy(() => import("@/pages/Deliveries").then((m) => ({ default: m.Deliveries })));
const Receivables = lazy(() => import("@/pages/Receivables").then((m) => ({ default: m.Receivables })));
const Barcode = lazy(() => import("@/pages/Barcode").then((m) => ({ default: m.Barcode })));
const Suppliers = lazy(() => import("@/pages/Suppliers").then((m) => ({ default: m.Suppliers })));
const PurchaseOrders = lazy(() => import("@/pages/PurchaseOrders").then((m) => ({ default: m.PurchaseOrders })));
const QualityControl = lazy(() => import("@/pages/QualityControl").then((m) => ({ default: m.QualityControl })));
const Maintenance = lazy(() => import("@/pages/Maintenance").then((m) => ({ default: m.Maintenance })));
const Reports = lazy(() => import("@/pages/Reports").then((m) => ({ default: m.Reports })));
const ISOForms = lazy(() => import("@/pages/ISOForms").then((m) => ({ default: m.ISOForms })));
const ISOFormValidation = lazy(() => import("@/pages/ISOFormValidation").then((m) => ({ default: m.ISOFormValidation })));
const ISOValidateSearch = lazy(() => import("@/pages/ISOValidateSearch").then((m) => ({ default: m.ISOValidateSearch })));
const LabelPrinting = lazy(() => import("@/pages/LabelPrinting").then((m) => ({ default: m.LabelPrinting })));
const LabelTemplates = lazy(() => import("@/pages/LabelTemplates").then((m) => ({ default: m.LabelTemplates })));
const LabelScan = lazy(() => import("@/pages/LabelScan").then((m) => ({ default: m.LabelScan })));
const MRPPlanning = lazy(() => import("@/pages/MRPPlanning").then((m) => ({ default: m.MRPPlanning })));
const Recycling = lazy(() => import("@/pages/Recycling").then((m) => ({ default: m.Recycling })));
const MaterialReceiving = lazy(() => import("@/pages/MaterialReceiving").then((m) => ({ default: m.MaterialReceiving })));
const MachineLoanManagement = lazy(() => import("@/pages/MachineLoanManagement").then((m) => ({ default: m.MachineLoanManagement })));
const CostConfig = lazy(() => import("@/pages/CostConfig").then((m) => ({ default: m.CostConfig })));
const ProfitLossPage = lazy(() => import("@/pages/ProfitLossPage").then((m) => ({ default: m.ProfitLossPage })));
const UsersManagement = lazy(() => import("@/pages/UsersManagement").then((m) => ({ default: m.UsersManagement })));
const RolePermissions = lazy(() => import("@/pages/RolePermissions").then((m) => ({ default: m.RolePermissions })));
const HRDepartments = lazy(() => import("@/pages/HRDepartments").then((m) => ({ default: m.HRDepartments })));
const HRPositions = lazy(() => import("@/pages/HRPositions").then((m) => ({ default: m.HRPositions })));
const HREmployees = lazy(() => import("@/pages/HREmployees").then((m) => ({ default: m.HREmployees })));
const TaskAssignments = lazy(() => import("@/pages/TaskAssignments").then((m) => ({ default: m.TaskAssignments })));
const AuditLog = lazy(() => import("@/pages/AuditLog").then((m) => ({ default: m.AuditLog })));
const CycleTimeMaster = lazy(() => import("@/pages/CycleTimeMaster").then((m) => ({ default: m.CycleTimeMaster })));
const CapaPlanning = lazy(() => import("@/pages/CapaPlanning").then((m) => ({ default: m.CapaPlanning })));
const ProductionInstruction = lazy(() => import("@/pages/ProductionInstruction").then((m) => ({ default: m.ProductionInstruction })));
const MixingInstruction = lazy(() => import("@/pages/MixingInstruction").then((m) => ({ default: m.MixingInstruction })));
const ScrapMaterials = lazy(() => import("@/pages/ScrapMaterials").then((m) => ({ default: m.ScrapMaterials })));
const ProductivityManagement = lazy(() => import("@/pages/ProductivityManagement"));
const DowntimeManagement = lazy(() => import("@/pages/DowntimeManagement"));
const EquipmentAssets = lazy(() => import("@/pages/EquipmentAssets"));
const MaterialLotWMS = lazy(() => import("@/pages/MaterialLotWMS"));
const MachineKpi = lazy(() => import("@/pages/MachineKpi"));
const PlanMonitoring = lazy(() => import("@/pages/PlanMonitoring"));
const WorkerSkills = lazy(() => import("@/pages/WorkerSkills"));
const QcInspection = lazy(() => import("@/pages/QcInspection"));
const NgManagement = lazy(() => import("@/pages/NgManagement"));
const NgDashboard = lazy(() => import("@/pages/NgDashboard"));
const Countermeasures = lazy(() => import("@/pages/Countermeasures"));
const QualityDashboard = lazy(() => import("@/pages/QualityDashboard"));
const ReturnExchange = lazy(() => import("@/pages/ReturnExchange"));
const CustomerComplaints = lazy(() => import("@/pages/CustomerComplaints"));
const NonConformingProducts = lazy(() => import("@/pages/NonConformingProducts"));
const QualityCapa = lazy(() => import("@/pages/QualityCapa"));
const Traceability = lazy(() => import("@/pages/Traceability"));
const MasterCompany = lazy(() => import("@/pages/MasterCompany").then((m) => ({ default: m.MasterCompany })));
const MasterUnits = lazy(() => import("@/pages/MasterUnits").then((m) => ({ default: m.MasterUnits })));
const MasterNgTypes = lazy(() => import("@/pages/MasterNgTypes").then((m) => ({ default: m.MasterNgTypes })));
const MasterMaterialTypes = lazy(() => import("@/pages/MasterMaterialTypes").then((m) => ({ default: m.MasterMaterialTypes })));
const MasterProductGroups = lazy(() => import("@/pages/MasterProductGroups").then((m) => ({ default: m.MasterProductGroups })));
const MasterWarehouses = lazy(() => import("@/pages/MasterWarehouses").then((m) => ({ default: m.MasterWarehouses })));
const MasterProductVersions = lazy(() => import("@/pages/MasterProductVersions").then((m) => ({ default: m.MasterProductVersions })));
const MasterPriceHistory = lazy(() => import("@/pages/MasterPriceHistory").then((m) => ({ default: m.MasterPriceHistory })));
const Customers = lazy(() => import("@/pages/Customers").then((m) => ({ default: m.Customers })));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
      staleTime: 30_000,
    },
  },
});

function PageLoader() {
  return (
    <div className="flex h-full items-center justify-center py-20">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Switch>
            <Route path="/login">
              <Suspense fallback={null}>
                <Login />
              </Suspense>
            </Route>
            <Route path="/iso-forms/validate/:formCode">
              <Suspense fallback={<PageLoader />}>
                <ISOFormValidation />
              </Suspense>
            </Route>
            <Route>
              <AppLayout>
                <Suspense fallback={<PageLoader />}>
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
                    <Route path="/customers" component={Customers} />
                    <Route path="/master/company" component={MasterCompany} />
                    <Route path="/master/units" component={MasterUnits} />
                    <Route path="/master/ng-types" component={MasterNgTypes} />
                    <Route path="/master/material-types" component={MasterMaterialTypes} />
                    <Route path="/master/product-groups" component={MasterProductGroups} />
                    <Route path="/master/warehouses" component={MasterWarehouses} />
                    <Route path="/master/product-versions" component={MasterProductVersions} />
                    <Route path="/master/price-history" component={MasterPriceHistory} />
                    <Route component={NotFound} />
                  </Switch>
                </Suspense>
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
