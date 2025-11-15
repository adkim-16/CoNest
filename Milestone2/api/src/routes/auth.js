const { Router } = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const db = require("../db");
const { authenticateToken } = require("../middleware/auth");

const router = Router();

// Login endpoint
router.post("/login", async (req, res) => {
  const { username, password } = req.body || {};

  if (!username || !password) {
    return res
      .status(400)
      .json({ error: "username and password are required" });
  }

  try {
    // Find user by username or email
    const users = await db.query(
      "SELECT * FROM users WHERE username = ? OR email = ? LIMIT 1",
      [username, username]
    );

    if (users.length === 0) {
      return res.status(401).json({ error: "invalid credentials" });
    }

    const user = users[0];

    // Compare password with hashed password
    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      return res.status(401).json({ error: "invalid credentials" });
    }

    // Get household name for the user
    const householdMembers = await db.query(
      `SELECT h.name, h.id 
       FROM household_members hm 
       JOIN households h ON hm.household_id = h.id 
       WHERE hm.user_id = ? 
       LIMIT 1`,
      [user.id]
    );

    const householdName = householdMembers.length > 0 ? householdMembers[0].name : null;
    const householdId = householdMembers.length > 0 ? householdMembers[0].id : null;

    // Generate JWT token
    const token = jwt.sign(
      {
        id: user.id,
        username: user.username,
        email: user.email,
      },
      process.env.API_SECRET_KEY,
      { expiresIn: "24h" }
    );

    res.json({
      message: "login successful",
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        householdName: householdName,
        householdId: householdId,
      },
      token: token,
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "internal server error" });
  }
});

// Register endpoint
router.post("/register", async (req, res) => {
  const { username, email, password, firstName, lastName } = req.body || {};

  if (!username || !email || !password) {
    return res
      .status(400)
      .json({ error: "username, email, and password are required" });
  }

  // Basic password validation
  if (password.length < 6) {
    return res
      .status(400)
      .json({ error: "password must be at least 6 characters" });
  }

  try {
    // Check if username or email already exists
    const existingUsers = await db.query(
      "SELECT * FROM users WHERE username = ? OR email = ? LIMIT 1",
      [username, email]
    );

    if (existingUsers.length > 0) {
      return res
        .status(409)
        .json({ error: "username or email already exists" });
    }

    // Hash password
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // Insert new user
    const result = await db.query(
      "INSERT INTO users (username, email, password_hash, first_name, last_name) VALUES (?, ?, ?, ?, ?)",
      [username, email, passwordHash, firstName || null, lastName || null]
    );

    const newUserId = Number(result.insertId);

    // Generate JWT token for automatic login
    const token = jwt.sign(
      {
        id: newUserId,
        username: username,
        email: email,
      },
      process.env.API_SECRET_KEY,
      { expiresIn: "24h" }
    );

    res.status(201).json({
      message: "registration successful",
      user: {
        id: newUserId,
        username: username,
        email: email,
        firstName: firstName || null,
        lastName: lastName || null,
      },
      token: token,
    });
  } catch (err) {
    console.error("Registration error:", err);
    res.status(500).json({ error: "internal server error" });
  }
});

// Logout endpoint
router.post("/logout", authenticateToken, (req, res) => {
  res.json({ message: "logout successful" });
});

// Get current user info
router.get("/me", authenticateToken, async (req, res) => {
  try {
    const users = await db.query(
      "SELECT id, username, email, first_name, last_name, date_created FROM users WHERE id = ? LIMIT 1",
      [req.user.id]
    );

    if (users.length === 0) {
      return res.status(404).json({ error: "user not found" });
    }

    const user = users[0];

    // Get household name for the user
    const householdMembers = await db.query(
      `SELECT h.name, h.id 
       FROM household_members hm 
       JOIN households h ON hm.household_id = h.id 
       WHERE hm.user_id = ? 
       LIMIT 1`,
      [req.user.id]
    );

    const householdName = householdMembers.length > 0 ? householdMembers[0].name : null;
    const householdId = householdMembers.length > 0 ? householdMembers[0].id : null;

    res.json({
      id: user.id,
      username: user.username,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
      dateCreated: user.date_created,
      householdName: householdName,
      householdId: householdId,
    });
  } catch (err) {
    console.error("Get user error:", err);
    res.status(500).json({ error: "internal server error" });
  }
});

module.exports = router;
