const { Router } = require("express");
const db = require("../db");
const { authenticateToken } = require("../middleware/auth");

const router = Router();

const STATUS = new Set(["Pending", "Overdue", "Paid"]);

// Helper: compute even splits into cents and return array of { userId, username, amount }
async function computeBillSplits(usernames, totalAmount) {
  const totalNum = Number(totalAmount);
  if (!Number.isFinite(totalNum) || totalNum < 0) {
    throw new Error("total must be a non-negative number");
  }

  if (!Array.isArray(usernames) || usernames.length === 0) {
    throw new Error("split must be a non-empty array of names");
  }

  const placeholders = usernames.map(() => "?").join(",");
  const users = await db.query(
    `SELECT id, username FROM users WHERE username IN (${placeholders})`,
    usernames
  );

  if (users.length !== usernames.length) {
    throw new Error("one or more users in split not found");
  }

  const totalCents = Math.round(totalNum * 100);
  const base = Math.floor(totalCents / usernames.length);
  let remainder = totalCents - base * usernames.length;

  // Preserve the original username order
  return usernames.map((name, idx) => {
    const user = users.find((u) => u.username === name);
    const cents = base + (idx < remainder ? 1 : 0);
    return {
      userId: user.id,
      username: user.username,
      amount: cents / 100,
    };
  });
}

// GET /bills - fetch bills and their splits from the database
router.get("/", authenticateToken, async (req, res) => {
  try {
    const billRows = await db.query(
      `
      SELECT
        b.id,
        b.name,
        b.amount,
        b.due_date,
        b.status,
        u.username AS created_by_username
      FROM bills b
      LEFT JOIN users u ON b.created_by = u.id
      WHERE b.household_id = ?
      ORDER BY b.id
      `,
      [1]
    );

    const billIds = billRows.map((b) => b.id);
    let paymentRows = [];
    if (billIds.length > 0) {
      const placeholders = billIds.map(() => "?").join(",");
      paymentRows = await db.query(
        `
        SELECT
          bp.bill_id,
          bp.amount_owed,
          bp.amount_paid,
          bp.paid,
          u.username
        FROM bill_payments bp
        JOIN users u ON bp.user_id = u.id
        WHERE bp.bill_id IN (${placeholders})
        ORDER BY bp.bill_id, u.username
        `,
        billIds
      );
    }

    const bills = billRows.map((b) => {
      const relatedPayments = paymentRows.filter((p) => p.bill_id === b.id);

      const split = relatedPayments.map((p) => p.username);
      const share = relatedPayments.map((p) => ({
        name: p.username,
        amount: Number(p.amount_owed),
      }));

      const paidByEntry = relatedPayments.find((p) => p.paid);
      const paidBy = paidByEntry ? paidByEntry.username : null;

      return {
        id: String(b.id),
        title: b.name,
        total: Number(b.amount),
        paidBy,
        deadline: b.due_date ? b.due_date.toISOString().split("T")[0] : null,
        status: b.status,
        split,
        share,
      };
    });

    res.json({ data: bills });
  } catch (err) {
    console.error("Get bills error:", err);
    res.status(500).json({ error: "internal server error" });
  }
});

// POST /bills - create a new bill and its splits
router.post("/", authenticateToken, async (req, res) => {
  const { title, total, paidBy, deadline, status, split } = req.body || {};

  if (!title || !total || !split) {
    return res
      .status(400)
      .json({ error: "title, total, and split are required" });
  }
  if (status && !STATUS.has(status)) {
    return res.status(400).json({
      error: "status must be 'Pending', 'Overdue', or 'Paid'",
    });
  }

  try {
    const shares = await computeBillSplits(split, total);

    let paidByUserId = null;
    if (paidBy) {
      const rows = await db.query(
        "SELECT id FROM users WHERE username = ? LIMIT 1",
        [paidBy]
      );
      if (rows.length === 0) {
        return res.status(400).json({ error: "paidBy user not found" });
      }
      paidByUserId = rows[0].id;
    }

    const effectiveStatus = status ?? "Pending";

    const billResult = await db.query(
      `
      INSERT INTO bills (household_id, name, amount, due_date, split_type, status, created_by)
      VALUES (?, ?, ?, ?, 'equal', ?, ?)
      `,
      [
        1,
        title,
        Number(total),
        deadline || null,
        effectiveStatus,
        req.user.id,
      ]
    );

    const billId = Number(billResult.insertId);

    for (const share of shares) {
      const isPayer = paidByUserId !== null && share.userId === paidByUserId;
      await db.query(
        `
        INSERT INTO bill_payments (bill_id, user_id, amount_owed, amount_paid, paid)
        VALUES (?, ?, ?, ?, ?)
        `,
        [
          billId,
          share.userId,
          share.amount,
          isPayer ? share.amount : 0,
          isPayer,
        ]
      );
    }

    const responseShares = shares.map((s) => ({
      name: s.username,
      amount: s.amount,
    }));

    const newBill = {
      id: String(billId),
      title,
      total: Number(total),
      paidBy: paidBy ?? null,
      deadline: deadline ?? null,
      status: effectiveStatus,
      split,
      share: responseShares,
    };

    return res
      .status(201)
      .location(`/api/bills/${newBill.id}`)
      .json({ data: newBill });
  } catch (err) {
    console.error("Create bill error:", err.message || err);
    if (err.message) {
      return res.status(400).json({ error: err.message });
    }
    res.status(500).json({ error: "internal server error" });
  }
});

// PUT /bills/:id - update an existing bill and its splits
router.put("/:id", authenticateToken, async (req, res) => {
  const billId = Number(req.params.id);
  if (!Number.isInteger(billId) || billId <= 0) {
    return res.status(400).json({ error: "invalid id" });
  }

  const { title, total, paidBy, deadline, status, split } = req.body || {};

  if (!title || typeof title !== "string") {
    return res.status(400).json({ error: "title is required (string)" });
  }
  if (!total || !Array.isArray(split) || split.length === 0) {
    return res.status(400).json({ error: "total and non-empty split are required" });
  }
  if (status && !STATUS.has(status)) {
    return res.status(400).json({
      error: "status must be 'Pending', 'Overdue', or 'Paid'",
    });
  }

  try {
    const existing = await db.query(
      "SELECT id FROM bills WHERE id = ? AND household_id = ? LIMIT 1",
      [billId, 1]
    );
    if (existing.length === 0) {
      return res.status(404).json({ error: "bill not found" });
    }

    const shares = await computeBillSplits(split, total);

    let paidByUserId = null;
    if (paidBy) {
      const rows = await db.query(
        "SELECT id FROM users WHERE username = ? LIMIT 1",
        [paidBy]
      );
      if (rows.length === 0) {
        return res.status(400).json({ error: "paidBy user not found" });
      }
      paidByUserId = rows[0].id;
    }

    const effectiveStatus = status ?? "Pending";

    await db.query(
      `
      UPDATE bills
      SET name = ?, amount = ?, due_date = ?, status = ?
      WHERE id = ? AND household_id = ?
      `,
      [title.trim(), Number(total), deadline || null, effectiveStatus, billId, 1]
    );

    // Replace existing bill_payments entries for this bill
    await db.query("DELETE FROM bill_payments WHERE bill_id = ?", [billId]);

    for (const share of shares) {
      const isPayer = paidByUserId !== null && share.userId === paidByUserId;
      await db.query(
        `
        INSERT INTO bill_payments (bill_id, user_id, amount_owed, amount_paid, paid)
        VALUES (?, ?, ?, ?, ?)
        `,
        [
          billId,
          share.userId,
          share.amount,
          isPayer ? share.amount : 0,
          isPayer,
        ]
      );
    }

    const responseShares = shares.map((s) => ({
      name: s.username,
      amount: s.amount,
    }));

    const updated = {
      id: String(billId),
      title: title.trim(),
      total: Number(total),
      paidBy: paidBy ?? null,
      deadline: deadline ?? null,
      status: effectiveStatus,
      split,
      share: responseShares,
    };

    return res.json({ data: updated });
  } catch (err) {
    console.error("Update bill error:", err.message || err);
    if (err.message) {
      return res.status(400).json({ error: err.message });
    }
    res.status(500).json({ error: "internal server error" });
  }
});

module.exports = router;
