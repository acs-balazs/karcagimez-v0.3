import express from "express";
import { login, verifySession } from "../controllers/adminController.js";
import { verifyAdmin } from "../middlewares/auth.js";

const router = express.Router();

router.post("/login", login);
router.get("/verify", verifyAdmin, verifySession);

export default router;
