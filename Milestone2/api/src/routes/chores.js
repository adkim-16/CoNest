const { Router } = require("express");
const db = require("../db");
const { authenticateToken } = require("../middleware/auth");

const router = Router();

const STATUS = new Set(["Pending", "In Progress", "Completed"]);

// GET /chores - fetch all chores from the database
router.get("/", authenticateToken, async (req, res) => {
  try {
    const rows = await db.query(
      `
      SELECT
        c.id,
        c.name,
        c.status,
        c.deadline,
        u.username AS assigned_to_username
      FROM chores c
      LEFT JOIN users u ON c.assigned_to = u.id
      WHERE c.household_id = ?
      ORDER BY c.id
      `,
      [1] // For now, use the single seeded household with id = 1
    );

    const chores = rows.map((row) => ({
      id: String(row.id),
      title: row.name,
      status: row.status,
      deadline: row.deadline ? row.deadline.toISOString().split("T")[0] : null,
      assignedTo: row.assigned_to_username || null,
    }));

    res.json({ data: chores });
  } catch (err) {
    console.error("Get chores error:", err);
    res.status(500).json({ error: "internal server error" });
  }
});

// POST /chores - create a new chore in the database
router.post("/", authenticateToken, async (req, res) => {
  const { title, assignedTo, deadline, status } = req.body || {};

  if (!title || !assignedTo) {
    return res.status(400).json({ error: "title and assignedTo are required" });
  }

  if (status && !STATUS.has(status)) {
    return res.status(400).json({
      error: "status must be 'Pending', 'In Progress', or 'Completed'",
    });
  }

  try {
    // Look up the user by username to get their id
    const users = await db.query(
      "SELECT id FROM users WHERE username = ? LIMIT 1",
      [assignedTo]
    );

    if (users.length === 0) {
      return res.status(400).json({ error: "assignedTo user not found" });
    }

    const assignedToId = users[0].id;

    // Insert into chores table
    const result = await db.query(
      `
      INSERT INTO chores (household_id, name, description, assigned_to, frequency, status, deadline)
      VALUES (?, ?, NULL, ?, 'weekly', ?, ?)
      `,
      [
        1, // household_id
        title,
        assignedToId,
        status ?? "Pending",
        deadline || null,
      ]
    );

    const newId = Number(result.insertId);

    const newChore = {
      id: String(newId),
      title,
      assignedTo,
      deadline: deadline ?? null,
      status: status ?? "Pending",
    };

    return res
      .status(201)
      .location(`/api/chores/${newChore.id}`)
      .json({ data: newChore });
  } catch (err) {
    console.error("Create chore error:", err);
    res.status(500).json({ error: "internal server error" });
  }
});

// PUT /chores/:id - update an existing chore in the database
router.put("/:id", authenticateToken, async (req, res) => {
  const choreId = Number(req.params.id);
  if (!Number.isInteger(choreId) || choreId <= 0) {
    return res.status(400).json({ error: "invalid id" });
  }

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

  try {
    // Ensure the chore exists
    const choresRows = await db.query(
      "SELECT id FROM chores WHERE id = ? AND household_id = ? LIMIT 1",
      [choreId, 1]
    );
    if (choresRows.length === 0) {
      return res.status(404).json({ error: "chore not found" });
    }

    // Resolve assignedTo username to user id
    const users = await db.query(
      "SELECT id FROM users WHERE username = ? LIMIT 1",
      [assignedTo]
    );
    if (users.length === 0) {
      return res.status(400).json({ error: "assignedTo user not found" });
    }

    const assignedToId = users[0].id;

    await db.query(
      `
      UPDATE chores
      SET name = ?, assigned_to = ?, status = ?, deadline = ?
      WHERE id = ? AND household_id = ?
      `,
      [title, assignedToId, status, deadline || null, choreId, 1]
    );

    const updated = {
      id: String(choreId),
      title,
      assignedTo,
      deadline,
      status,
    };

    return res.json({ data: updated });
  } catch (err) {
    console.error("Update chore error:", err);
    res.status(500).json({ error: "internal server error" });
  }
});

module.exports = router;
