const express = require("express");
const incomeController = require("./../controllers/incomeController");
const router = express.Router();
router
	.route("")
	.get(incomeController.getAllIncome)
	.post(incomeController.addIncome);
router
	.route("/:id")
	.patch(incomeController.editIncome)
	.delete(incomeController.deleteIncome);

module.exports = router;
