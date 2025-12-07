const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");

const { getModel } = require("../utils/modelSelect");
const { Sequelize } = require("sequelize");

exports.getAllTypes = catchAsync(async (req, res, next) => {
	const DueTypeModel = getModel(req.headers["x-year"], "dueType");
	const userTypes = req.DueTypes.map((el) => el.name);
	const whereConditions = {
		name: {
			[Sequelize.Op.in]: userTypes,
		},
	};
	const types = await DueTypeModel.findAll({ where: whereConditions });
	res.status(200).json({
		state: "success",
		types,
	});
});

exports.getType = catchAsync(async (req, res, next) => {
	const DueTypeModel = getModel(req.headers["x-year"], "dueType");
	const type = await DueTypeModel.findByPk(req.params.id);
	if (!type) {
		return next(new AppError("النوع غير موجود", 404));
	}

	res.status(200).json({
		status: "success",
		type,
	});
});

exports.addType = catchAsync(async (req, res, next) => {
	const DueTypeModel = getModel(req.headers["x-year"], "dueType");
	await DueTypeModel.create({
		name: req.body.name.trim(),
	});

	res.status(200).json({
		state: "success",
	});
});

exports.deleteType = catchAsync(async (req, res, next) => {
	const DueTypeModel = getModel(req.headers["x-year"], "dueType");
	const deletedCount = await DueTypeModel.destroy({
		where: { id: req.params.id },
	});

	if (deletedCount === 0) {
		return next(new AppError("النوع غير موجود", 404));
	}

	res.status(200).json({
		state: "success",
	});
});

exports.updateType = catchAsync(async (req, res, next) => {
	const DueTypeModel = getModel(req.headers["x-year"], "dueType");
	const transaction = await req.db.transaction();

	try {
		const [updatedCount] = await DueTypeModel.update(
			{ name: req.body.name.trim() },
			{
				where: { id: req.params.id },
				transaction,
			}
		);

		if (updatedCount === 0) {
			await transaction.rollback();
			return next(new AppError("النوع غير موجود", 404));
		}

		await transaction.commit();

		res.status(200).json({
			state: "success",
		});
	} catch (error) {
		await transaction.rollback();
		return next(new AppError(error.message, 500));
	}
});
