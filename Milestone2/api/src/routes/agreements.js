const { Router } = require("express");
const { agreements } = require("../data/agreements.js");
const { authenticateToken } = require("../middleware/auth");

const router = Router();

router.get("/", authenticateToken, (req, res) => {
  res.json({ data: agreements });
});

router.post("/", authenticateToken, (req, res) => {
  const { title, description } = req.body || {};

  if (!title) {
    return res.status(400).json({ error: "title is required" });
  }

  const currentTimestamp = new Date().toISOString();

  const newAgreement = {
    id: String(agreements.length + 1),
    title,
    description: description ?? null,
    lastModified: currentTimestamp,
  };

  agreements.push(newAgreement);

  return res
    .status(201)
    .location(`/api/agreements/${newAgreement.id}`)
    .json({ data: newAgreement });
});

router.put("/:id", authenticateToken, (req, res) => {
  const idx = agreements.findIndex((a) => a.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "agreement not found" });

  const { title, description } = req.body || {};

  if (!title) {
    return res.status(400).json({ error: "title is required" });
  }

  const currentTimestamp = new Date().toISOString();

  const updated = {
    id: agreements[idx].id,
    title,
    description: description ?? null,
    lastModified: currentTimestamp,
  };

  agreements[idx] = updated;
  return res.json({ data: updated });
});

module.exports = router;
