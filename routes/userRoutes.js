const express = require("express");

const usersController = require("./../controllers/usersController");
const authController = require("../controllers/authController");
const router = express.Router();

router.route("").get(usersController.getAllUsers).post(usersController.addUser);

router
	.route("/:id")
	.get(authController.restrictTo("تعديل مستخدم"), usersController.getUser)
	.patch(authController.restrictTo("تعديل مستخدم"), usersController.updateUser)
	.delete(authController.restrictTo("حذف مستخدم"), usersController.deleteUser);
router.route("/username/:id").get(usersController.getUsername);

module.exports = router;
