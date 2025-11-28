const { Router } = require("express");
const db = require("../db");
const { authenticateToken } = require("../middleware/auth");

const router = Router();

const STATUS = new Set(["Pending", "In Progress", "Completed"]);

// GET /chores - fetch all chores from the database
router.get("/", authenticateToken, async (req, res) => {
  try {
    // Check and add missing columns to chores table if needed
    const columnsToAdd = [
      { name: 'status', definition: "VARCHAR(20) DEFAULT 'Pending'" },
      { name: 'deadline', definition: 'DATE NULL' }
    ];

    for (const column of columnsToAdd) {
      try {
        await db.query(`SELECT ${column.name} FROM chores LIMIT 1`);
      } catch (err) {
        if (err.code === 'ER_BAD_FIELD_ERROR' && err.message.includes(column.name)) {
          console.log(`Adding missing ${column.name} column to chores table...`);
          try {
            await db.query(`ALTER TABLE chores ADD COLUMN ${column.name} ${column.definition}`);
            console.log(`Successfully added ${column.name} column`);
          } catch (alterErr) {
            if (alterErr.code !== 'ER_DUP_FIELDNAME') {
              console.error(`Error adding ${column.name} column:`, alterErr.message);
            }
          }
        }
      }
    }

    // Get user's household_id
    const householdMembers = await db.query(
      `SELECT household_id
       FROM household_members
       WHERE user_id = ?
       LIMIT 1`,
      [req.user.id]
    );

    if (householdMembers.length === 0) {
      return res.json({ data: [] });
    }

    const householdId = householdMembers[0].household_id;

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
      [householdId]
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
  const { title, assignedTo, deadline, status, recurring } = req.body || {};

  if (!title || !assignedTo) {
    return res.status(400).json({ error: "title and assignedTo are required" });
  }

  if (status && !STATUS.has(status)) {
    return res.status(400).json({
      error: "status must be 'Pending', 'In Progress', or 'Completed'",
    });
  }

  try {
    // Get user's household_id
    const householdMembers = await db.query(
      `SELECT household_id
       FROM household_members
       WHERE user_id = ?
       LIMIT 1`,
      [req.user.id]
    );

    if (householdMembers.length === 0) {
      return res.status(404).json({ error: "household not found" });
    }

    const householdId = householdMembers[0].household_id;

    // Look up the user by username to get their id
    const users = await db.query(
      "SELECT id FROM users WHERE username = ? LIMIT 1",
      [assignedTo]
    );

    if (users.length === 0) {
      return res.status(400).json({ error: "assignedTo user not found" });
    }

    const assignedToId = users[0].id;

    // Determine frequency and last_assigned_date based on recurring flag
    const isRecurring = recurring === true || recurring === 'true';
    const frequency = isRecurring ? 'weekly' : null;
    const lastAssignedDate = isRecurring ? new Date() : null;

    // Insert into chores table
    const result = await db.query(
      `
      INSERT INTO chores (household_id, name, description, assigned_to, frequency, status, deadline, last_assigned_date)
      VALUES (?, ?, NULL, ?, ?, ?, ?, ?)
      `,
      [
        householdId,
        title,
        assignedToId,
        frequency,
        status ?? "Pending",
        deadline || null,
        lastAssignedDate,
      ]
    );

    const newId = Number(result.insertId);

    const newChore = {
      id: String(newId),
      title,
      assignedTo,
      deadline: deadline ?? null,
      status: status ?? "Pending",
      recurring: isRecurring,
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

// GET /chores/current-week - chores assigned in the current week for the user's household
router.get("/current-week", authenticateToken, async (req, res) => {
  try {
    // Get user's household_id
    const householdMembers = await db.query(
      `SELECT household_id
       FROM household_members
       WHERE user_id = ?
       LIMIT 1`,
      [req.user.id]
    );

    if (householdMembers.length === 0) {
      return res.json({ data: [] });
    }

    const householdId = householdMembers[0].household_id;

    // Calculate current week range (Sunday to Saturday)
    const now = new Date();
    const dayOfWeek = now.getDay(); // 0 = Sunday, 6 = Saturday
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - dayOfWeek);
    startOfWeek.setHours(0, 0, 0, 0);

    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);
    endOfWeek.setHours(23, 59, 59, 999);

    // Get chores assigned for the current week
    // For weekly chores, due date is 7 days after last_assigned_date
    const chores = await db.query(
      `SELECT c.id, c.name, c.description, c.assigned_to, c.frequency,
              c.last_assigned_date, c.date_created,
              u.first_name, u.last_name, u.username,
              DATE_ADD(c.last_assigned_date, INTERVAL 7 DAY) as due_date
       FROM chores c
       LEFT JOIN users u ON c.assigned_to = u.id
       WHERE c.household_id = ?
         AND c.last_assigned_date IS NOT NULL
         AND DATE_ADD(c.last_assigned_date, INTERVAL 7 DAY) >= ?
         AND DATE_ADD(c.last_assigned_date, INTERVAL 7 DAY) <= ?
       ORDER BY due_date, c.name`,
      [householdId, startOfWeek, endOfWeek]
    );

    const formattedChores = chores.map((chore) => {
      const dueDate = new Date(chore.due_date);

      // For now, status is always "Pending"; could be computed based on due date/completion later
      const status = "Pending";

      return {
        id: chore.id,
        name: chore.name,
        description: chore.description,
        assignedTo: chore.assigned_to,
        assignedToName: chore.first_name
          ? `${chore.first_name} ${chore.last_name || ''}`.trim()
          : chore.username || "Unassigned",
        frequency: chore.frequency,
        lastAssignedDate: chore.last_assigned_date,
        dueDate: dueDate.toISOString().split("T")[0], // YYYY-MM-DD
        status,
      };
    });

    return res.json({ data: formattedChores });
  } catch (err) {
    console.error("Get current-week chores error:", err);
    res.status(500).json({ error: "internal server error" });
  }
});

// GET /chores/assignment-rules - get chore assignment rules
router.get("/assignment-rules", authenticateToken, async (req, res) => {
  try {
    // Get user's household_id
    const householdMembers = await db.query(
      `SELECT household_id
       FROM household_members
       WHERE user_id = ?
       LIMIT 1`,
      [req.user.id]
    );

    if (householdMembers.length === 0) {
      return res.json({
        frequency: "Weekly (every Sunday)",
        distributionMethod: "Random (no repeats)",
        nextAssignment: null,
      });
    }

    const householdId = householdMembers[0].household_id;

    // Get the most common frequency from chores
    const frequencyResult = await db.query(
      `SELECT frequency, COUNT(*) as count
       FROM chores
       WHERE household_id = ? AND frequency IS NOT NULL
       GROUP BY frequency
       ORDER BY count DESC
       LIMIT 1`,
      [householdId]
    );

    const frequency = frequencyResult.length > 0 && frequencyResult[0].frequency 
      ? `Weekly (every Sunday)` 
      : "Weekly (every Sunday)";

    // Calculate next assignment date (next Sunday)
    const now = new Date();
    const dayOfWeek = now.getDay(); // 0 = Sunday, 6 = Saturday
    const nextSunday = new Date(now);
    nextSunday.setDate(now.getDate() + (7 - dayOfWeek));
    nextSunday.setHours(0, 0, 0, 0);

    // Format next assignment date
    const nextAssignment = nextSunday.toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    });

    return res.json({
      frequency: frequency,
      distributionMethod: "Random (no repeats)",
      nextAssignment: nextAssignment,
    });
  } catch (err) {
    console.error("Get assignment rules error:", err);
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
