const express = require("express");
const salaryAdvanceController = require("./../controllers/salaryAdvanceController");
const router = express.Router();
const authController = require("../controllers/authController");
router
	.route("/")
	.post(
		// authController.restrictTo("addPay"),
		salaryAdvanceController.addSalaryAdvance
	)
	.get(salaryAdvanceController.getAllSalaryAdvances);
router
	.route("/:id")
	.get(
		// authController.restrictTo("deletePay"),
		salaryAdvanceController.getSalaryAdvance
	)
	.delete(salaryAdvanceController.deleteSalaryAdvance);
router
	.route("/fn/:id")
	.get(
		// authController.restrictTo("deletePay"),
		salaryAdvanceController.getSalaryAdvanceByFinancialNum
	)
	.post(
		// authController.restrictTo("deletePay"),
		salaryAdvanceController.getSalaryAdvanceByFinancialNum
	);
router.route("/fn").post(
	// authController.restrictTo("deletePay"),
	salaryAdvanceController.getSalaryAdvancesForMultiBeneficiaries
);

module.exports = router;
