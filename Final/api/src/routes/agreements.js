const { Router } = require("express");
const db = require("../db");
const { authenticateToken } = require("../middleware/auth");

const router = Router();

// GET /agreements - fetch agreements from the database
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

    // Check and add missing columns to agreements table
    const columnsToAdd = [
      { name: 'title', definition: "VARCHAR(100) DEFAULT ''" }, // Allow NULL initially for existing rows
      { name: 'description', definition: 'TEXT' },
      { name: 'date_created', definition: 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP' },
      { name: 'last_modified_at', definition: 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP' },
      { name: 'last_modified_by', definition: 'INT NULL' } // Allow NULL initially, can be updated later
    ];

    for (const column of columnsToAdd) {
      try {
        await db.query(`SELECT ${column.name} FROM agreements LIMIT 1`);
      } catch (err) {
        if (err.code === 'ER_BAD_FIELD_ERROR' && err.message.includes(column.name)) {
          console.log(`Adding missing ${column.name} column to agreements table...`);
          try {
            await db.query(`ALTER TABLE agreements ADD COLUMN ${column.name} ${column.definition}`);
            console.log(`Successfully added ${column.name} column`);
          } catch (alterErr) {
            if (alterErr.code !== 'ER_DUP_FIELDNAME') {
              console.error(`Error adding ${column.name} column:`, alterErr.message);
            }
          }
        }
      }
    }

    const rows = await db.query(
      `
      SELECT 
        a.id, 
        a.title, 
        a.description, 
        a.last_modified_at,
        a.date_created,
        u.username AS last_modified_by_username,
        u.first_name AS last_modified_by_first_name
      FROM agreements a
      LEFT JOIN users u ON a.last_modified_by = u.id
      WHERE a.household_id = ?
      ORDER BY a.id
      `,
      [householdId]
    );

    const agreements = rows.map((row) => ({
      id: String(row.id),
      title: row.title,
      description: row.description,
      lastModified: row.last_modified_at,
      dateCreated: row.date_created,
      lastModifiedBy: row.last_modified_by_first_name || row.last_modified_by_username || 'Unknown',
    }));

    res.json({ data: agreements });
  } catch (err) {
    console.error("Get agreements error:", err);
    console.error("Error details:", {
      message: err.message,
      stack: err.stack,
      code: err.code,
      errno: err.errno,
      sqlState: err.sqlState,
      sqlMessage: err.sqlMessage
    });
    
    // Return more detailed error in development
    const isDev = process.env.NODE_ENV !== 'production';
    res.status(500).json({ 
      error: "internal server error",
      ...(isDev && {
        message: err.message,
        sqlMessage: err.sqlMessage,
        code: err.code,
        hint: "Check if the 'agreements' table exists in the database. Run the schema migration if needed."
      })
    });
  }
});

// POST /agreements - create a new agreement
router.post("/", authenticateToken, async (req, res) => {
  const { title, description } = req.body || {};

  if (!title) {
    return res.status(400).json({ error: "title is required" });
  }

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
      return res.status(404).json({ error: "household not found" });
    }

    const householdId = householdMembers[0].household_id;

    const result = await db.query(
      `
      INSERT INTO agreements (household_id, title, description, last_modified_by)
      VALUES (?, ?, ?, ?)
      `,
      [householdId, title, description ?? null, req.user.id]
    );

    const newId = Number(result.insertId);

    const rows = await db.query(
      `SELECT id, title, description, last_modified_at FROM agreements WHERE id = ?`,
      [newId]
    );
    const agreement = rows[0];

    const newAgreement = {
      id: String(agreement.id),
      title: agreement.title,
      description: agreement.description,
      lastModified: agreement.last_modified_at,
    };

    return res
      .status(201)
      .location(`/api/agreements/${newAgreement.id}`)
      .json({ data: newAgreement });
  } catch (err) {
    console.error("Create agreement error:", err);
    res.status(500).json({ error: "internal server error" });
  }
});

// PUT /agreements/:id - update an agreement
router.put("/:id", authenticateToken, async (req, res) => {
  const agreementId = Number(req.params.id);
  if (!Number.isInteger(agreementId) || agreementId <= 0) {
    return res.status(400).json({ error: "invalid id" });
  }

  const { title, description } = req.body || {};

  if (!title) {
    return res.status(400).json({ error: "title is required" });
  }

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
      return res.status(404).json({ error: "household not found" });
    }

    const householdId = householdMembers[0].household_id;

    const rows = await db.query(
      `SELECT id FROM agreements WHERE id = ? AND household_id = ? LIMIT 1`,
      [agreementId, householdId]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: "agreement not found" });
    }

    await db.query(
      `
      UPDATE agreements
      SET title = ?, description = ?, last_modified_by = ?
      WHERE id = ? AND household_id = ?
      `,
      [title, description ?? null, req.user.id, agreementId, householdId]
    );

    const updatedRows = await db.query(
      `SELECT id, title, description, last_modified_at FROM agreements WHERE id = ?`,
      [agreementId]
    );
    const agreement = updatedRows[0];

    const updated = {
      id: String(agreement.id),
      title: agreement.title,
      description: agreement.description,
      lastModified: agreement.last_modified_at,
    };

    return res.json({ data: updated });
  } catch (err) {
    console.error("Update agreement error:", err);
    res.status(500).json({ error: "internal server error" });
  }
});

module.exports = router;
