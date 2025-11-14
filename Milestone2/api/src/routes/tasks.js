const { Router } = require("express");
const { tasks } = require("../data/tasks.js");
const { authenticateToken } = require("../middleware/auth");

const router = Router();

const STATUS = new Set(["Pending", "In Progress", "Completed"]);
const PRIORITY = new Set(["low priority", "medium priority", "high priority"]);

router.get("/", authenticateToken, (req, res) => {
  res.json({ data: tasks });
});

router.post("/", authenticateToken, (req, res) => {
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

  const currentDate = new Date().toISOString().split("T")[0];

  const newTask = {
    id: String(tasks.length + 1),
    title,
    description: description ?? null,
    priority: priority ?? "medium priority",
    status: status ?? "Pending",
    assignedTo,
    createdBy: createdBy ?? null,
    dateCreated: currentDate,
    deadline: deadline ?? null,
  };

  tasks.push(newTask);

  return res
    .status(201)
    .location(`/api/tasks/${newTask.id}`)
    .json({ data: newTask });
});

router.put("/:id", authenticateToken, (req, res) => {
  const idx = tasks.findIndex((t) => t.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "task not found" });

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

  const updated = {
    id: tasks[idx].id,
    title,
    description: description ?? null,
    priority: priority ?? "medium priority",
    status: status ?? "Pending",
    assignedTo,
    createdBy: createdBy ?? tasks[idx].createdBy,
    dateCreated: tasks[idx].dateCreated,
    deadline: deadline ?? null,
  };

  tasks[idx] = updated;
  return res.json({ data: updated });
});

module.exports = router;
