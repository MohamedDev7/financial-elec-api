const catchAsync = require("../utils/catchAsync");
const { getModel } = require("../utils/modelSelect");

exports.receiveReports = catchAsync(async (req, res, next) => {
	const DuesListModel = getModel(req.headers["x-year"], "duesList");
	const DueModel = getModel(req.headers["x-year"], "due");
	const duesLists = await DuesListModel.findAll({
		where: { id: req.body.value },
	});

	const dues = await DueModel.findAll({
		where: { dues_list_id: req.body.value },
	});

	res.status(200).json({
		state: "success",
		duesLists,
		dues,
	});
});
