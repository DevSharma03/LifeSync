import express from "express";
import { register, login, demo } from "../controllers/auth.controller.js";
import { validate, registerSchema, loginSchema } from "../validators/auth.validators.js";

const router = express.Router();

router.post("/register", validate(registerSchema), register);
router.post("/demo", demo);
router.post("/login", validate(loginSchema), login);

export default router;
