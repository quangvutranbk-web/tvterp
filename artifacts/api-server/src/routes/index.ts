import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import dashboardRouter from "./dashboard";
import customersRouter from "./customers";
import productsRouter from "./products";
import materialsRouter from "./materials";
import machinesRouter from "./machines";
import moldsRouter from "./molds";
import workersRouter from "./workers";
import customerOrdersRouter from "./customerOrders";
import productionOrdersRouter from "./productionOrders";
import inventoryRouter from "./inventory";
import deliveriesRouter from "./deliveries";
import receivablesRouter from "./receivables";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(dashboardRouter);
router.use(customersRouter);
router.use(productsRouter);
router.use(materialsRouter);
router.use(machinesRouter);
router.use(moldsRouter);
router.use(workersRouter);
router.use(customerOrdersRouter);
router.use(productionOrdersRouter);
router.use(inventoryRouter);
router.use(deliveriesRouter);
router.use(receivablesRouter);

export default router;
