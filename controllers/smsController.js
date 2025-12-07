const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");
const { Op } = require("sequelize");
const { getModel } = require("../utils/modelSelect");

exports.getSmSCount = catchAsync(async (req, res, next) => {
	const ids = req.query.ids.split(",");
	const duesListModel = getModel(req.headers["x-year"], "duesList");
	const BeneficiaryModel = getModel(req.headers["x-year"], "beneficiary");
	const dueModel = getModel(req.headers["x-year"], "due");
	const duesList = await duesListModel.findAll({
		where: { id: { [Op.in]: ids }, message_sent: 0 },
	});
	const dues = await dueModel.findAll({
		where: { dues_list_id: { [Op.in]: duesList.map((el) => el.id) } },
		include: [
			{
				model: BeneficiaryModel,
				attributes: ["phone_number", "name"],
				where: { phone_number: { [Op.ne]: null } },
			},
		],
	});
	const messages = dues.map((el) => {
		let body = "";
		if (el.type === "غذاءات") {
			body = `${el.beneficiary.name.split(" ")[0]} لديك ${
				el.net_amount
			} ريال مقابل ${el.feeding_days} يوم غذاءات لشهر ${el.month}.`;
		} else if (el.type === "اضافي") {
			body = `${el.beneficiary.name.split(" ")[0]} لديك ${
				el.net_amount
			} ريال مقابل ${el.extra_hours} ساعة اضافي لشهر ${el.month}.`;
		} else if (el.type === "علاوة نوبة") {
			body = `${el.beneficiary.name.split(" ")[0]} لديك ${
				el.net_amount
			} ريال مقابل ${el.shift_bonus_days} يوم علاوة نوبة لشهر ${el.month}.`;
		} else if (el.type === "بدل سفر") {
			body = `${el.beneficiary.name.split(" ")[0]} لديك ${
				el.net_amount
			} ريال مقابل ${
				el.travel_allowance_days_100 + el.travel_allowance_days_50
			} يوم بدل سفر لشهر ${el.month}.`;
		} else if (el.type === "مخصصات بترول") {
			body = `${el.beneficiary.name.split(" ")[0]} لديك ${
				el.net_amount
			} ريال مقابل ${el.petrol_allowance_amount} لتر بترول لشهر ${el.month}.`;
		} else body = `${el.beneficiary.name.split(" ")[0]} لديك ${el.net_amount}.`;
		return {
			phone_number: el.beneficiary.phone_number,
			body,
		};
	});

	res.status(200).json({
		state: "success",
		messages,
	});
});
