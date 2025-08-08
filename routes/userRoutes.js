import express from "express";
import { follow, getProfile } from "../controllers/userController.js";
import { protect } from "../middlewares/authMiddleware.js";
const router = express.Router();

router.get("/me", protect, getProfile);
router.get("/:id", protect, getProfile);
router.post("/:id/follow", protect, follow);

export default router;
