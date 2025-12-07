const express = require("express");
const payController = require("./../controllers/payController");
const router = express.Router();
const authController = require("../controllers/authController");
router
	.route("/")
	.get(payController.getAllPays)
	.post(authController.restrictTo("اضافة سند صرف"), payController.addPay);
router
	.route("/:id")
	.get(payController.getPay)
	.delete(authController.restrictTo("حذف سند صرف"), payController.deletePay);

module.exports = router;
