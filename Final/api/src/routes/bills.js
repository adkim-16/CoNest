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

    const billRows = await db.query(
      `
      SELECT
        b.id,
        b.name,
        b.amount,
        b.due_date,
        u.username AS created_by_username
      FROM bills b
      LEFT JOIN users u ON b.created_by = u.id
      WHERE b.household_id = ?
      ORDER BY b.due_date DESC, b.id
      `,
      [householdId]
    );

    const billIds = billRows.map((b) => b.id);
    let paymentRows = [];
    if (billIds.length > 0) {
      const placeholders = billIds.map(() => "?").join(",");
      paymentRows = await db.query(
        `
        SELECT
          bp.bill_id,
          bp.user_id,
          bp.amount_owed,
          bp.amount_paid,
          bp.paid,
          u.username,
          u.first_name,
          u.last_name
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
        paid: !!p.paid,
        amountPaid: Number(p.amount_paid),
      }));

      const anyPaid = relatedPayments.some((p) => p.paid);
      const allPaid =
        relatedPayments.length > 0 && relatedPayments.every((p) => p.paid);

      // For display, list all users who have paid their share
      const paidByNames = relatedPayments
        .filter((p) => p.paid)
        .map((p) => p.username);
      const paidBy = paidByNames.length > 0 ? paidByNames.join(", ") : null;

      // Get current user's share for this bill
      const currentUserShare = relatedPayments.find(
        (p) => p.user_id === req.user.id
      );

      // Calculate overall bill status
      // - "Paid" only when *all* participants have paid
      // - "Overdue" if there is at least one unpaid share and due date has passed
      // - otherwise "Pending"
      let status = "Pending";
      if (allPaid) {
        status = "Paid";
      } else if (b.due_date) {
        const dueDate = new Date(b.due_date);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const dueDateOnly = new Date(dueDate);
        dueDateOnly.setHours(0, 0, 0, 0);
        if (dueDateOnly < today) {
          status = "Overdue";
        }
      }

      return {
        id: String(b.id),
        title: b.name,
        total: Number(b.amount),
        paidBy,
        deadline: b.due_date ? b.due_date.toISOString().split("T")[0] : null,
        status,
        split,
        share,
        yourShare: currentUserShare ? Number(currentUserShare.amount_owed) : 0,
        yourPaid: currentUserShare ? Number(currentUserShare.amount_paid) : 0,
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

    const billResult = await db.query(
      `
      INSERT INTO bills (household_id, name, amount, due_date, split_type, created_by)
      VALUES (?, ?, ?, ?, 'equal', ?)
      `,
      [
        householdId,
        title,
        Number(total),
        deadline || null,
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
      status: status ?? "Pending",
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

// POST /bills/:id/pay - mark the current user's share as fully paid
router.post("/:id/pay", authenticateToken, async (req, res) => {
  const billId = Number(req.params.id);
  if (!Number.isInteger(billId) || billId <= 0) {
    return res.status(400).json({ error: "invalid bill id" });
  }

  try {
    // Get current user's household
    const householdMembers = await db.query(
      `SELECT household_id
       FROM household_members
       WHERE user_id = ?
       LIMIT 1`,
      [req.user.id]
    );

    if (householdMembers.length === 0) {
      return res.status(404).json({ error: "user is not in a household" });
    }

    const householdId = householdMembers[0].household_id;

    // Find this user's payment row for the bill, ensuring the bill is in the same household
    const payments = await db.query(
      `SELECT bp.id, bp.amount_owed, bp.amount_paid
       FROM bill_payments bp
       JOIN bills b ON bp.bill_id = b.id
       WHERE bp.bill_id = ?
         AND bp.user_id = ?
         AND b.household_id = ?
       LIMIT 1`,
      [billId, req.user.id, householdId]
    );

    if (payments.length === 0) {
      return res.status(404).json({ error: "payment record not found for this user" });
    }

    const payment = payments[0];

    // Mark this user's share as fully paid
    await db.query(
      `UPDATE bill_payments
       SET amount_paid = amount_owed,
           paid = TRUE,
           date_paid = NOW()
       WHERE id = ?`,
      [payment.id]
    );

    return res.json({
      message: "share marked as paid",
      billId,
      userId: req.user.id,
    });
  } catch (err) {
    console.error("Mark bill share paid error:", err);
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

    const existing = await db.query(
      "SELECT id FROM bills WHERE id = ? AND household_id = ? LIMIT 1",
      [billId, householdId]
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

    await db.query(
      `
      UPDATE bills
      SET name = ?, amount = ?, due_date = ?
      WHERE id = ? AND household_id = ?
      `,
      [title.trim(), Number(total), deadline || null, billId, householdId]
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
      status: status ?? "Pending",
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

// GET /bills/summary - get bills summary statistics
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
        totalMonthlyBills: 0,
        youOwe: 0,
        pendingBillsCount: 0,
      });
    }

    const householdId = householdMembers[0].household_id;

    // Get current month's bills (bills with due_date in current month)
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

    const monthlyBills = await db.query(
      `SELECT SUM(amount) as total
       FROM bills
       WHERE household_id = ?
         AND due_date >= ?
         AND due_date <= ?`,
      [householdId, startOfMonth, endOfMonth]
    );

    const totalMonthlyBills = monthlyBills[0]?.total ? Number(monthlyBills[0].total) : 0;

    // Calculate what the current user still owes: sum of (amount_owed - amount_paid)
    // for their own unpaid shares, regardless of what others have paid
    const userOwed = await db.query(
      `SELECT SUM(bp.amount_owed - bp.amount_paid) as total_owed
       FROM bill_payments bp
       JOIN bills b ON bp.bill_id = b.id
       WHERE b.household_id = ?
         AND bp.user_id = ?
         AND bp.paid = FALSE`,
      [householdId, req.user.id]
    );

    const youOwe = userOwed[0]?.total_owed ? Number(userOwed[0].total_owed) : 0;

    // Count pending bills (bills that are not fully paid and not overdue)
    const pendingBills = await db.query(
      `SELECT COUNT(DISTINCT b.id) as count
       FROM bills b
       JOIN bill_payments bp ON b.id = bp.bill_id
       WHERE b.household_id = ?
         AND bp.paid = FALSE
         AND (b.due_date IS NULL OR b.due_date >= CURDATE())`,
      [householdId]
    );

    const pendingBillsCount = pendingBills[0]?.count ? Number(pendingBills[0].count) : 0;

    return res.json({
      totalMonthlyBills,
      youOwe,
      pendingBillsCount,
    });
  } catch (err) {
    console.error("Get bills summary error:", err);
    res.status(500).json({ error: "internal server error" });
  }
});

// GET /bills/roommate-balances - get roommate balances
router.get("/roommate-balances", authenticateToken, async (req, res) => {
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
      return res.json({ balances: [] });
    }

    const householdId = householdMembers[0].household_id;

    // Get all household members
    const members = await db.query(
      `SELECT u.id, u.username, u.first_name, u.last_name
       FROM household_members hm
       JOIN users u ON hm.user_id = u.id
       WHERE hm.household_id = ?
       ORDER BY u.first_name, u.username`,
      [householdId]
    );

    // Calculate outstanding balance for each member (what they still owe)
    const balances = await Promise.all(
      members.map(async (member) => {
        const owedResult = await db.query(
          `SELECT SUM(bp.amount_owed - bp.amount_paid) as total_owed
           FROM bill_payments bp
           JOIN bills b ON bp.bill_id = b.id
           WHERE b.household_id = ?
             AND bp.user_id = ?
             AND bp.paid = FALSE`,
          [householdId, member.id]
        );

        const outstanding = owedResult[0]?.total_owed ? Number(owedResult[0].total_owed) : 0;

        const memberName = member.first_name
          ? `${member.first_name} ${member.last_name || ''}`.trim()
          : member.username;

        return {
          id: member.id,
          username: member.username,
          name: memberName,
          outstanding,
        };
      })
    );

    return res.json({ balances });
  } catch (err) {
    console.error("Get roommate balances error:", err);
    res.status(500).json({ error: "internal server error" });
  }
});

module.exports = router;
