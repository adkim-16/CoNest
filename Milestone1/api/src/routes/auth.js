const { Router } = require("express");
const { users } = require("../data/users.js");

const router = Router();

const sessions = new Map();

router.post("/login", (req, res) => {
  const { username, password } = req.body || {};

  if (!username || !password) {
    return res
      .status(400)
      .json({ error: "username and password are required" });
  }

  const user = users.find(
    (u) => u.username === username || u.email === username
  );

  if (!user) {
    return res.status(401).json({ error: "invalid credentials" });
  }

  if (user.password !== password) {
    return res.status(401).json({ error: "invalid credentials" });
  }

  const sessionId = `session_${Date.now()}_${Math.random()}`;
  sessions.set(sessionId, {
    userId: user.id,
    username: user.username,
    loginTime: new Date().toISOString(),
  });

  res.json({
    message: "login successful",
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
    },
    sessionId: sessionId,
  });
});

router.post("/register", (req, res) => {
  const { username, email, password, firstName, lastName } = req.body || {};

  if (!username || !email || !password) {
    return res
      .status(400)
      .json({ error: "username, email, and password are required" });
  }

  const existingUser = users.find(
    (u) => u.username === username || u.email === email
  );

  if (existingUser) {
    return res.status(409).json({ error: "username or email already exists" });
  }

  const newUser = {
    id: String(users.length + 1),
    username,
    email,
    firstName: firstName || null,
    lastName: lastName || null,
    password: password,
    dateCreated: new Date().toISOString(),
  };

  users.push(newUser);

  res.status(201).json({
    message: "registration successful",
    user: {
      id: newUser.id,
      username: newUser.username,
      email: newUser.email,
      firstName: newUser.firstName,
      lastName: newUser.lastName,
      dateCreated: newUser.dateCreated,
    },
  });
});

router.post("/logout", (req, res) => {
  const { sessionId } = req.body || {};

  if (!sessionId) {
    return res.status(400).json({ error: "sessionId is required" });
  }

  const sessionExists = sessions.delete(sessionId);

  if (!sessionExists) {
    return res.status(404).json({ error: "session not found" });
  }

  res.json({ message: "logout successful" });
});

module.exports = router;
