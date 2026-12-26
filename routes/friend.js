const express = require('express');
const { db } = require('../db');
const auth = require('./authMiddleware');
const router = express.Router();

const SELECT = `SELECT id, name AS title, url, logo_url AS logo
  FROM friend_links ORDER BY order_num, id`;

const handle = fn => (req, res) =>
  fn(req, res).catch(err => res.status(500).json({ error: err.message }));

// 获取友链
router.get('/', handle(async (req, res) => {
  const { page, pageSize } = req.query;
  if (!page && !pageSize) return res.json(await db.query(SELECT));

  const pageNum = parseInt(page) || 1;
  const size = parseInt(pageSize) || 10;
  const { total } = await db.get('SELECT COUNT(*) AS total FROM friend_links');
  const data = await db.query(`${SELECT} LIMIT ? OFFSET ?`, [size, (pageNum - 1) * size]);
  res.json({ total: Number(total), page: pageNum, pageSize: size, data });
}));

// 新增友链
router.post('/', auth, handle(async (req, res) => {
  const { title, url, logo } = req.body;
  const r = await db.run(
    'INSERT INTO friend_links (name, url, logo_url) VALUES (?, ?, ?)',
    [title, url, logo]
  );
  res.json({ id: r.lastID });
}));

// 修改友链
router.put('/:id', auth, handle(async (req, res) => {
  const { title, url, logo } = req.body;
  const r = await db.run(
    'UPDATE friend_links SET name=?, url=?, logo_url=? WHERE id=?',
    [title, url, logo, req.params.id]
  );
  res.json({ changed: r.changes });
}));

// 删除友链
router.delete('/:id', auth, handle(async (req, res) => {
  const r = await db.run('DELETE FROM friend_links WHERE id=?', [req.params.id]);
  res.json({ deleted: r.changes });
}));

module.exports = router;