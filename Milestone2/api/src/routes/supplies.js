const { Router } = require("express");
const { supplies } = require("../data/supplies.js");
const { authenticateToken } = require("../middleware/auth");

const router = Router();

const STATUS = new Set(["Expiring Soon", "Expired"]);

const TAG = new Set(["Food", "Household", "Personal"]);

router.get("/", authenticateToken, (req, res) => {
  res.json({ data: supplies });
});

router.post("/", authenticateToken, (req, res) => {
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

  const newSupply = {
    id: String(supplies.length + 1),
    title,
    tag,
    status: status ?? null,
    addedBy,
    purchaseDate: purchaseDate ?? null,
    expDate: expDate ?? null,
  };

  supplies.push(newSupply);
  return res.status(201).json({ data: newSupply });
});

router.post("/", (req, res) => {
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

  const newSupply = {
    id: String(supplies.length + 1),
    title,
    tag,
    status: status ?? null,
    addedBy,
    purchaseDate: purchaseDate ?? null,
    expDate: expDate ?? null,
  };

  supplies.push(newSupply);
  return res.status(201).json({ data: newSupply });
});

router.put("/:id", authenticateToken, (req, res) => {
  const idx = supplies.findIndex((s) => s.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "supply not found" });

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

  const updated = {
    id: supplies[idx].id,
    title: title,
    tag: tag,
    status: status ?? null,
    addedBy: addedBy,
    purchaseDate: purchaseDate ?? null,
    expDate: expDate ?? null,
  };

  supplies[idx] = updated;
  return res.json({ data: updated });
});

module.exports = router;
