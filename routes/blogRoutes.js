import express from "express";
import {
  createBlog,
  getBlog,
  updateBlog,
  deleteBlog,
  toggleLike,
  addComment,
  editComment,
  deleteComment,
  listBlogs
} from "../controllers/blogController.js";
import { protect } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.get("/list", protect, listBlogs);
router.post("/create", protect, createBlog);
router.get("/getblog/:id", protect, getBlog);
router.put("/update/:id", protect, updateBlog);
router.delete("/delete/:id", protect, deleteBlog);
router.post("/:id/like", protect, toggleLike);

// comments
router.post("/:id/comments", protect, addComment);
router.put("/comments/:commentId", protect, editComment);
router.delete("/comments/:commentId", protect, deleteComment);

export default router;
