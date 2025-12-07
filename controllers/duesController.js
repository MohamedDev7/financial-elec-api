const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");
const { Op } = require("sequelize");
const { getModel } = require("../utils/modelSelect");

exports.getDuesByDuesListId = catchAsync(async (req, res, next) => {
	const DueModel = getModel(req.headers["x-year"], "due");
	const dues = await DueModel.findAll({
		where: { dues_list_id: req.params.id },
		order: [["id", "ASC"]],
	});
	res.status(200).json({
		state: "success",
		dues,
	});
});
exports.getDuesByMonthAndType = catchAsync(async (req, res, next) => {
	try {
		const DueModel = getModel(req.headers["x-year"], "due");
		let dues = [];
		if (req.params.type === "غذاءات") {
			dues = await DueModel.findAll({
				where: { month: req.params.month, type: "غذاءات" },
				attributes: [
					"beneficiary_id",
					[req.db.fn("SUM", req.db.col("feeding_days")), "spent_days"],
				],
				group: ["beneficiary_id"],
			});
		} else if (req.params.type === "اضافي") {
			dues = await DueModel.findAll({
				where: { month: req.params.month, type: "اضافي" },
				attributes: [
					"beneficiary_id",
					[req.db.fn("SUM", req.db.col("extra_hours")), "spent_hours"],
				],
				group: ["beneficiary_id"],
			});
		} else if (req.params.type === "علاوة نوبة") {
			dues = await DueModel.findAll({
				where: { month: req.params.month, type: "علاوة نوبة" },
				attributes: [
					"beneficiary_id",
					[req.db.fn("SUM", req.db.col("shift_bonus_days")), "spent_days"],
				],
				group: ["beneficiary_id"],
			});
		} else if (req.params.type === "بدل سفر") {
			dues = await DueModel.findAll({
				where: { month: req.params.month, type: "بدل سفر" },
				attributes: [
					"beneficiary_id",
					[
						req.db.fn("SUM", req.db.col("travel_allowance_days_100")),
						"spent_days_100",
					],
					[
						req.db.fn("SUM", req.db.col("travel_allowance_days_50")),
						"spent_days_50",
					],
				],
				group: ["beneficiary_id"],
			});
		}

		res.status(200).json({
			state: "success",
			dues,
		});
	} catch (error) {
		return next(new AppError(error, 500));
	}
});
exports.getDuesByDuesListsIds = catchAsync(async (req, res, next) => {
	const DueModel = getModel(req.headers["x-year"], "due");
	const dues = await DueModel.findAll({
		where: {
			dues_list_id: { [Op.in]: req.body },
		},
	});

	res.status(200).json({
		state: "success",
		dues,
	});
});
exports.getDuesByPayId = catchAsync(async (req, res, next) => {
	const DueModel = getModel(req.headers["x-year"], "due");
	const dues = await DueModel.findAll({
		where: { pay_id: req.params.id },
		order: [["id", "ASC"]],
	});

	res.status(200).json({
		state: "success",
		dues,
	});
});
exports.updateDue = catchAsync(async (req, res, next) => {
	const DueModel = getModel(req.headers["x-year"], "due");
	const date = new Date(req.body.paid_at);
	const timezoneOffset = date.getTimezoneOffset();
	const adjustedDate = new Date(date.getTime() - timezoneOffset * 60000);

	var paidAt = null;
	if (req.body.state === "paid") {
		paidAt = adjustedDate.toISOString().slice(0, 19).replace("T", " ");
	}

	const [updatedRowsCount] = await DueModel.update(
		{
			name: req.body.name,
			amount: req.body.amount,
			state: req.body.state,
			dues_list_id: req.body.dues_list_id,
			title: req.body.title,
			added_at: req.body.added_at,
			paid_at: paidAt,
		},
		{
			where: { id: req.params.id },
		}
	);

	if (updatedRowsCount === 0) {
		return next(new AppError("المستحق غير موجود", 404));
	}

	res.status(200).json({
		state: "success",
	});
});
