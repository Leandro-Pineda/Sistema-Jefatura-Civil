import express from "express";
import appDelSistema from "./services/server/index.js";

const app = express();
app.use(appDelSistema);

export default app;
