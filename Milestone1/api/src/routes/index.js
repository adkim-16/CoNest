const { Router } = require("express");
const choresRouter = require("../routes/chores.js");
const billsRouter = require("../routes/bills.js");
const suppliesRouter = require("../routes/supplies.js");

const router = Router();

router.use("/chores", choresRouter);
router.use("/bills", billsRouter);
router.use("/supplies", suppliesRouter);

module.exports = router;
