const { Router } = require("express");
const db = require("../db");
const { authenticateToken } = require("../middleware/auth");

const router = Router();

// Get all chores for the user's household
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

    // Get all chores for this household
    const chores = await db.query(
      `SELECT c.id, c.name, c.description, c.assigned_to, c.frequency, 
              c.last_assigned_date, c.date_created,
              u.first_name, u.last_name, u.username
       FROM chores c
       LEFT JOIN users u ON c.assigned_to = u.id
       WHERE c.household_id = ?
       ORDER BY c.last_assigned_date DESC, c.name`,
      [householdId]
    );

    const formattedChores = chores.map((chore) => ({
      id: chore.id,
      name: chore.name,
      description: chore.description,
      assignedTo: chore.assigned_to,
      assignedToName: chore.first_name 
        ? `${chore.first_name} ${chore.last_name || ''}`.trim() 
        : chore.username || null,
      frequency: chore.frequency,
      lastAssignedDate: chore.last_assigned_date,
      dateCreated: chore.date_created,
    }));

    res.json({ data: formattedChores });
  } catch (err) {
    console.error("Get chores error:", err);
    res.status(500).json({ error: "internal server error" });
  }
});

// Get current week chores
router.get("/current-week", authenticateToken, async (req, res) => {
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

    // Calculate current week range (Sunday to Saturday)
    const now = new Date();
    const dayOfWeek = now.getDay(); // 0 = Sunday, 6 = Saturday
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - dayOfWeek);
    startOfWeek.setHours(0, 0, 0, 0);
    
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);
    endOfWeek.setHours(23, 59, 59, 999);

    // Get chores assigned for the current week
    // For weekly chores, due date is 7 days after last_assigned_date
    const chores = await db.query(
      `SELECT c.id, c.name, c.description, c.assigned_to, c.frequency, 
              c.last_assigned_date, c.date_created,
              u.first_name, u.last_name, u.username,
              DATE_ADD(c.last_assigned_date, INTERVAL 7 DAY) as due_date
       FROM chores c
       LEFT JOIN users u ON c.assigned_to = u.id
       WHERE c.household_id = ?
         AND c.last_assigned_date IS NOT NULL
         AND DATE_ADD(c.last_assigned_date, INTERVAL 7 DAY) >= ?
         AND DATE_ADD(c.last_assigned_date, INTERVAL 7 DAY) <= ?
       ORDER BY due_date, c.name`,
      [householdId, startOfWeek, endOfWeek]
    );

    const formattedChores = chores.map((chore) => {
      const dueDate = new Date(chore.due_date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const dueDateOnly = new Date(dueDate);
      dueDateOnly.setHours(0, 0, 0, 0);
      
      // Determine status: for now, default to Pending (can be updated when completion tracking is added)
      // Status can be: "Pending", "Completed", "Overdue"
      const status = "Pending";

      return {
        id: chore.id,
        name: chore.name,
        description: chore.description,
        assignedTo: chore.assigned_to,
        assignedToName: chore.first_name 
          ? `${chore.first_name} ${chore.last_name || ''}`.trim() 
          : chore.username || "Unassigned",
        frequency: chore.frequency,
        lastAssignedDate: chore.last_assigned_date,
        dueDate: dueDate.toISOString().split('T')[0], // Format as YYYY-MM-DD
        status: status,
      };
    });

    res.json({ data: formattedChores });
  } catch (err) {
    console.error("Get current week chores error:", err);
    res.status(500).json({ error: "internal server error" });
  }
});

// Get chore assignment rules
router.get("/assignment-rules", authenticateToken, async (req, res) => {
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
      return res.json({
        frequency: "Weekly (every Sunday)",
        distributionMethod: "Random (no repeats)",
        nextAssignment: null,
      });
    }

    const householdId = householdMembers[0].household_id;

    // Get the most common frequency from chores
    const frequencyResult = await db.query(
      `SELECT frequency, COUNT(*) as count
       FROM chores
       WHERE household_id = ? AND frequency IS NOT NULL
       GROUP BY frequency
       ORDER BY count DESC
       LIMIT 1`,
      [householdId]
    );

    const frequency = frequencyResult.length > 0 && frequencyResult[0].frequency 
      ? `Weekly (every Sunday)` 
      : "Weekly (every Sunday)";

    // Calculate next assignment date (next Sunday)
    const now = new Date();
    const dayOfWeek = now.getDay(); // 0 = Sunday, 6 = Saturday
    const nextSunday = new Date(now);
    nextSunday.setDate(now.getDate() + (7 - dayOfWeek));
    nextSunday.setHours(0, 0, 0, 0);

    // Format next assignment date
    const nextAssignment = nextSunday.toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    });

    res.json({
      frequency: frequency,
      distributionMethod: "Random (no repeats)",
      nextAssignment: nextAssignment,
    });
  } catch (err) {
    console.error("Get assignment rules error:", err);
    res.status(500).json({ error: "internal server error" });
  }
});

// POST and PUT routes would need to be implemented with database operations
// Currently not implemented - using database for GET endpoints only

module.exports = router;
