const { Router } = require("express");
const db = require("../db");
const { authenticateToken } = require("../middleware/auth");

const router = Router();

const STATUS = new Set(["Expiring Soon", "Expired"]);

const TAG = new Set(["Food", "Household", "Personal"]);

// GET /supplies - fetch supplies from the database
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

    // Get is_shared filter from query parameter (optional)
    const isShared = req.query.shared === 'true' ? true : req.query.shared === 'false' ? false : null;

    let query = `
      SELECT
        s.id,
        s.name,
        s.tag,
        s.is_shared,
        s.purchase_date,
        s.expiration_date,
        u.username AS owner_username,
        u.first_name,
        u.last_name
      FROM supplies s
      LEFT JOIN users u ON s.owner_id = u.id
      WHERE s.household_id = ?
    `;
    
    const params = [householdId];
    
    if (isShared !== null) {
      query += ` AND s.is_shared = ?`;
      params.push(isShared);
      
      // If filtering for personal items (shared=false), also filter by current user
      if (isShared === false) {
        query += ` AND s.owner_id = ?`;
        params.push(req.user.id);
      }
    }
    
    query += ` ORDER BY s.date_created DESC, s.name`;

    const rows = await db.query(query, params);

    const supplies = rows.map((row) => {
      // Calculate status based on expiration date
      let status = null;
      if (row.expiration_date) {
        const expDate = new Date(row.expiration_date);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const expDateOnly = new Date(expDate);
        expDateOnly.setHours(0, 0, 0, 0);
        
        const daysUntilExpiry = Math.ceil((expDateOnly - today) / (1000 * 60 * 60 * 24));
        if (daysUntilExpiry < 0) {
          status = "Expired";
        } else if (daysUntilExpiry <= 7) {
          status = "Expiring Soon";
        }
      }
      
      // Get tag from database, or infer from is_shared
      let tag = row.tag;
      if (!tag) {
        // If no tag, infer from is_shared: if not shared, it's Personal
        tag = row.is_shared ? 'Household' : 'Personal';
      }
      
      return {
        id: String(row.id),
        title: row.name,
        tag: tag,
        status: status,
        isShared: row.is_shared ? true : false,
        addedBy: row.first_name
          ? `${row.first_name} ${row.last_name || ''}`.trim()
          : row.owner_username || null,
        addedByUsername: row.owner_username || null,
        purchaseDate: row.purchase_date
          ? row.purchase_date.toISOString().split("T")[0]
          : null,
        expDate: row.expiration_date
          ? row.expiration_date.toISOString().split("T")[0]
          : null,
      };
    });

    res.json({ data: supplies });
  } catch (err) {
    console.error("Get supplies error:", err);
    res.status(500).json({ error: "internal server error" });
  }
});

// GET /supplies/summary - get supplies summary (shared count, personal count)
router.get("/summary", authenticateToken, async (req, res) => {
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
        sharedItemsCount: 0,
        personalItemsCount: 0,
      });
    }

    const householdId = householdMembers[0].household_id;

    // Count shared items
    const sharedCount = await db.query(
      `SELECT COUNT(*) as count
       FROM supplies
       WHERE household_id = ? AND is_shared = TRUE`,
      [householdId]
    );

    // Count personal items (for current user)
    const personalCount = await db.query(
      `SELECT COUNT(*) as count
       FROM supplies
       WHERE household_id = ? AND is_shared = FALSE AND owner_id = ?`,
      [householdId, req.user.id]
    );

    return res.json({
      sharedItemsCount: sharedCount[0]?.count ? Number(sharedCount[0].count) : 0,
      personalItemsCount: personalCount[0]?.count ? Number(personalCount[0].count) : 0,
    });
  } catch (err) {
    console.error("Get supplies summary error:", err);
    res.status(500).json({ error: "internal server error" });
  }
});

// POST /supplies - create a new supply
router.post("/", authenticateToken, async (req, res) => {
  const { title, tag, status, addedBy, purchaseDate, expDate } = req.body || {};
  if (!title || !tag || !addedBy) {
    return res
      .status(400)
      .json({ error: "title, tag, and addedBy are required" });
  }

  if (tag && !TAG.has(tag)) {
    return res.status(400).json({
      error: "tag must be 'Food', 'Household', or 'Personal'",
    });
  }

  if (status !== null && typeof status !== "undefined" && !STATUS.has(status)) {
    return res.status(400).json({
      error: "status must be 'Expiring Soon' or 'Expired' (or null)",
    });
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

    const users = await db.query(
      "SELECT id FROM users WHERE username = ? LIMIT 1",
      [addedBy]
    );
    if (users.length === 0) {
      return res.status(400).json({ error: "addedBy user not found" });
    }

    const ownerId = users[0].id;

    const result = await db.query(
      `
      INSERT INTO supplies (household_id, name, owner_id, tag, is_shared, purchase_date, expiration_date)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      `,
      [
        householdId,
        title,
        ownerId,
        tag,
        tag !== 'Personal', // Shared if not Personal tag
        purchaseDate || null,
        expDate || null,
      ]
    );

    const newId = Number(result.insertId);

    const newSupply = {
      id: String(newId),
      title,
      tag,
      status: status ?? null,
      addedBy,
      purchaseDate: purchaseDate ?? null,
      expDate: expDate ?? null,
    };

    return res.status(201).json({ data: newSupply });
  } catch (err) {
    console.error("Create supply error:", err);
    res.status(500).json({ error: "internal server error" });
  }
});

// PUT /supplies/:id - update an existing supply
router.put("/:id", authenticateToken, async (req, res) => {
  const supplyId = Number(req.params.id);
  if (!Number.isInteger(supplyId) || supplyId <= 0) {
    return res.status(400).json({ error: "invalid id" });
  }

  const { title, tag, status, addedBy, purchaseDate, expDate } = req.body || {};

  if (!title || !tag || !addedBy) {
    return res
      .status(400)
      .json({ error: "title, tag, and addedBy are required" });
  }

  if (!TAG.has(tag)) {
    return res
      .status(400)
      .json({ error: "tag must be 'Food', 'Household', or 'Personal'" });
  }

  if (status !== null && typeof status !== "undefined" && !STATUS.has(status)) {
    return res
      .status(400)
      .json({ error: "status must be 'Expiring Soon' or 'Expired' (or null)" });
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

    const existingRows = await db.query(
      "SELECT id FROM supplies WHERE id = ? AND household_id = ? LIMIT 1",
      [supplyId, householdId]
    );
    if (existingRows.length === 0) {
      return res.status(404).json({ error: "supply not found" });
    }

    const users = await db.query(
      "SELECT id FROM users WHERE username = ? LIMIT 1",
      [addedBy]
    );
    if (users.length === 0) {
      return res.status(400).json({ error: "addedBy user not found" });
    }
    const ownerId = users[0].id;

    await db.query(
      `
      UPDATE supplies
      SET name = ?,
          owner_id = ?,
          tag = ?,
          is_shared = ?,
          purchase_date = ?,
          expiration_date = ?
      WHERE id = ? AND household_id = ?
      `,
      [
        title,
        ownerId,
        tag,
        tag !== 'Personal', // Shared if not Personal tag
        purchaseDate || null,
        expDate || null,
        supplyId,
        householdId,
      ]
    );

    const updated = {
      id: String(supplyId),
      title,
      tag,
      status: status ?? null,
      addedBy,
      purchaseDate: purchaseDate ?? null,
      expDate: expDate ?? null,
    };

    return res.json({ data: updated });
  } catch (err) {
    console.error("Update supply error:", err);
    res.status(500).json({ error: "internal server error" });
  }
});

module.exports = router;
