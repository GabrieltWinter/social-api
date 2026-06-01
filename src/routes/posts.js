const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const authMiddleware = require("../middlewares/auth");
const {
  createPost,
  getPosts,
  toggleLike,
  createComment,
  getComments,
} = require("../controllers/postController");

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + path.extname(file.originalname);
    cb(null, uniqueName);
  },
});

const upload = multer({ storage });

router.get("/", getPosts);
router.post("/", authMiddleware, upload.single("image"), createPost);
router.post("/:id/like", authMiddleware, toggleLike);
router.post("/:id/comments", authMiddleware, createComment);
router.get("/:id/comments", getComments);

module.exports = router;
