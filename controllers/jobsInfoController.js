const catchAsync = require("../utils/catchAsync");
const { getModel } = require("../utils/modelSelect");
exports.getALlJobTitles = catchAsync(async (req, res, next) => {
	const JobTitleModel = getModel(req.headers["x-year"], "jobTitle");
	const titles = await JobTitleModel.findAll({});

	res.status(200).json({
		state: "success",
		titles,
	});
});
exports.getALlJobTypes = catchAsync(async (req, res, next) => {
	const JobTypeModel = getModel(req.headers["x-year"], "jobType");
	const types = await JobTypeModel.findAll({});

	res.status(200).json({
		state: "success",
		types,
	});
});
exports.getALlJobDegrees = catchAsync(async (req, res, next) => {
	const JobDegreeModel = getModel(req.headers["x-year"], "jobDegree");
	const degrees = await JobDegreeModel.findAll({});

	res.status(200).json({
		state: "success",
		degrees,
	});
});
