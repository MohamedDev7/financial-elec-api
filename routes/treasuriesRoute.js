const express = require("express");
const treasuriesController = require("./../controllers/treasuriesController");
const authController = require("../controllers/authController");
const router = express.Router();
router
	.route("")
	.post(treasuriesController.addTreasury)
	.get(treasuriesController.getAllTreasuries);

router
	.route("/:id")
	.patch(
		authController.restrictTo("editTreasury"),
		treasuriesController.updateTreasury
	)
	.get(
		authController.restrictTo("editTreasury"),
		treasuriesController.getTreasury
	)
	.delete(
		authController.restrictTo("deleteTreasury"),
		treasuriesController.deleteTreasury
	);
module.exports = router;
