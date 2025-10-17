const { Router } = require("express");
const { chores } = require("../data/chores.js");

const router = Router();

router.get("/", (req, res) => {
  res.json({ data: chores });
});

router.post("/", (req, res) => {
  const { title, assignedTo, deadline } = req.body || {};

  if (!title || !assignedTo) {
    res.status(400).json({ error: "title and assignedTo are required" });
  }

  const newChore = {
    id: String(chores.length + 1),
    title,
    assignedTo,
    deadline: deadline || null,
    done: false,
  };

  chores.push(newChore);

  res
    .status(201)
    .location(`/api/chores/${newChore.id}`)
    .json({ data: newChore });
});

module.exports = router;
