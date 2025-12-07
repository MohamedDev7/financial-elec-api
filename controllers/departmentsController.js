const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");

const { getModel } = require("../utils/modelSelect");

exports.getAllDepartments = catchAsync(async (req, res, next) => {
	const DepartmentModel = getModel(req.headers["x-year"], "department");
	const departments = await DepartmentModel.findAll();
	res.status(200).json({
		state: "success",
		departments,
	});
});
