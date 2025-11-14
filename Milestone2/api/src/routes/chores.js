const { Router } = require("express");
const { chores } = require("../data/chores.js");
const { authenticateToken } = require("../middleware/auth");

const router = Router();

const STATUS = new Set(["Pending", "In Progress", "Completed"]);

router.get("/", authenticateToken, (req, res) => {
  res.json({ data: chores });
});

router.post("/", authenticateToken, (req, res) => {
  const { title, assignedTo, deadline, status } = req.body || {};

  if (!title || !assignedTo) {
    return res.status(400).json({ error: "title and assignedTo are required" });
  }

  if (status && !STATUS.has(status)) {
    return res.status(400).json({
      error: "status must be 'Pending', 'In Progress', or 'Completed'",
    });
  }

  const newChore = {
    id: String(chores.length + 1),
    title,
    assignedTo,
    deadline: deadline ?? null,
    status: status ?? "Pending",
  };

  chores.push(newChore);

  return res
    .status(201)
    .location(`/api/chores/${newChore.id}`)
    .json({ data: newChore });
});

router.put("/:id", authenticateToken, (req, res) => {
  const idx = chores.findIndex((c) => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "chore not found" });

  const { title, assignedTo, deadline, status } = req.body || {};

  if (!title || !assignedTo || typeof deadline === "undefined" || !status) {
    return res.status(400).json({
      error: "PUT requires full chore: { title, assignedTo, deadline, status }",
    });
  }

  if (!STATUS.has(status)) {
    return res.status(400).json({
      error: "status must be 'Pending', 'In Progress', or 'Completed'",
    });
  }

  const updated = {
    id: chores[idx].id,
    title,
    assignedTo,
    deadline,
    status,
  };

  chores[idx] = updated;
  return res.json({ data: updated });
});

module.exports = router;
