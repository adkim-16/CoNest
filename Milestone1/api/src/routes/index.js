const { Router } = require("express");
const choresRouter = require("../routes/chores.js");

const router = Router();

router.use("/chores", choresRouter);

module.exports = router;
