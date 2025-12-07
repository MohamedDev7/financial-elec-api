const AppError = require("../utils/appError");
const catchAsync = require("../utils/catchAsync");
const bcrypt = require("bcryptjs");
const { Op } = require("sequelize");
const { getModel } = require("../utils/modelSelect");
exports.getAllUsers = catchAsync(async (req, res, next) => {
	try {
		// Fetch users from the database
		const UserModel = getModel(req.headers["x-year"], "user");
		const PermissionModel = getModel(req.headers["x-year"], "permission");
		const UserDuesTypeModel = getModel(req.headers["x-year"], "userDuesType");
		const users = await UserModel.findAll({
			attributes: ["id", "username", "first_name", "last_name", "phone_number"],
			where: {
				username: {
					[Op.ne]: "admin", // Exclude the 'admin' user from the results
				},
			},
			include: [
				{
					model: PermissionModel,
					attributes: ["permission"],
				},
				{
					model: UserDuesTypeModel,
				},
			],
		});

		res.status(200).json({
			status: "success",
			users: users,
		});
	} catch (error) {
		return next(new AppError(error, 500));
	}
});

exports.getUser = catchAsync(async (req, res, next) => {
	const id = req.params.id;
	const UserModel = getModel(req.headers["x-year"], "user");
	const PermissionModel = getModel(req.headers["x-year"], "permission");
	const UserDuesTypeModel = getModel(req.headers["x-year"], "userDuesType");
	const user = await UserModel.findOne({
		where: { id },
		attributes: ["id", "username", "first_name", "last_name", "phone_number"],
		include: [
			{
				model: PermissionModel,
				attributes: ["permission"],
			},
			{
				model: UserDuesTypeModel,
			},
		],
	});
	if (!user) return next(new AppError("المستخدم غير موجود", 404));

	res.status(200).json({
		status: "success",
		user,
	});
});

exports.getUsername = catchAsync(async (req, res, next) => {
	const UserModel = getModel(req.headers["x-year"], "user");

	const username = await UserModel.findOne({
		where: { id: req.params.id },
		attributes: ["username"],
	});

	res.status(200).json({
		status: "success",
		username,
	});
});
exports.addUser = catchAsync(async (req, res, next) => {
	const UserModel = getModel(req.headers["x-year"], "user");
	const PermissionModel = getModel(req.headers["x-year"], "permission");
	const UserDuesTypeModel = getModel(req.headers["x-year"], "userDuesType");
	try {
		//check username exists
		const checkRes = await UserModel.findOne({
			where: { username: req.body.username },
		});
		if (!!checkRes) return next(new AppError("اسم المستخدم موجود مسبقا", 500));
		const salt = bcrypt.genSaltSync(10);
		const hashedPassword = bcrypt.hashSync(req.body.password, salt);
		let permissions = [];
		await req.db.transaction(async (t) => {
			const user = await UserModel.create(
				{
					username: req.body.username,
					password: hashedPassword,
					first_name: req.body.firstname,
					last_name: req.body.lastname,
				},
				{ transaction: t }
			);

			Object.entries(req.body.permissions).forEach(([permission, value]) => {
				if (value === true) {
					permissions.push({ user_id: user.id, permission: permission });
				}
			});
			await PermissionModel.bulkCreate(permissions, { transaction: t });

			const duesTypes = req.body.dueTypes
				.filter((el) => el !== "")
				.map((el) => ({
					user_id: user.id,
					dues_type_id: el,
				}));
			await UserDuesTypeModel.bulkCreate(duesTypes, { transaction: t });
		});
		res.status(200).json({
			state: "success",
		});
	} catch (error) {
		throw error;
	}
});
exports.deleteUser = catchAsync(async (req, res, next) => {
	const UserModel = getModel(req.headers["x-year"], "user");

	if (req.params.id === "1") {
		return next(new AppError("لا يمكن حذف هذا المستخدم", 500));
	}

	UserModel.destroy({ where: { id: req.params.id } });
	res.status(200).json({ state: "success" });
});

exports.updateUser = catchAsync(async (req, res, next) => {
	const UserModel = getModel(req.headers["x-year"], "user");
	const PermissionModel = getModel(req.headers["x-year"], "permission");
	const UserDuesTypeModel = getModel(req.headers["x-year"], "userDuesType");
	const salt = bcrypt.genSaltSync(10);
	const hashedPassword = bcrypt.hashSync(req.body.password, salt);

	try {
		await req.db.transaction(async (t) => {
			if (req.body.password) {
				UserModel.update(
					{
						password: hashedPassword,
						username: req.body.username,
						first_name: req.body.firstname,
						last_name: req.body.lastname,
					},
					{ where: { id: req.params.id }, transaction: t }
				);
			} else {
				UserModel.update(
					{
						username: req.body.username,
						first_name: req.body.firstname,
						last_name: req.body.lastname,
					},
					{ where: { id: req.params.id }, transaction: t }
				);
			}
			const existingPermissions = await PermissionModel.findAll({
				where: { user_id: req.params.id },
			});
			const existingPermissionsSet = new Set(
				existingPermissions.map((row) => row.permission)
			);
			const permissionsToUpdate = [];
			const permissionsToDelete = [];
			for (const [permission, value] of Object.entries(req.body.permissions)) {
				if (value === true && !existingPermissionsSet.has(permission)) {
					permissionsToUpdate.push({
						user_id: req.params.id,
						permission: permission,
					});
				} else if (value === false && existingPermissionsSet.has(permission)) {
					permissionsToDelete.push(permission);
				}
			}

			// Update permissions within the same transaction
			await Promise.all([
				PermissionModel.bulkCreate(permissionsToUpdate, { transaction: t }),
				PermissionModel.destroy({
					where: { user_id: req.params.id, permission: permissionsToDelete },
					transaction: t,
				}),
			]);
			await UserDuesTypeModel.destroy({
				where: { user_id: req.params.id },
				transaction: t,
			});
			const duesTypes = req.body.dueTypes
				.filter((el) => el !== "")
				.map((el) => ({
					user_id: req.params.id,
					dues_type_id: el,
				}));
			await UserDuesTypeModel.bulkCreate(duesTypes, { transaction: t });
		});

		res.status(200).json({
			state: "success",
		});
	} catch (error) {
		throw error;
	}
});
