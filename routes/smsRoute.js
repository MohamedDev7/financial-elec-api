const express = require("express");
const smsController = require("./../controllers/smsController");
const router = express.Router();
const authController = require("../controllers/authController");
router.route("/").get(smsController.getSmSCount);

router.route("/:id");

module.exports = router;
