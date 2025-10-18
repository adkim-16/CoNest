const { Router } = require("express");
const { users } = require("../data/users.js");

const router = Router();

// Get all users (excluding passwords for security)
router.get("/", (req, res) => {
  const safeUsers = users.map(user => ({
    id: user.id,
    username: user.username,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    dateCreated: user.dateCreated,
  }));
  
  res.json({ data: safeUsers });
});

// Get specific user by ID (excluding password)
router.get("/:id", (req, res) => {
  const user = users.find(u => u.id === req.params.id);
  
  if (!user) {
    return res.status(404).json({ error: "user not found" });
  }
  
  const safeUser = {
    id: user.id,
    username: user.username,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    dateCreated: user.dateCreated,
  };
  
  res.json({ data: safeUser });
});

module.exports = router;