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

// GET /chores/recurring - get all recurring chores for the household
router.get("/recurring", authenticateToken, async (req, res) => {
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

    // Get all recurring chores (where frequency is not null)
    const rows = await db.query(
      `
      SELECT
        c.id,
        c.name,
        c.description,
        c.assigned_to,
        c.frequency,
        c.status,
        u.username AS assigned_to_username,
        u.first_name,
        u.last_name
      FROM chores c
      LEFT JOIN users u ON c.assigned_to = u.id
      WHERE c.household_id = ? AND c.frequency IS NOT NULL
      ORDER BY c.name
      `,
      [householdId]
    );

    const chores = rows.map((row) => ({
      id: String(row.id),
      name: row.name,
      description: row.description,
      frequency: row.frequency,
      status: row.status,
      assignedTo: row.assigned_to_username || null,
      assignedToName: row.first_name 
        ? `${row.first_name} ${row.last_name || ''}`.trim() 
        : row.username || 'Unassigned',
    }));

    res.json({ data: chores });
  } catch (err) {
    console.error("Get recurring chores error:", err);
    res.status(500).json({ error: "internal server error" });
  }
});

// POST /chores/reassign - randomly reassign recurring chores to household members
router.post("/reassign", authenticateToken, async (req, res) => {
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

    // Get all household members
    const members = await db.query(
      `SELECT u.id, u.username, u.first_name, u.last_name
       FROM users u
       INNER JOIN household_members hm ON u.id = hm.user_id
       WHERE hm.household_id = ?`,
      [householdId]
    );

    if (members.length === 0) {
      return res.status(400).json({ error: "No household members found" });
    }

    // Get all recurring chores
    const recurringChores = await db.query(
      `SELECT id, name FROM chores 
       WHERE household_id = ? AND frequency IS NOT NULL`,
      [householdId]
    );

    if (recurringChores.length === 0) {
      return res.json({ 
        message: "No recurring chores to reassign",
        data: { reassigned: 0 }
      });
    }

    // Randomly assign each recurring chore to a household member
    const assignments = [];
    const now = new Date();
    now.setHours(0, 0, 0, 0); // Set to start of day for consistency

    for (const chore of recurringChores) {
      // Randomly select a member
      const randomMember = members[Math.floor(Math.random() * members.length)];
      
      // Calculate due date (3 days from last_assigned_date, which is now)
      const dueDate = new Date(now);
      dueDate.setDate(dueDate.getDate() + 3);
      const dueDateString = dueDate.toISOString().split('T')[0]; // Format as YYYY-MM-DD
      
      // Update the chore assignment, last_assigned_date, status to Pending, and due date
      await db.query(
        `UPDATE chores 
         SET assigned_to = ?, last_assigned_date = ?, status = 'Pending', deadline = ?
         WHERE id = ? AND household_id = ?`,
        [randomMember.id, now, dueDateString, chore.id, householdId]
      );

      assignments.push({
        choreId: chore.id,
        choreName: chore.name,
        assignedTo: randomMember.username,
        assignedToName: randomMember.first_name 
          ? `${randomMember.first_name} ${randomMember.last_name || ''}`.trim() 
          : randomMember.username,
        dueDate: dueDateString,
      });
    }

    res.json({
      message: `Successfully reassigned ${assignments.length} recurring chores`,
      data: { reassigned: assignments.length, assignments }
    });
  } catch (err) {
    console.error("Reassign chores error:", err);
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
    // Include both:
    // 1. Recurring chores: where last_assigned_date + 7 days falls in current week
    // 2. Non-recurring chores: where deadline falls in current week
    const chores = await db.query(
      `SELECT c.id, c.name, c.description, c.assigned_to, c.frequency,
              c.last_assigned_date, c.deadline, c.status, c.date_created,
              u.first_name, u.last_name, u.username,
              COALESCE(
                DATE_ADD(c.last_assigned_date, INTERVAL 7 DAY),
                c.deadline
              ) as due_date
       FROM chores c
       LEFT JOIN users u ON c.assigned_to = u.id
       WHERE c.household_id = ?
         AND (
           -- Recurring chores: due date is 7 days after last_assigned_date
           (c.last_assigned_date IS NOT NULL 
            AND DATE_ADD(c.last_assigned_date, INTERVAL 7 DAY) >= ?
            AND DATE_ADD(c.last_assigned_date, INTERVAL 7 DAY) <= ?)
           OR
           -- Non-recurring chores: deadline falls in current week
           (c.deadline IS NOT NULL 
            AND c.deadline >= ?
            AND c.deadline <= ?)
         )
       ORDER BY due_date, c.name`,
      [householdId, startOfWeek, endOfWeek, startOfWeek, endOfWeek]
    );

    const formattedChores = chores.map((chore) => {
      // Use the computed due_date or fall back to deadline
      const dueDate = chore.due_date ? new Date(chore.due_date) : (chore.deadline ? new Date(chore.deadline) : null);
      
      // Determine status: use from database, or compute based on due date
      let status = chore.status || "Pending";
      if (dueDate && status === "Pending") {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const dueDateOnly = new Date(dueDate);
        dueDateOnly.setHours(0, 0, 0, 0);
        if (dueDateOnly < today) {
          status = "Overdue";
        }
      }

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
        dueDate: dueDate ? dueDate.toISOString().split("T")[0] : null, // YYYY-MM-DD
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

// PATCH /chores/:id/status - update only the status of a chore
router.patch("/:id/status", authenticateToken, async (req, res) => {
  const choreId = Number(req.params.id);
  if (!Number.isInteger(choreId) || choreId <= 0) {
    return res.status(400).json({ error: "invalid id" });
  }

  const { status } = req.body || {};

  if (!status) {
    return res.status(400).json({ error: "status is required" });
  }

  if (!STATUS.has(status)) {
    return res.status(400).json({
      error: "status must be 'Pending', 'In Progress', or 'Completed'",
    });
  }

  try {
    // Get user's household_id to verify the chore belongs to their household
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

    // Ensure the chore exists and belongs to the user's household
    const choresRows = await db.query(
      "SELECT id, name, assigned_to, deadline FROM chores WHERE id = ? AND household_id = ? LIMIT 1",
      [choreId, householdId]
    );
    
    if (choresRows.length === 0) {
      return res.status(404).json({ error: "chore not found" });
    }

    const chore = choresRows[0];

    // Update only the status
    await db.query(
      `UPDATE chores SET status = ? WHERE id = ? AND household_id = ?`,
      [status, choreId, householdId]
    );

    // Get assigned user info for response
    let assignedToUsername = null;
    if (chore.assigned_to) {
      const users = await db.query(
        "SELECT username FROM users WHERE id = ? LIMIT 1",
        [chore.assigned_to]
      );
      if (users.length > 0) {
        assignedToUsername = users[0].username;
      }
    }

    const updated = {
      id: String(choreId),
      title: chore.name,
      assignedTo: assignedToUsername,
      deadline: chore.deadline ? chore.deadline.toISOString().split("T")[0] : null,
      status,
    };

    return res.json({ data: updated });
  } catch (err) {
    console.error("Update chore status error:", err);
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
    // Get user's household_id to verify the chore belongs to their household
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

    // Ensure the chore exists
    const choresRows = await db.query(
      "SELECT id FROM chores WHERE id = ? AND household_id = ? LIMIT 1",
      [choreId, householdId]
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
      [title, assignedToId, status, deadline || null, choreId, householdId]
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
