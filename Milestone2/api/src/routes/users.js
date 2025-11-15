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

// Get household members for current user's household (must be before /:id route)
router.get("/household/members", authenticateToken, async (req, res) => {
  try {
    // First, get the user's household_id
    const householdMembers = await db.query(
      `SELECT household_id 
       FROM household_members 
       WHERE user_id = ? 
       LIMIT 1`,
      [req.user.id]
    );

    if (householdMembers.length === 0) {
      return res.json({ 
        householdName: null,
        memberCount: 0,
        members: [] 
      });
    }

    const householdId = householdMembers[0].household_id;

    // Get household name
    const households = await db.query(
      "SELECT name FROM households WHERE id = ? LIMIT 1",
      [householdId]
    );

    const householdName = households.length > 0 ? households[0].name : null;

    // Get all members of this household
    const members = await db.query(
      `SELECT u.id, u.username, u.email, u.first_name, u.last_name, u.date_created
       FROM household_members hm
       JOIN users u ON hm.user_id = u.id
       WHERE hm.household_id = ?
       ORDER BY u.first_name, u.username`,
      [householdId]
    );

    const formattedMembers = members.map((member) => ({
      id: member.id,
      username: member.username,
      email: member.email,
      firstName: member.first_name,
      lastName: member.last_name,
      dateCreated: member.date_created,
    }));

    res.json({
      householdName: householdName,
      householdId: householdId,
      memberCount: formattedMembers.length,
      members: formattedMembers,
    });
  } catch (err) {
    console.error("Get household members error:", err);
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
