const express = require("express");
const beneficiariesController = require("./../controllers/beneficiariesController");
const authController = require("../controllers/authController");
const router = express.Router();
router
	.route("")
	.get(beneficiariesController.getAllBeneficiaries)
	.post(
		authController.restrictTo("اضافة مستفيد"),
		beneficiariesController.addBeneficiary
	);

router
	.route("/:id")
	.get(
		authController.restrictTo("تعديل مستفيد"),
		beneficiariesController.getBeneficiary
	)
	.patch(
		authController.restrictTo("تعديل مستفيد"),
		beneficiariesController.updateBeneficiary
	)
	.delete(
		authController.restrictTo("حذف مستفيد"),
		beneficiariesController.deleteBeneficiary
	);
module.exports = router;
