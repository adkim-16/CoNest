const { Router } = require("express");
const db = require("../db");
const { authenticateToken } = require("../middleware/auth");

const router = Router();

const STATUS = new Set(["Expiring Soon", "Expired"]);

const TAG = new Set(["Food", "Household", "Personal"]);

// GET /supplies - fetch supplies from the database
router.get("/", authenticateToken, async (req, res) => {
  try {
    const rows = await db.query(
      `
      SELECT
        s.id,
        s.name,
        s.tag,
        s.status,
        s.purchase_date,
        s.expiration_date,
        u.username AS owner_username
      FROM supplies s
      LEFT JOIN users u ON s.owner_id = u.id
      WHERE s.household_id = ?
      ORDER BY s.id
      `,
      [1]
    );

    const supplies = rows.map((row) => ({
      id: String(row.id),
      title: row.name,
      tag: row.tag,
      status: row.status,
      addedBy: row.owner_username || null,
      purchaseDate: row.purchase_date
        ? row.purchase_date.toISOString().split("T")[0]
        : null,
      expDate: row.expiration_date
        ? row.expiration_date.toISOString().split("T")[0]
        : null,
    }));

    res.json({ data: supplies });
  } catch (err) {
    console.error("Get supplies error:", err);
    res.status(500).json({ error: "internal server error" });
  }
});

// POST /supplies - create a new supply
router.post("/", authenticateToken, async (req, res) => {
  const { title, tag, status, addedBy, purchaseDate, expDate } = req.body || {};
  if (!title || !tag || !addedBy) {
    return res
      .status(400)
      .json({ error: "title, tag, and addedBy are required" });
  }

  if (tag && !TAG.has(tag)) {
    return res.status(400).json({
      error: "tag must be 'Food', 'Household', or 'Personal'",
    });
  }

  if (status !== null && typeof status !== "undefined" && !STATUS.has(status)) {
    return res.status(400).json({
      error: "status must be 'Expiring Soon' or 'Expired' (or null)",
    });
  }

  try {
    const users = await db.query(
      "SELECT id FROM users WHERE username = ? LIMIT 1",
      [addedBy]
    );
    if (users.length === 0) {
      return res.status(400).json({ error: "addedBy user not found" });
    }

    const ownerId = users[0].id;

    const result = await db.query(
      `
      INSERT INTO supplies (household_id, name, owner_id, tag, status, purchase_date, expiration_date)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      `,
      [
        1,
        title,
        ownerId,
        tag,
        status ?? null,
        purchaseDate || null,
        expDate || null,
      ]
    );

    const newId = Number(result.insertId);

    const newSupply = {
      id: String(newId),
      title,
      tag,
      status: status ?? null,
      addedBy,
      purchaseDate: purchaseDate ?? null,
      expDate: expDate ?? null,
    };

    return res.status(201).json({ data: newSupply });
  } catch (err) {
    console.error("Create supply error:", err);
    res.status(500).json({ error: "internal server error" });
  }
});

// PUT /supplies/:id - update an existing supply
router.put("/:id", authenticateToken, async (req, res) => {
  const supplyId = Number(req.params.id);
  if (!Number.isInteger(supplyId) || supplyId <= 0) {
    return res.status(400).json({ error: "invalid id" });
  }

  const { title, tag, status, addedBy, purchaseDate, expDate } = req.body || {};

  if (!title || !tag || !addedBy) {
    return res
      .status(400)
      .json({ error: "title, tag, and addedBy are required" });
  }

  if (!TAG.has(tag)) {
    return res
      .status(400)
      .json({ error: "tag must be 'Food', 'Household', or 'Personal'" });
  }

  if (status !== null && typeof status !== "undefined" && !STATUS.has(status)) {
    return res
      .status(400)
      .json({ error: "status must be 'Expiring Soon' or 'Expired' (or null)" });
  }

  try {
    const existingRows = await db.query(
      "SELECT id FROM supplies WHERE id = ? AND household_id = ? LIMIT 1",
      [supplyId, 1]
    );
    if (existingRows.length === 0) {
      return res.status(404).json({ error: "supply not found" });
    }

    const users = await db.query(
      "SELECT id FROM users WHERE username = ? LIMIT 1",
      [addedBy]
    );
    if (users.length === 0) {
      return res.status(400).json({ error: "addedBy user not found" });
    }
    const ownerId = users[0].id;

    await db.query(
      `
      UPDATE supplies
      SET name = ?,
          owner_id = ?,
          tag = ?,
          status = ?,
          purchase_date = ?,
          expiration_date = ?
      WHERE id = ? AND household_id = ?
      `,
      [
        title,
        ownerId,
        tag,
        status ?? null,
        purchaseDate || null,
        expDate || null,
        supplyId,
        1,
      ]
    );

    const updated = {
      id: String(supplyId),
      title,
      tag,
      status: status ?? null,
      addedBy,
      purchaseDate: purchaseDate ?? null,
      expDate: expDate ?? null,
    };

    return res.json({ data: updated });
  } catch (err) {
    console.error("Update supply error:", err);
    res.status(500).json({ error: "internal server error" });
  }
});

module.exports = router;
