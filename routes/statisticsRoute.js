const express = require("express");
const statisticsController = require("./../controllers/statisticsController");
const router = express.Router();
router.route("").get(statisticsController.getAllStatistics);

module.exports = router;
