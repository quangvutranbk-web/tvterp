# Replit Project Summary

## Overview

This project is a pnpm workspace monorepo designed to develop a comprehensive Vietnamese-language Manufacturing Execution System (MES) and Enterprise Resource Planning (ERP) application. It targets plastic injection molding factories, providing functionalities across CRM, Sales, Purchasing, Inventory, Production, Quality Control, Maintenance, Logistics, Finance, HR, and System Administration. The application aims to streamline factory operations, improve efficiency, and provide deep insights into production processes and business performance through real-time monitoring, detailed reporting, and cost analysis.

Key capabilities include:
- Full customer order and purchase order management.
- Detailed material and product inventory with dual-code support.
- Real-time machine monitoring, production planning (Kanban, Gantt), and execution management.
- Advanced quality control with defect logging.
- Comprehensive HR and employee management.
- Robust system administration with user roles, permissions, and audit logging.
- Financial tracking, cost analysis, and profit & loss reporting.
- ISO form management with version control and QR validation.
- Smart label printing with QR codes and customizable templates.
- Material Requirements Planning (MRP) for shortage prediction.
- Waste and recycling management.
- Equipment asset tracking with QR codes and maintenance scheduling.
- Material Lot tracking with FIFO-based Warehouse Management System (WMS).
- **Advanced MES Modules**: Machine KPI/OEE dashboard, Production Plan Delay Monitoring with overtime alerts, Worker Skill Matrix with QC training records, QC Line Inspection (2-hour schedule), NG Management with countermeasure suggestions, NG Reduction Dashboard (Recharts charts), and Countermeasure Knowledge Base.
- **Quality Management Modules**: Customer Complaint Management (8D workflow), Non-Conforming Product (NCP) tracking with delivery block/release, CAPA/8D Report management, Traceability search across all tables, and Quality Dashboard with KPI cards and charts.
- **Master Data Management Module (Dữ liệu gốc)**: New sidebar group with 8 dedicated pages for managing foundational reference data: **Thông tin công ty** (single-record company info form with bank, contact, and legal details), **Đơn vị tính** (units of measurement CRUD), **Loại lỗi NG** (NG defect type catalog with category), **Loại vật liệu** (plastic material type catalog), **Nhóm sản phẩm** (product group catalog), **Kho hàng** (warehouse master with type classification), **Phiên bản sản phẩm** (product version control with per-product history, pricing, and status workflow), **Biến động giá KH** (customer price history with trend indicators and apply-scope rules). New `/customers` page for customer master CRUD. New DB tables: `company_info`, `units`, `ng_defect_types`, `material_types`, `product_groups`, `warehouses`, `product_versions`, `customer_price_history`. Added `is_active` boolean to `customers`, `suppliers`, `products`, `materials`, `workers`. Reusable `MasterCatalogTable` shared component for simple catalog pages. Pre-seeded with realistic Vietnamese plastic factory data (9 units, 10 NG types, 10 material types, 6 product groups, 4 warehouses).
- **Return/Exchange Management (Đổi Trả Hàng)**: Full CRUD for return/exchange records with reason classification (NG, Giao thiếu, Giao sai hàng, Đổi hàng), 8-stage status workflow, auto-creation of scrap records when NG returns move to "Đã nhập phế", replacement delivery tracking, dashboard KPIs, and print delivery note modal with QR code (mẫu Thiên Việt Thanh). Customer system flag for dual delivery note template types. Sidebar entry under "Đổi trả hàng" group.
- **Production Orders (Restructured)**: Merged "Lệnh sản xuất" and "Chỉ thị sản xuất" into a single unified module at `/production-orders`. Removed "Chỉ thị sản xuất" and "Chỉ thị trộn liệu" from the sidebar. Clicking a production order row opens a Sheet with 9 sub-tabs: **Thông tin** (edit form + status workflow buttons: draft→released→running↔paused→completed/cancelled; release requires approvedBy name), **BOM khóa** (locked BOM snapshot table), **CT khóa** (locked cycle time), **Trộn liệu** (mixing instructions CRUD, linked to this order via `productionOrderId`), **Cấp liệu** (material feedings CRUD), **OK/NG** (update okQty/ngQty with summary cards), **QC line** (link to QC inspection page), **Dừng máy** (link to downtime page), **Lịch sử** (timeline). DB fields renamed: `target_qty`→`planned_qty`, `start_date`→`planned_start`, `end_date`→`planned_end`. New DB columns: `bom_snapshot`, `cycle_time_snapshot`, `shift`, `approved_by/at`, `customer_po`, etc. New `material_feedings` table with `production_order_id` FK. Status values: `draft/released/running/paused/completed/cancelled`.
- **Machine Management (Corrected data model)**: Machine master now contains only proper asset/technical/finance/maintenance fields. Removed production-specific fields (cavity, cycleTimeStandard/Actual, OEE, availability, performance, qualityRate, downtimeHours, breakdownCount) — those belong in Mold/Product/CycleTime Master/Production Orders. New fields added: `assetCode`, `machineType`, `brand`, `model`, `serialNumber`, `conditionPercent`, `nextInstallmentDueDate`, `nextInstallmentAmount`, `totalPaidAmount`, `remainingDebt`, `machineHistoryNote`. Also removed `depreciationMethod` and `costPerHour` (now uses `depreciationPerHour` from machine record or auto-calculated from purchasePrice). UI rebuilt with 5-tab dialog: **Thông tin máy** (identity+status), **Tài chính & khấu hao** (purchase, depreciation, installments), **Bảo trì** (maintenance schedule + notes), **Lịch sử SX** (linked production orders read-only), **QR tài sản** (QR label). Table shows asset columns, brand/model, condition %, remaining debt. `profitLoss.ts` updated to use `depreciationPerHour` instead of deleted `costPerHour`.

## User Preferences

I prefer iterative development, where I can provide feedback on small, working increments. I appreciate clear explanations of the code and design choices. Please ask before making any major architectural changes or decisions that might impact the overall structure or user experience significantly. I expect detailed explanations for complex features or logic.

## System Architecture

The project is built as a pnpm workspace monorepo using Node.js 24 and TypeScript 5.9. The frontend (`artifacts/mes-erp`) is a React 19 application utilizing Vite, Tailwind v4, and shadcn/ui for a modern and responsive user interface. Key UI/UX decisions include a grouped sidebar navigation for modules, color-coded status indicators (e.g., utilization, alerts), and interactive elements like Kanban boards and Gantt charts.

**Build & Performance**: All 63 page components use `React.lazy()` + `Suspense` for automatic code splitting — each page is a separate JS chunk loaded on demand. Vendor libraries are split into dedicated chunks (react, query, radix-ui, recharts, utils, xlsx). The vite.config.ts gracefully handles missing PORT/BASE_PATH during production builds. Initial page load requires only ~600kB; remaining page chunks fetch on demand.

The backend (`artifacts/api-server`) is an Express 5 application, using PostgreSQL as the database with Drizzle ORM for schema management and querying. Zod is used for data validation, and Orval generates API hooks and Zod schemas from an OpenAPI specification (`lib/api-spec/openapi.yaml`), ensuring strong type consistency between frontend and backend. Authentication is managed via `scrypt` for password hashing and cookie sessions.

Core technical implementations and features include:
- **Real-time Machine Simulation**: `/machines/realtime` endpoint provides polled updates for machine status, cycle times, and OEE.
- **Cost & P&L Calculation Logic**: Sophisticated formulas integrate machine hours, material, labor, machine, depreciation, financing, and overhead costs to derive profit, providing per-production-order detail.
- **Label Printing System**: Supports customizable XLSX templates, variable mapping, QR code generation (unique UUID-based), and database storage for label records. QR content is JSON for structured data.
- **Dual Code System**: Products and Materials can have internal SKUs and customer-specific part numbers, managed via a `customer_item_mappings` table.
- **Excel Import/Export**: Extensive support for importing and exporting data (Products, Materials, Orders, Inventory, etc.) using `xlsx` package, facilitating data management.
- **Audit Logging**: A centralized `writeAuditLog` helper captures user actions across all mutating API routes, enhancing system traceability.
- **ISO Forms**: Managed with version control, approval workflows, QR code generation, and a public validation endpoint.
- **MRP Planning**: Server-side calculation considering open orders, BOMs, scrap rates, and stock levels to identify material shortages.
- **Mixing Optimization**: An engine (POST `/api/mixing/recycle-optimize`) optimizes material mixing, enforcing `maxRecyclePercent` from BOMs.
- **FIFO WMS**: Material lot tracking with a FIFO suggestion engine for allocating materials from warehouse locations.
- **Role-Based Access Control**: Granular permissions defined by a matrix (module × action) are assigned to roles and then to users.
- **Depreciation Calculation**: Machines include fields for purchase price, date, useful life, and depreciation method to calculate monthly depreciation and `costPerHour`.

The application leverages `TanStack Query` for data fetching, `wouter` for routing, `recharts` for charting, and `lucide-react` for icons on the frontend. Building is handled by `esbuild` to produce CJS bundles.

## External Dependencies

- **Database**: PostgreSQL
- **ORM**: Drizzle ORM
- **API Framework**: Express 5
- **Frontend Framework**: React 19
- **Build Tool**: Vite (for frontend), esbuild (for backend)
- **Styling**: Tailwind CSS v4, shadcn/ui
- **State Management/Data Fetching**: TanStack Query
- **Routing**: wouter
- **Charting**: recharts
- **Icons**: lucide-react
- **QR Code Generation**: qrcode (library)
- **Date Utilities**: date-fns
- **Validation**: Zod (with drizzle-zod)
- **API Code Generation**: Orval (from OpenAPI spec)
- **Spreadsheet Processing**: `xlsx` package (for Excel import/export)