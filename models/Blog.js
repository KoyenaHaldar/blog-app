import mongoose from "mongoose";

const blogSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true },
  content: { type: String, required: true },
  author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  likes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }], // store who liked
  likeCount: { type: Number, default: 0 }, // denormalized count for fast reads
  // optionally images, tags, status (published/draft) ...
}, { timestamps: true });

// maintain likeCount by middleware? We'll update in controller for atomicity.
const Blog = mongoose.model("Blog", blogSchema);
export default Blog;
