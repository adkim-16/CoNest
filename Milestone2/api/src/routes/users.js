const { Router } = require("express");
const db = require("../db");
const { authenticateToken } = require("../middleware/auth");

const router = Router();

// Get all users (requires authentication)
router.get("/", authenticateToken, async (req, res) => {
  try {
    const users = await db.query(
      'SELECT id, username, email, first_name, last_name, date_created FROM users'
    );

    const safeUsers = users.map((user) => ({
      id: user.id,
      username: user.username,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
      dateCreated: user.date_created,
    }));

    res.json({ data: safeUsers });
  } catch (err) {
    console.error('Get users error:', err);
    res.status(500).json({ error: "internal server error" });
  }
});

// Get user by ID (requires authentication)
router.get("/:id", authenticateToken, async (req, res) => {
  try {
    const users = await db.query(
      'SELECT id, username, email, first_name, last_name, date_created FROM users WHERE id = ? LIMIT 1',
      [req.params.id]
    );

    if (users.length === 0) {
      return res.status(404).json({ error: "user not found" });
    }

    const user = users[0];
    const safeUser = {
      id: user.id,
      username: user.username,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
      dateCreated: user.date_created,
    };

    res.json({ data: safeUser });
  } catch (err) {
    console.error('Get user error:', err);
    res.status(500).json({ error: "internal server error" });
  }
});

module.exports = router;
