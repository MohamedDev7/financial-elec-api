const express = require("express");
const dueTypesController = require("./../controllers/dueTypesController");
const authController = require("../controllers/authController");
const router = express.Router();
router
	.route("")
	.get(dueTypesController.getAllTypes)
	.post(authController.restrictTo("اضافة مستفيد"), dueTypesController.addType);

router
	.route("/:id")
	.get(authController.restrictTo("تعديل مستفيد"), dueTypesController.getType)
	.patch(
		authController.restrictTo("تعديل مستفيد"),
		dueTypesController.updateType
	)
	.delete(
		authController.restrictTo("حذف مستفيد"),
		dueTypesController.deleteType
	);
module.exports = router;
