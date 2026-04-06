import cors from "cors";
import express from "express";
import { env } from "./lib/env";
import { errorHandler } from "./middleware/error";
import { adminRouter } from "./routes/admin";
import { authRouter } from "./routes/auth";
import { cartRouter } from "./routes/cart";
import { ordersRouter } from "./routes/orders";
import { productsRouter } from "./routes/products";
import { vendorsRouter } from "./routes/vendors";

const app = express();

app.use(
  cors({
    origin(origin, callback) {
      const isLocalhostOrigin =
        !!origin && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin);

      const allowed = origin === env.CORS_ORIGIN || isLocalhostOrigin;

      if (!origin || allowed) {
        callback(null, true);
        return;
      }

      callback(new Error("CORS blocked for this origin"));
    },
    credentials: true,
  })
);
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "velmora-backend" });
});

app.use("/api/auth", authRouter);
app.use("/api/vendors", vendorsRouter);
app.use("/api/products", productsRouter);
app.use("/api/cart", cartRouter);
app.use("/api/orders", ordersRouter);
app.use("/api/admin", adminRouter);

app.use(errorHandler);

app.listen(env.PORT, () => {
  console.log(`Backend API running on http://localhost:${env.PORT}`);
});

