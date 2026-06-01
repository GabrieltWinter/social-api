const db = require("../database/db");
const path = require("path");
const fs = require("fs");

function createPost(req, res) {
  const { description } = req.body;
  const user_id = req.user.id;

  if (!req.file) {
    return res.status(400).json({ error: "Imagem obrigatória" });
  }

  const image_path = req.file.filename;

  const result = db
    .prepare(
      "INSERT INTO posts (user_id, image_path, description) VALUES (?, ?, ?)",
    )
    .run(user_id, image_path, description);

  return res
    .status(201)
    .json({ message: "Post criado", id: result.lastInsertRowid });
}

function getPosts(req, res) {
  const posts = db
    .prepare(
      `
    SELECT 
      posts.id,
      posts.description,
      posts.image_path,
      posts.created_at,
      users.username,
      COUNT(DISTINCT likes.id) as likes_count,
      COUNT(DISTINCT comments.id) as comments_count
    FROM posts
    LEFT JOIN users ON posts.user_id = users.id
    LEFT JOIN likes ON posts.id = likes.post_id
    LEFT JOIN comments ON posts.id = comments.post_id
    GROUP BY posts.id
    ORDER BY posts.created_at DESC
  `,
    )
    .all();

  return res.json(posts);
}

function toggleLike(req, res) {
  const user_id = req.user.id;
  const post_id = parseInt(req.params.id);

  const post = db.prepare("SELECT id FROM posts WHERE id = ?").get(post_id);
  if (!post) {
    return res.status(404).json({ error: "Post não encontrado" });
  }

  const likeExists = db
    .prepare("SELECT id FROM likes WHERE user_id = ? AND post_id = ?")
    .get(user_id, post_id);

  if (likeExists) {
    db.prepare("DELETE FROM likes WHERE user_id = ? AND post_id = ?").run(
      user_id,
      post_id,
    );
    return res.json({ message: "Like removido" });
  }

  db.prepare("INSERT INTO likes (user_id, post_id) VALUES (?, ?)").run(
    user_id,
    post_id,
  );
  return res.json({ message: "Like adicionado" });
}

function createComment(req, res) {
  const { content } = req.body;
  const user_id = req.user.id;
  const post_id = parseInt(req.params.id);

  if (!content) {
    return res.status(400).json({ error: "Comentário não pode ser vazio" });
  }

  const post = db.prepare("SELECT id FROM posts WHERE id = ?").get(post_id);
  if (!post) {
    return res.status(404).json({ error: "Post não encontrado" });
  }

  const result = db
    .prepare(
      "INSERT INTO comments (user_id, post_id, content) VALUES (?, ?, ?)",
    )
    .run(user_id, post_id, content);

  return res
    .status(201)
    .json({ message: "Comentário criado", id: result.lastInsertRowid });
}

function getComments(req, res) {
  const post_id = parseInt(req.params.id);

  const post = db.prepare("SELECT id FROM posts WHERE id = ?").get(post_id);
  if (!post) {
    return res.status(404).json({ error: "Post não encontrado" });
  }

  const comments = db
    .prepare(
      `
    SELECT
      comments.id,
      comments.content,
      comments.created_at,
      users.username
    FROM comments
    LEFT JOIN users ON comments.user_id = users.id
    WHERE comments.post_id = ?
    ORDER BY comments.created_at ASC
  `,
    )
    .all(post_id);

  return res.json(comments);
}

module.exports = {
  createPost,
  getPosts,
  toggleLike,
  createComment,
  getComments,
};
