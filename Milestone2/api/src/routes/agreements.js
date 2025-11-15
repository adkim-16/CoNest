const { Router } = require("express");
const db = require("../db");
const { authenticateToken } = require("../middleware/auth");

const router = Router();

// GET /agreements - fetch agreements from the database
router.get("/", authenticateToken, async (req, res) => {
  try {
    const rows = await db.query(
      `
      SELECT id, title, description, last_modified_at
      FROM agreements
      WHERE household_id = ?
      ORDER BY id
      `,
      [1]
    );

    const agreements = rows.map((row) => ({
      id: String(row.id),
      title: row.title,
      description: row.description,
      lastModified: row.last_modified_at,
    }));

    res.json({ data: agreements });
  } catch (err) {
    console.error("Get agreements error:", err);
    res.status(500).json({ error: "internal server error" });
  }
});

// POST /agreements - create a new agreement
router.post("/", authenticateToken, async (req, res) => {
  const { title, description } = req.body || {};

  if (!title) {
    return res.status(400).json({ error: "title is required" });
  }

  try {
    const result = await db.query(
      `
      INSERT INTO agreements (household_id, title, description, last_modified_by)
      VALUES (?, ?, ?, ?)
      `,
      [1, title, description ?? null, req.user.id]
    );

    const newId = Number(result.insertId);

    const rows = await db.query(
      `SELECT id, title, description, last_modified_at FROM agreements WHERE id = ?`,
      [newId]
    );
    const agreement = rows[0];

    const newAgreement = {
      id: String(agreement.id),
      title: agreement.title,
      description: agreement.description,
      lastModified: agreement.last_modified_at,
    };

    return res
      .status(201)
      .location(`/api/agreements/${newAgreement.id}`)
      .json({ data: newAgreement });
  } catch (err) {
    console.error("Create agreement error:", err);
    res.status(500).json({ error: "internal server error" });
  }
});

// PUT /agreements/:id - update an agreement
router.put("/:id", authenticateToken, async (req, res) => {
  const agreementId = Number(req.params.id);
  if (!Number.isInteger(agreementId) || agreementId <= 0) {
    return res.status(400).json({ error: "invalid id" });
  }

  const { title, description } = req.body || {};

  if (!title) {
    return res.status(400).json({ error: "title is required" });
  }

  try {
    const rows = await db.query(
      `SELECT id FROM agreements WHERE id = ? AND household_id = ? LIMIT 1`,
      [agreementId, 1]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: "agreement not found" });
    }

    await db.query(
      `
      UPDATE agreements
      SET title = ?, description = ?, last_modified_by = ?
      WHERE id = ? AND household_id = ?
      `,
      [title, description ?? null, req.user.id, agreementId, 1]
    );

    const updatedRows = await db.query(
      `SELECT id, title, description, last_modified_at FROM agreements WHERE id = ?`,
      [agreementId]
    );
    const agreement = updatedRows[0];

    const updated = {
      id: String(agreement.id),
      title: agreement.title,
      description: agreement.description,
      lastModified: agreement.last_modified_at,
    };

    return res.json({ data: updated });
  } catch (err) {
    console.error("Update agreement error:", err);
    res.status(500).json({ error: "internal server error" });
  }
});

module.exports = router;
