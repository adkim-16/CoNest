const { Router } = require("express");
const db = require("../db");
const { authenticateToken } = require("../middleware/auth");

const router = Router();

const STATUS = new Set(["Pending", "In Progress", "Completed"]);
const PRIORITY = new Set(["low priority", "medium priority", "high priority"]);

// GET /tasks - fetch tasks from the database
router.get("/", authenticateToken, async (req, res) => {
  try {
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
      [1]
    );

    const tasks = rows.map((row) => ({
      id: String(row.id),
      title: row.name,
      description: row.description,
      priority: row.priority,
      status: row.status,
      assignedTo: row.assigned_to_username || null,
      createdBy: row.created_by_username || null,
      dateCreated: row.date_created,
      deadline: row.due_date ? row.due_date.toISOString().split("T")[0] : null,
    }));

    res.json({ data: tasks });
  } catch (err) {
    console.error("Get tasks error:", err);
    res.status(500).json({ error: "internal server error" });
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
        1,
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
    const existingRows = await db.query(
      "SELECT id FROM tasks WHERE id = ? AND household_id = ? LIMIT 1",
      [taskId, 1]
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
        1,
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
