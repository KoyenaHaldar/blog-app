import Blog from "../models/Blog.js";
import Comment from "../models/Comment.js";
import { isValidObjectId } from "../utils/validateObjectId.js";
import slugify from "slugify";

// Create blog
export const createBlog = async (req, res) => {
  const { title, content } = req.body;
  if (!title || !content) return res.status(400).json({ message: "title and content required" });

  // generate slug (ensure uniqueness)
  let baseSlug = slugify(title, { lower: true, strict: true });
  let slug = baseSlug;
  let suffix = 1;
  while (await Blog.findOne({ slug })) {
    slug = `${baseSlug}-${suffix++}`;
  }
  const blog = await Blog.create({
    title, content, slug, author: req.user._id
  });
  res.status(201).json(blog);
};

// Get single blog with comments
export const getBlog = async (req, res) => {
  const id = req.params.id;
  if (!isValidObjectId(id)) return res.status(400).json({ message: "Invalid id" });
  const blog = await Blog.findById(id)
    .populate("author", "name username")
    .lean();
  if (!blog) return res.status(404).json({ message: "Blog not found" });
  const comments = await Comment.find({ blog: blog._id }).populate("author", "name username").sort({ createdAt: 1 });
  blog.comments = comments;
  blog.isLikedByMe = req.user ? blog.likes.some(id => id.equals(req.user._id)) : false;
  res.json(blog);
};

// Update blog (only owner)
export const updateBlog = async (req, res) => {
  const id = req.params.id;
  const blog = await Blog.findById(id);
  if (!blog) return res.status(404).json({ message: "Blog not found" });
  if (!blog.author.equals(req.user._id)) return res.status(403).json({ message: "Not allowed" });
  const { title, content } = req.body;
  if (title) blog.title = title;
  if (content) blog.content = content;
  await blog.save();
  res.json(blog);
};

// Delete blog (only owner)
export const deleteBlog = async (req, res) => {
  const id = req.params.id;
  const blog = await Blog.findById(id);
  if (!blog) return res.status(404).json({ message: "Blog not found" });
  if (!blog.author.equals(req.user._id)) return res.status(403).json({ message: "Not allowed" });
  // remove related comments
  await Comment.deleteMany({ blog: blog._id });
  await blog.remove();
  res.json({ message: "Deleted" });
};

// Like/unlike (toggle)
export const toggleLike = async (req, res) => {
  const id = req.params.id;
  const blog = await Blog.findById(id);
  if (!blog) return res.status(404).json({ message: "Blog not found" });

  const userId = req.user._id;
  const already = blog.likes.some(id => id.equals(userId));
  if (already) {
    blog.likes = blog.likes.filter(id => !id.equals(userId));
  } else {
    blog.likes.push(userId);
  }
  blog.likeCount = blog.likes.length;
  await blog.save();
  res.json({ likeCount: blog.likeCount, liked: !already });
};

// Comments
export const addComment = async (req, res) => {
  const blogId = req.params.id;
  const { content } = req.body;
  if (!content) return res.status(400).json({ message: "Comment content required" });
  const blog = await Blog.findById(blogId);
  if (!blog) return res.status(404).json({ message: "Blog not found" });
  const comment = await Comment.create({ author: req.user._id, content, blog: blog._id });
  const populated = await comment.populate("author", "name username");
  res.status(201).json(populated);
};

export const editComment = async (req, res) => {
  const id = req.params.commentId;
  const { content } = req.body;
  const comment = await Comment.findById(id);
  if (!comment) return res.status(404).json({ message: "Comment not found" });
  if (!comment.author.equals(req.user._id)) return res.status(403).json({ message: "Only author can edit" });
  comment.content = content || comment.content;
  await comment.save();
  res.json(comment);
};

// Delete comment: either comment author OR blog author can delete
export const deleteComment = async (req, res) => {
  const id = req.params.commentId;
  const comment = await Comment.findById(id);
  if (!comment) return res.status(404).json({ message: "Comment not found" });
  const blog = await Blog.findById(comment.blog);
  const isCommentAuthor = comment.author.equals(req.user._id);
  const isBlogAuthor = blog && blog.author.equals(req.user._id);
  if (!isCommentAuthor && !isBlogAuthor) return res.status(403).json({ message: "Not allowed to delete" });
  await comment.deleteOne();
  res.json({ message: "Comment deleted" });
};

// List blogs (pagination, optional filter)
export const listBlogs = async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = Math.min(parseInt(req.query.limit) || 10, 50);
  const skip = (page - 1) * limit;

  const filter = {};
  if (req.query.author) filter.author = req.query.author;

  const [blogs, total] = await Promise.all([
    Blog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate("author", "name username"),
    Blog.countDocuments(filter)
  ]);

  res.json({ data: blogs, meta: { page, limit, total } });
};
