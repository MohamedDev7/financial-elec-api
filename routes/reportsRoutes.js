const express = require("express");
const reportsController = require("./../controllers/reportsController");
const router = express.Router();
router.route("/receive/").post(reportsController.receiveReports);

module.exports = router;
