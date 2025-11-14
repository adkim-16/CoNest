const { Router } = require("express");
const { bills } = require("../data/bills.js");
const { authenticateToken } = require("../middleware/auth");

const router = Router();

const STATUS = new Set(["Pending", "Overdue", "Paid"]);

router.get("/", authenticateToken, (req, res) => {
  res.json({ data: bills });
});

router.post("/", authenticateToken, (req, res) => {
  const { title, total, paidBy, deadline, status, split } = req.body || {};

  if (!title || !total || !split) {
    return res
      .status(400)
      .json({ error: "title, total, and split are required" });
  }
  if (!Array.isArray(split) || split.length === 0) {
    return res
      .status(400)
      .json({ error: "split must be a non-empty array of names" });
  }
  if (status && !STATUS.has(status)) {
    return res.status(400).json({
      error: "status must be 'Pending', 'In Progress', or 'Completed'",
    });
  }

  const totalNum = Number(total);
  if (!Number.isFinite(totalNum) || totalNum < 0) {
    return res
      .status(400)
      .json({ error: "total must be a non-negative number" });
  }

  const splitLen = split.length;
  const totalCents = Math.round(totalNum * 100);
  const base = Math.floor(totalCents / splitLen);
  let remainder = totalCents - base * splitLen;

  const shares = split.map((name, idx) => {
    const cents = base + (idx < remainder ? 1 : 0);
    return { name, amount: cents / 100 };
  });

  const newBill = {
    id: String(bills.length + 1),
    title,
    total: totalNum,
    paidBy: paidBy ?? null,
    deadline: deadline ?? null,
    status: status ?? "Pending",
    split,
    share: shares,
  };

  bills.push(newBill);

  return res
    .status(201)
    .location(`/api/bills/${newBill.id}`)
    .json({ data: newBill });
});

/**
 * WIP, need to figure out some logic here.
 */
router.put("/:id", authenticateToken, (req, res) => {
  const idx = bills.findIndex((b) => b.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "bill not found" });

  const { title, total, paidBy, deadline, status, split } = req.body || {};

  if (!title || typeof title !== "string") {
    return res.status(400).json({ error: "title is required (string)" });
  }
  const totalNum = Number(total);
  if (!Number.isFinite(totalNum) || totalNum < 0) {
    return res
      .status(400)
      .json({ error: "total must be a non-negative number" });
  }
  if (!Array.isArray(split) || split.length === 0) {
    return res.status(400).json({ error: "split must be a non-empty array" });
  }
  if (status && !STATUS.has(status)) {
    return res.status(400).json({
      error: "status must be 'Pending', 'In Progress', or 'Completed'",
    });
  }

  const share = Number((totalNum / split.length).toFixed(2));

  const updated = {
    id: bills[idx].id,
    title: title.trim(),
    total: totalNum,
    paidBy: paidBy ?? null,
    deadline: deadline ?? null,
    status: status ?? "Pending",
    split,
    share,
  };

  bills[idx] = updated;
  return res.json({ data: updated });
});

module.exports = router;
