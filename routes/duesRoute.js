const express = require("express");
const duesController = require("./../controllers/duesController");

const router = express.Router();

router
	.route("/:id")
	.patch(duesController.updateDue)
	.get(duesController.getDuesByDuesListId);
router.route("/ids").post(duesController.getDuesByDuesListsIds);
router.route("/pay/:id").get(duesController.getDuesByPayId);
router.route("/:month/:type").get(duesController.getDuesByMonthAndType);

module.exports = router;
