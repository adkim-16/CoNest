const { Router } = require("express");
const db = require("../db");
const { authenticateToken } = require("../middleware/auth");

const router = Router();

// Get all users in the same household (requires authentication)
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

    // Only return users in the same household
    const users = await db.query(
      `SELECT u.id, u.username, u.email, u.first_name, u.last_name, u.date_created
       FROM users u
       INNER JOIN household_members hm ON u.id = hm.user_id
       WHERE hm.household_id = ?
       ORDER BY u.first_name, u.username`,
      [householdId]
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

// Generate a random invite code
function generateInviteCode() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = 'HOUSE-';
  for (let i = 0; i < 4; i++) {
    const randomIndex = Math.floor(Math.random() * chars.length);
    code += chars[randomIndex];
  }
  return code;
}

// Get household members for current user's household (must be before /:id route)
router.get("/household/members", authenticateToken, async (req, res) => {
  try {
    // Check and add role column to household_members if missing
    try {
      await db.query("SELECT role FROM household_members LIMIT 1");
    } catch (err) {
      if (err.code === 'ER_BAD_FIELD_ERROR' && err.message.includes('role')) {
        console.log('Adding missing role column to household_members table...');
        try {
          await db.query(`ALTER TABLE household_members ADD COLUMN role VARCHAR(20) DEFAULT 'member'`);
          console.log('Successfully added role column');
        } catch (alterErr) {
          if (alterErr.code !== 'ER_DUP_FIELDNAME') {
            console.error('Error adding role column:', alterErr.message);
          }
        }
      }
    }

    // Check and add created_by column to households if missing
    try {
      await db.query("SELECT created_by FROM households LIMIT 1");
    } catch (err) {
      if (err.code === 'ER_BAD_FIELD_ERROR' && err.message.includes('created_by')) {
        console.log('Adding missing created_by column to households table...');
        try {
          await db.query(`ALTER TABLE households ADD COLUMN created_by INT NULL`);
          console.log('Successfully added created_by column');
        } catch (alterErr) {
          if (alterErr.code !== 'ER_DUP_FIELDNAME') {
            console.error('Error adding created_by column:', alterErr.message);
          }
        }
      }
    }

    // First, get the user's household_id and role
    const householdMembers = await db.query(
      `SELECT household_id, role 
       FROM household_members 
       WHERE user_id = ? 
       LIMIT 1`,
      [req.user.id]
    );

    if (householdMembers.length === 0) {
      return res.json({ 
        householdName: null,
        householdId: null,
        inviteCode: null,
        currentUserRole: null,
        memberCount: 0,
        members: [] 
      });
    }

    const householdId = householdMembers[0].household_id;
    const currentUserRole = householdMembers[0].role || 'member';

    // Check and add invite_code column if missing
    try {
      await db.query("SELECT invite_code FROM households LIMIT 1");
    } catch (err) {
      if (err.code === 'ER_BAD_FIELD_ERROR' && err.message.includes('invite_code')) {
        console.log('Adding missing invite_code column to households table...');
        try {
          await db.query(`ALTER TABLE households ADD COLUMN invite_code VARCHAR(20) UNIQUE`);
          console.log('Successfully added invite_code column');
        } catch (alterErr) {
          if (alterErr.code !== 'ER_DUP_FIELDNAME') {
            console.error('Error adding invite_code column:', alterErr.message);
          }
        }
      }
    }

    // Get household name, invite code, and creator
    const households = await db.query(
      "SELECT name, invite_code, created_by FROM households WHERE id = ? LIMIT 1",
      [householdId]
    );

    const householdName = households.length > 0 ? households[0].name : null;
    const householdCreatorId = households.length > 0 ? households[0].created_by : null;
    let inviteCode = households.length > 0 ? households[0].invite_code : null;
    
    // Generate invite code if it doesn't exist
    if (!inviteCode) {
      let newCode;
      let isUnique = false;
      let attempts = 0;
      
      // Try to generate a unique code (max 10 attempts)
      while (!isUnique && attempts < 10) {
        newCode = generateInviteCode();
        const existing = await db.query(
          "SELECT id FROM households WHERE invite_code = ? LIMIT 1",
          [newCode]
        );
        if (existing.length === 0) {
          isUnique = true;
        }
        attempts++;
      }
      
      if (isUnique) {
        await db.query(
          "UPDATE households SET invite_code = ? WHERE id = ?",
          [newCode, householdId]
        );
        inviteCode = newCode;
      }
    }

    // If household has a creator but no admin, set creator as admin
    if (householdCreatorId) {
      const creatorMember = await db.query(
        "SELECT role FROM household_members WHERE user_id = ? AND household_id = ? LIMIT 1",
        [householdCreatorId, householdId]
      );
      if (creatorMember.length > 0 && creatorMember[0].role !== 'admin') {
        await db.query(
          "UPDATE household_members SET role = 'admin' WHERE user_id = ? AND household_id = ?",
          [householdCreatorId, householdId]
        );
        // Update currentUserRole if the current user is the creator
        if (req.user.id === householdCreatorId) {
          currentUserRole = 'admin';
        }
      }
    }

    // Get all members of this household with their roles
    const members = await db.query(
      `SELECT u.id, u.username, u.email, u.first_name, u.last_name, u.date_created, hm.role
       FROM household_members hm
       JOIN users u ON hm.user_id = u.id
       WHERE hm.household_id = ?
       ORDER BY 
         CASE WHEN hm.role = 'admin' THEN 0 ELSE 1 END,
         u.first_name, u.username`,
      [householdId]
    );

    const formattedMembers = members.map((member) => ({
      id: member.id,
      username: member.username,
      email: member.email,
      firstName: member.first_name,
      lastName: member.last_name,
      dateCreated: member.date_created,
      role: member.role || 'member',
      isCreator: member.id === householdCreatorId,
    }));

    res.json({
      householdName: householdName,
      householdId: householdId,
      inviteCode: inviteCode,
      currentUserRole: currentUserRole,
      memberCount: formattedMembers.length,
      members: formattedMembers,
    });
  } catch (err) {
    console.error("Get household members error:", err);
    res.status(500).json({ error: "internal server error" });
  }
});

// Join household using invite code
router.post("/household/join", authenticateToken, async (req, res) => {
  const { inviteCode } = req.body || {};

  if (!inviteCode) {
    return res.status(400).json({ error: "inviteCode is required" });
  }

  try {
    // Check if invite_code column exists
    try {
      await db.query("SELECT invite_code FROM households LIMIT 1");
    } catch (err) {
      if (err.code === 'ER_BAD_FIELD_ERROR' && err.message.includes('invite_code')) {
        console.log('Adding missing invite_code column to households table...');
        try {
          await db.query(`ALTER TABLE households ADD COLUMN invite_code VARCHAR(20) UNIQUE`);
          console.log('Successfully added invite_code column');
        } catch (alterErr) {
          if (alterErr.code !== 'ER_DUP_FIELDNAME') {
            console.error('Error adding invite_code column:', alterErr.message);
          }
        }
      }
    }

    // Find household by invite code
    const households = await db.query(
      "SELECT id, name FROM households WHERE invite_code = ? LIMIT 1",
      [inviteCode]
    );

    if (households.length === 0) {
      return res.status(404).json({ error: "invalid invite code" });
    }

    const householdId = households[0].id;

    // Check if user is already in a household
    const existingMembership = await db.query(
      "SELECT household_id FROM household_members WHERE user_id = ? LIMIT 1",
      [req.user.id]
    );

    if (existingMembership.length > 0) {
      return res.status(400).json({ 
        error: "user is already a member of a household" 
      });
    }

    // Check if user is already in this household
    const alreadyMember = await db.query(
      "SELECT id FROM household_members WHERE user_id = ? AND household_id = ? LIMIT 1",
      [req.user.id, householdId]
    );

    if (alreadyMember.length > 0) {
      return res.status(400).json({ 
        error: "user is already a member of this household" 
      });
    }

    // Add user to household as a member (not admin)
    await db.query(
      "INSERT INTO household_members (household_id, user_id, role) VALUES (?, ?, 'member')",
      [householdId, req.user.id]
    );

    res.json({
      message: "successfully joined household",
      householdId: householdId,
      householdName: households[0].name,
    });
  } catch (err) {
    console.error("Join household error:", err);
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: "user is already a member of this household" });
    }
    res.status(500).json({ error: "internal server error" });
  }
});

// Helper function to check if user is admin
async function isAdmin(userId, householdId) {
  try {
    const result = await db.query(
      "SELECT role FROM household_members WHERE user_id = ? AND household_id = ? LIMIT 1",
      [userId, householdId]
    );
    return result.length > 0 && result[0].role === 'admin';
  } catch (err) {
    return false;
  }
}

// Remove member from household (admin only)
router.delete("/household/members/:memberId", authenticateToken, async (req, res) => {
  const memberId = Number(req.params.memberId);
  
  if (!Number.isInteger(memberId) || memberId <= 0) {
    return res.status(400).json({ error: "invalid member id" });
  }

  try {
    // Get current user's household
    const userHousehold = await db.query(
      "SELECT household_id FROM household_members WHERE user_id = ? LIMIT 1",
      [req.user.id]
    );

    if (userHousehold.length === 0) {
      return res.status(404).json({ error: "user is not in a household" });
    }

    const householdId = userHousehold[0].household_id;

    // Check if current user is admin
    const userIsAdmin = await isAdmin(req.user.id, householdId);
    if (!userIsAdmin) {
      return res.status(403).json({ error: "only admins can remove members" });
    }

    // Check if trying to remove self
    if (memberId === req.user.id) {
      return res.status(400).json({ error: "cannot remove yourself" });
    }

    // Get member's role
    const memberInfo = await db.query(
      "SELECT role FROM household_members WHERE user_id = ? AND household_id = ? LIMIT 1",
      [memberId, householdId]
    );

    if (memberInfo.length === 0) {
      return res.status(404).json({ error: "member not found in household" });
    }

    // Prevent removing the household creator
    const household = await db.query(
      "SELECT created_by FROM households WHERE id = ? LIMIT 1",
      [householdId]
    );
    if (household.length > 0 && household[0].created_by === memberId) {
      return res.status(400).json({ error: "cannot remove the household creator" });
    }

    // Remove member
    await db.query(
      "DELETE FROM household_members WHERE user_id = ? AND household_id = ?",
      [memberId, householdId]
    );

    res.json({ message: "member removed successfully" });
  } catch (err) {
    console.error("Remove member error:", err);
    res.status(500).json({ error: "internal server error" });
  }
});

// Update member role (admin only)
router.put("/household/members/:memberId/role", authenticateToken, async (req, res) => {
  const memberId = Number(req.params.memberId);
  const { role } = req.body || {};

  if (!Number.isInteger(memberId) || memberId <= 0) {
    return res.status(400).json({ error: "invalid member id" });
  }

  if (!role || (role !== 'admin' && role !== 'member')) {
    return res.status(400).json({ error: "role must be 'admin' or 'member'" });
  }

  try {
    // Get current user's household
    const userHousehold = await db.query(
      "SELECT household_id FROM household_members WHERE user_id = ? LIMIT 1",
      [req.user.id]
    );

    if (userHousehold.length === 0) {
      return res.status(404).json({ error: "user is not in a household" });
    }

    const householdId = userHousehold[0].household_id;

    // Check if current user is admin
    const userIsAdmin = await isAdmin(req.user.id, householdId);
    if (!userIsAdmin) {
      return res.status(403).json({ error: "only admins can change member roles" });
    }

    // Check if member exists in household
    const memberInfo = await db.query(
      "SELECT role FROM household_members WHERE user_id = ? AND household_id = ? LIMIT 1",
      [memberId, householdId]
    );

    if (memberInfo.length === 0) {
      return res.status(404).json({ error: "member not found in household" });
    }

    // Prevent demoting the household creator
    const household = await db.query(
      "SELECT created_by FROM households WHERE id = ? LIMIT 1",
      [householdId]
    );
    if (household.length > 0 && household[0].created_by === memberId && role === 'member') {
      return res.status(400).json({ error: "cannot demote the household creator" });
    }

    // Update role
    await db.query(
      "UPDATE household_members SET role = ? WHERE user_id = ? AND household_id = ?",
      [role, memberId, householdId]
    );

    res.json({ message: "member role updated successfully" });
  } catch (err) {
    console.error("Update member role error:", err);
    res.status(500).json({ error: "internal server error" });
  }
});

// Create a new household (sets creator as admin)
router.post("/household/create", authenticateToken, async (req, res) => {
  const { name } = req.body || {};

  if (!name) {
    return res.status(400).json({ error: "household name is required" });
  }

  try {
    // Check if user is already in a household
    const existingMembership = await db.query(
      "SELECT household_id FROM household_members WHERE user_id = ? LIMIT 1",
      [req.user.id]
    );

    if (existingMembership.length > 0) {
      return res.status(400).json({ 
        error: "user is already a member of a household" 
      });
    }

    // Check and add created_by column if missing
    try {
      await db.query("SELECT created_by FROM households LIMIT 1");
    } catch (err) {
      if (err.code === 'ER_BAD_FIELD_ERROR' && err.message.includes('created_by')) {
        console.log('Adding missing created_by column to households table...');
        try {
          await db.query(`ALTER TABLE households ADD COLUMN created_by INT NULL`);
          console.log('Successfully added created_by column');
        } catch (alterErr) {
          if (alterErr.code !== 'ER_DUP_FIELDNAME') {
            console.error('Error adding created_by column:', alterErr.message);
          }
        }
      }
    }

    // Check and add role column if missing
    try {
      await db.query("SELECT role FROM household_members LIMIT 1");
    } catch (err) {
      if (err.code === 'ER_BAD_FIELD_ERROR' && err.message.includes('role')) {
        console.log('Adding missing role column to household_members table...');
        try {
          await db.query(`ALTER TABLE household_members ADD COLUMN role VARCHAR(20) DEFAULT 'member'`);
          console.log('Successfully added role column');
        } catch (alterErr) {
          if (alterErr.code !== 'ER_DUP_FIELDNAME') {
            console.error('Error adding role column:', alterErr.message);
          }
        }
      }
    }

    // Create household
    const householdResult = await db.query(
      "INSERT INTO households (name, created_by) VALUES (?, ?)",
      [name, req.user.id]
    );

    const householdId = Number(householdResult.insertId);

    // Generate invite code
    let inviteCode;
    let isUnique = false;
    let attempts = 0;
    
    while (!isUnique && attempts < 10) {
      inviteCode = generateInviteCode();
      const existing = await db.query(
        "SELECT id FROM households WHERE invite_code = ? LIMIT 1",
        [inviteCode]
      );
      if (existing.length === 0) {
        isUnique = true;
      }
      attempts++;
    }
    
    if (isUnique) {
      await db.query(
        "UPDATE households SET invite_code = ? WHERE id = ?",
        [inviteCode, householdId]
      );
    }

    // Add creator as admin
    await db.query(
      "INSERT INTO household_members (household_id, user_id, role) VALUES (?, ?, 'admin')",
      [householdId, req.user.id]
    );

    res.status(201).json({
      message: "household created successfully",
      householdId: householdId,
      householdName: name,
      inviteCode: inviteCode,
    });
  } catch (err) {
    console.error("Create household error:", err);
    res.status(500).json({ error: "internal server error" });
  }
});

// Update current user's profile (name + email)
router.put("/me", authenticateToken, async (req, res) => {
  const { name, email } = req.body || {};

  if (!name || !email) {
    return res.status(400).json({ error: "name and email are required" });
  }

  const trimmedName = name.trim();
  const parts = trimmedName.split(/\s+/);
  const firstName = parts[0] || null;
  const lastName = parts.length > 1 ? parts.slice(1).join(' ') : null;

  const emailRegex = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ error: "invalid email format" });
  }

  try {
    // Ensure email is unique
    const existing = await db.query(
      "SELECT id FROM users WHERE email = ? AND id <> ? LIMIT 1",
      [email, req.user.id]
    );
    if (existing.length > 0) {
      return res.status(409).json({ error: "email already in use" });
    }

    await db.query(
      "UPDATE users SET first_name = ?, last_name = ?, email = ? WHERE id = ?",
      [firstName, lastName, email, req.user.id]
    );

    const users = await db.query(
      'SELECT id, username, email, first_name, last_name, date_created FROM users WHERE id = ? LIMIT 1',
      [req.user.id]
    );

    if (users.length === 0) {
      return res.status(404).json({ error: "user not found" });
    }

    const user = users[0];

    return res.json({
      id: user.id,
      username: user.username,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
      dateCreated: user.date_created,
    });
  } catch (err) {
    console.error("Update current user error:", err);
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
