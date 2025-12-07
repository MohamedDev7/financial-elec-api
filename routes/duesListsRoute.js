const express = require("express");
const duesListsController = require("./../controllers/duesListsController");
const authController = require("../controllers/authController");
const router = express.Router();
router
	.route("")
	.get(duesListsController.getAllDuesLists)
	.post(
		authController.restrictTo("اضافة كشف مستحقات"),
		duesListsController.addDuesList
	)
	.delete(
		authController.restrictTo("حذف كشف مستحقات"),
		duesListsController.deleteDueList
	);
router
	.route("/approve/:id")
	.post(
		authController.restrictTo("تعديل كشف مستحقات"),
		duesListsController.approveDuesList
	);
router.route("/sent").patch(duesListsController.updateDuesListSentState);
// router
// 	.route("/excel")
// 	.post(
// 		authController.restrictTo("addDuesList"),
// 		duesListsController.addDuesListUsingExcel
// 	);
// router.route("/excel/:id").patch(
// 	// authController.restrictTo("addDuesList"),
// 	duesListsController.updateExclDuesList
// );
router
	.route("/state")
	.patch(
		authController.restrictTo("تعديل كشف مستحقات"),
		duesListsController.updateDuesListState
	);
router
	.route("/:id")

	.get(
		authController.restrictTo("تعديل كشف مستحقات"),
		duesListsController.getDuesList
	)
	.patch(
		authController.restrictTo("تعديل كشف مستحقات"),
		duesListsController.updateDuesList
	);

module.exports = router;
