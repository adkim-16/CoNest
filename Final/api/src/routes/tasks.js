const { Router } = require("express");
const db = require("../db");
const { authenticateToken } = require("../middleware/auth");

const router = Router();

const STATUS = new Set(["Pending", "In Progress", "Completed"]);
const PRIORITY = new Set(["low priority", "medium priority", "high priority"]);

// GET /tasks - fetch tasks from the database
router.get("/", authenticateToken, async (req, res) => {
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

    // Check and add missing columns to tasks table
    const columnsToAdd = [
      { name: 'priority', definition: "VARCHAR(20) DEFAULT 'medium priority'" },
      { name: 'status', definition: "VARCHAR(20) DEFAULT 'Pending'" },
      { name: 'description', definition: 'TEXT' },
      { name: 'due_date', definition: 'DATE' },
      { name: 'date_created', definition: 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP' },
      { name: 'created_by', definition: 'INT NULL' },
      { name: 'completed', definition: 'BOOLEAN DEFAULT FALSE' }
    ];

    for (const column of columnsToAdd) {
      try {
        await db.query(`SELECT ${column.name} FROM tasks LIMIT 1`);
      } catch (err) {
        if (err.code === 'ER_BAD_FIELD_ERROR' && err.message.includes(column.name)) {
          console.log(`Adding missing ${column.name} column to tasks table...`);
          try {
            await db.query(`ALTER TABLE tasks ADD COLUMN ${column.name} ${column.definition}`);
            console.log(`Successfully added ${column.name} column`);
          } catch (alterErr) {
            // Column might have been added by another request, or there's a different error
            if (alterErr.code !== 'ER_DUP_FIELDNAME') {
              console.error(`Error adding ${column.name} column:`, alterErr.message);
            }
          }
        }
      }
    }

    const rows = await db.query(
      `
      SELECT
        t.id,
        t.name,
        t.description,
        t.priority,
        t.status,
        t.due_date,
        t.date_created,
        au.username AS assigned_to_username,
        cu.username AS created_by_username
      FROM tasks t
      LEFT JOIN users au ON t.assigned_to = au.id
      LEFT JOIN users cu ON t.created_by = cu.id
      WHERE t.household_id = ?
      ORDER BY t.id
      `,
      [householdId]
    );

    const tasks = rows.map((row) => {
      // Handle date_created
      let dateCreated = null;
      if (row.date_created) {
        if (row.date_created instanceof Date) {
          dateCreated = row.date_created.toISOString();
        } else if (typeof row.date_created === 'string') {
          dateCreated = row.date_created;
        }
      }

      // Handle due_date - format as YYYY-MM-DD
      let deadline = null;
      if (row.due_date) {
        if (row.due_date instanceof Date) {
          deadline = row.due_date.toISOString().split("T")[0];
        } else if (typeof row.due_date === 'string') {
          // If it's already in YYYY-MM-DD format, use it; otherwise try to parse
          if (row.due_date.includes('T')) {
            deadline = row.due_date.split("T")[0];
          } else if (row.due_date.match(/^\d{4}-\d{2}-\d{2}$/)) {
            deadline = row.due_date;
          } else {
            // Try to parse as date
            const date = new Date(row.due_date);
            if (!isNaN(date.getTime())) {
              deadline = date.toISOString().split("T")[0];
            }
          }
        }
      }

      return {
        id: String(row.id),
        title: row.name,
        description: row.description,
        priority: row.priority,
        status: row.status,
        assignedTo: row.assigned_to_username || null,
        createdBy: row.created_by_username || null,
        dateCreated: dateCreated,
        deadline: deadline,
      };
    });

    res.json({ data: tasks });
  } catch (err) {
    console.error("Get tasks error:", err);
    console.error("Error details:", {
      message: err.message,
      stack: err.stack,
      code: err.code,
      errno: err.errno,
      sqlState: err.sqlState,
      sqlMessage: err.sqlMessage
    });
    
    // Return more detailed error in development
    const isDev = process.env.NODE_ENV !== 'production';
    res.status(500).json({ 
      error: "internal server error",
      ...(isDev && {
        message: err.message,
        sqlMessage: err.sqlMessage,
        code: err.code,
        hint: "Check if the 'tasks' table exists in the database. Run the schema migration if needed."
      })
    });
  }
});

// POST /tasks - create a new task
router.post("/", authenticateToken, async (req, res) => {
  const {
    title,
    description,
    priority,
    status,
    assignedTo,
    createdBy,
    deadline,
  } = req.body || {};

  if (!title || !assignedTo) {
    return res.status(400).json({ error: "title and assignedTo are required" });
  }

  if (status && !STATUS.has(status)) {
    return res.status(400).json({
      error: "status must be 'Pending', 'In Progress', or 'Completed'",
    });
  }

  if (priority && !PRIORITY.has(priority)) {
    return res.status(400).json({
      error:
        "priority must be 'low priority', 'medium priority', or 'high priority'",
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

    const assignedUsers = await db.query(
      "SELECT id FROM users WHERE username = ? LIMIT 1",
      [assignedTo]
    );
    if (assignedUsers.length === 0) {
      return res.status(400).json({ error: "assignedTo user not found" });
    }

    const assignedToId = assignedUsers[0].id;

    let createdById = null;
    if (createdBy) {
      const creators = await db.query(
        "SELECT id FROM users WHERE username = ? LIMIT 1",
        [createdBy]
      );
      if (creators.length === 0) {
        return res.status(400).json({ error: "createdBy user not found" });
      }
      createdById = creators[0].id;
    }

    const effectivePriority = priority ?? "medium priority";
    const effectiveStatus = status ?? "Pending";
    const completed = effectiveStatus === "Completed";

    const result = await db.query(
      `
      INSERT INTO tasks (household_id, name, description, priority, status, assigned_to, created_by, completed, due_date)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        householdId,
        title,
        description ?? null,
        effectivePriority,
        effectiveStatus,
        assignedToId,
        createdById,
        completed,
        deadline || null,
      ]
    );

    const newId = Number(result.insertId);

    const rows = await db.query(
      `
      SELECT
        t.id,
        t.name,
        t.description,
        t.priority,
        t.status,
        t.due_date,
        t.date_created,
        au.username AS assigned_to_username,
        cu.username AS created_by_username
      FROM tasks t
      LEFT JOIN users au ON t.assigned_to = au.id
      LEFT JOIN users cu ON t.created_by = cu.id
      WHERE t.id = ?
      `,
      [newId]
    );

    const task = rows[0];

    const newTask = {
      id: String(task.id),
      title: task.name,
      description: task.description,
      priority: task.priority,
      status: task.status,
      assignedTo: task.assigned_to_username || null,
      createdBy: task.created_by_username || null,
      dateCreated: task.date_created,
      deadline: task.due_date ? task.due_date.toISOString().split("T")[0] : null,
    };

    return res
      .status(201)
      .location(`/api/tasks/${newTask.id}`)
      .json({ data: newTask });
  } catch (err) {
    console.error("Create task error:", err);
    res.status(500).json({ error: "internal server error" });
  }
});

// PUT /tasks/:id - update a task
router.put("/:id", authenticateToken, async (req, res) => {
  const taskId = Number(req.params.id);
  if (!Number.isInteger(taskId) || taskId <= 0) {
    return res.status(400).json({ error: "invalid id" });
  }

  const {
    title,
    description,
    priority,
    status,
    assignedTo,
    createdBy,
    deadline,
  } = req.body || {};

  if (!title || !assignedTo) {
    return res.status(400).json({ error: "title and assignedTo are required" });
  }

  if (status && !STATUS.has(status)) {
    return res.status(400).json({
      error: "status must be 'Pending', 'In Progress', or 'Completed'",
    });
  }

  if (priority && !PRIORITY.has(priority)) {
    return res.status(400).json({
      error:
        "priority must be 'low priority', 'medium priority', or 'high priority'",
    });
  }

  try {
    // Get user's household_id to verify the task belongs to their household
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

    const existingRows = await db.query(
      "SELECT id FROM tasks WHERE id = ? AND household_id = ? LIMIT 1",
      [taskId, householdId]
    );
    if (existingRows.length === 0) {
      return res.status(404).json({ error: "task not found" });
    }

    const assignedUsers = await db.query(
      "SELECT id FROM users WHERE username = ? LIMIT 1",
      [assignedTo]
    );
    if (assignedUsers.length === 0) {
      return res.status(400).json({ error: "assignedTo user not found" });
    }
    const assignedToId = assignedUsers[0].id;

    let createdById = null;
    if (createdBy) {
      const creators = await db.query(
        "SELECT id FROM users WHERE username = ? LIMIT 1",
        [createdBy]
      );
      if (creators.length === 0) {
        return res.status(400).json({ error: "createdBy user not found" });
      }
      createdById = creators[0].id;
    }

    const effectivePriority = priority ?? "medium priority";
    const effectiveStatus = status ?? "Pending";
    const completed = effectiveStatus === "Completed";

    await db.query(
      `
      UPDATE tasks
      SET name = ?,
          description = ?,
          priority = ?,
          status = ?,
          assigned_to = ?,
          created_by = ?,
          completed = ?,
          due_date = ?
      WHERE id = ? AND household_id = ?
      `,
      [
        title,
        description ?? null,
        effectivePriority,
        effectiveStatus,
        assignedToId,
        createdById,
        completed,
        deadline || null,
        taskId,
        householdId,
      ]
    );

    const rows = await db.query(
      `
      SELECT
        t.id,
        t.name,
        t.description,
        t.priority,
        t.status,
        t.due_date,
        t.date_created,
        au.username AS assigned_to_username,
        cu.username AS created_by_username
      FROM tasks t
      LEFT JOIN users au ON t.assigned_to = au.id
      LEFT JOIN users cu ON t.created_by = cu.id
      WHERE t.id = ?
      `,
      [taskId]
    );

    const task = rows[0];

    const updated = {
      id: String(task.id),
      title: task.name,
      description: task.description,
      priority: task.priority,
      status: task.status,
      assignedTo: task.assigned_to_username || null,
      createdBy: task.created_by_username || null,
      dateCreated: task.date_created,
      deadline: task.due_date ? task.due_date.toISOString().split("T")[0] : null,
    };

    return res.json({ data: updated });
  } catch (err) {
    console.error("Update task error:", err);
    res.status(500).json({ error: "internal server error" });
  }
});

module.exports = router;
