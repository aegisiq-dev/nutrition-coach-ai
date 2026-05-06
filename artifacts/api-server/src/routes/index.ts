import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import authRouter from "./v1/auth.js";
import usersRouter from "./v1/users.js";
import foodsRouter from "./v1/foods.js";
import mealsRouter from "./v1/meals.js";
import coachRouter from "./v1/coach.js";
import progressRouter from "./v1/progress.js";
import citiesRouter from "./v1/cities.js";

const router: IRouter = Router();

router.use(healthRouter);

const v1 = Router();
v1.use(authRouter);
v1.use(usersRouter);
v1.use(foodsRouter);
v1.use(mealsRouter);
v1.use(coachRouter);
v1.use(progressRouter);
v1.use(citiesRouter);

router.use("/v1", v1);

export default router;
