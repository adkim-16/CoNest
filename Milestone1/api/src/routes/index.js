const { Router } = require("express");
const choresRouter = require("../routes/chores.js");
const billsRouter = require("../routes/bills.js");
const suppliesRouter = require("../routes/supplies.js");
const tasksRouter = require("../routes/tasks.js");
const router = Router();

router.use("/chores", choresRouter);
router.use("/bills", billsRouter);
router.use("/supplies", suppliesRouter);
router.use("/tasks", tasksRouter);
module.exports = router;
