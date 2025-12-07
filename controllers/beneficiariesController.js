const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");
const { getModel } = require("../utils/modelSelect");
const { literal, Op } = require("sequelize");

exports.getAllBeneficiaries = catchAsync(async (req, res, next) => {
	const BeneficiaryModel = getModel(req.headers["x-year"], "beneficiary");
	const JobTitleModel = getModel(req.headers["x-year"], "jobTitle");
	const JobTypeModel = getModel(req.headers["x-year"], "jobType");
	const JobDegreeModel = getModel(req.headers["x-year"], "jobDegree");
	const DepartmentModel = getModel(req.headers["x-year"], "department");
	const whereConditions = {};
	if (req.query.name)
		whereConditions.name = { [Op.like]: `%${req.query.name}%` };
	const page = Number(req.query.page) || 0;
	const limit = Number(req.query.limit) || 0;
	let beneficiaries;
	if (page === 0 && limit === 0) {
		beneficiaries = await BeneficiaryModel.findAll({
			include: [
				{
					model: JobTitleModel,
				},
				{
					model: JobTypeModel,
				},
				{
					model: JobDegreeModel,
				},
				{
					model: DepartmentModel,
				},
			],
			where: whereConditions,
			order: [["job_title_id", "ASC"]],
		});
	} else {
		beneficiaries = await BeneficiaryModel.findAll({
			include: [
				{
					model: JobTitleModel,
				},
				{
					model: JobTypeModel,
				},
				{
					model: JobDegreeModel,
				},
				{
					model: DepartmentModel,
				},
			],
			where: whereConditions,
			order: [["id", "ASC"]],
			limit: limit,
			offset: limit * page,
		});
	}
	const total = await BeneficiaryModel.count({ where: whereConditions });
	beneficiaries.forEach((b) => {
		const jobTitleAllowance = b.job_title?.travel_allowance_amount || 0;
		const jobDegreeAllowance = b.job_degree?.travel_allowance_amount || 0;
		const jobTitleHousingAllowance = b.job_title?.housing_allowance_amount || 0;
		const jobDegreeHousingAllowance =
			b.job_degree?.housing_allowance_amount || 0;
		const jobTitleFeedingAmount = b.job_title?.feeding_amount || 0;
		const jobDegreeFeedingAmount = b.job_degree?.feeding_amount || 0;
		const maxAllowance = Math.max(jobTitleAllowance, jobDegreeAllowance);
		const maxHousingAllowance = Math.max(
			jobTitleHousingAllowance,
			jobDegreeHousingAllowance
		);
		const maxFeedingAmount = Math.max(
			jobTitleFeedingAmount,
			jobDegreeFeedingAmount
		);

		// Add a virtual field
		b.dataValues.travel_allowance_amount = maxAllowance;
		b.dataValues.housing_allowance_amount = maxHousingAllowance;
		b.dataValues.feeding_amount = maxFeedingAmount;
		return b;
	});
	res.status(200).json({
		state: "success",
		beneficiaries,
		total,
	});
});
exports.getBeneficiary = catchAsync(async (req, res, next) => {
	const BeneficiaryModel = getModel(req.headers["x-year"], "beneficiary");
	const beneficiary = await BeneficiaryModel.findByPk(req.params.id);

	if (!beneficiary) {
		return next(new AppError("المستفيد غير موجود", 404));
	}

	res.status(200).json({
		status: "success",
		beneficiary,
	});
});
exports.addBeneficiary = catchAsync(async (req, res, next) => {
	const BeneficiaryModel = getModel(req.headers["x-year"], "beneficiary");

	await BeneficiaryModel.create({
		name: req.body.name.trim(),
		job_title_id: req.body.jobTitle || null,
		job_type_id: req.body.jobType || null,
		job_degree_id: req.body.jobDegree || null,
		phone_number: req.body.phoneNumber || null,
		department_id: req.body.department || null,
		type: req.body.type || null,
	});

	res.status(200).json({
		state: "success",
	});
});
exports.deleteBeneficiary = catchAsync(async (req, res, next) => {
	const BeneficiaryModel = getModel(req.headers["x-year"], "beneficiary");
	const deletedCount = await BeneficiaryModel.destroy({
		where: { id: req.params.id },
	});

	if (deletedCount === 0) {
		return next(new AppError("المستفيد غير موجود", 404));
	}

	res.status(200).json({
		state: "success",
	});
});

exports.updateBeneficiary = catchAsync(async (req, res, next) => {
	const BeneficiaryModel = getModel(req.headers["x-year"], "beneficiary");
	const DueModel = getModel(req.headers["x-year"], "due");
	const PayModel = getModel(req.headers["x-year"], "pay");
	const transaction = await req.db.transaction();

	try {
		const beneficiary = await BeneficiaryModel.findByPk(req.params.id, {
			transaction,
		});

		if (!beneficiary) {
			await transaction.rollback();
			return next(new AppError("المستفيد غير موجود", 404));
		}

		await BeneficiaryModel.update(
			{
				name: req.body.name.trim(),
				job_title_id: req.body.jobTitle || null,
				job_type_id: req.body.jobType || null,
				job_degree_id: req.body.jobDegree || null,
				phone_number: req.body.phoneNumber || null,
				department_id: req.body.department || null,
				type: req.body.type || null,
			},
			{
				where: { id: req.params.id },
				transaction,
			}
		);

		await DueModel.update(
			{
				name: req.body.name,
				phone_number: req.body.phoneNumber,
			},
			{
				where: { name: beneficiary.name },
				transaction,
			}
		);

		await PayModel.update(
			{ name: req.body.name },
			{
				where: { name: beneficiary.name },
				transaction,
			}
		);

		// Uncomment if you have SalaryAdvance model
		// await SalaryAdvance.update(
		// 	{
		// 		name: req.body.name,
		// 		financial_num: req.body.financialNum,
		// 	},
		// 	{
		// 		where: { financial_num: beneficiary.financial_num },
		// 		transaction
		// 	}
		// );

		await transaction.commit();

		res.status(200).json({
			state: "success",
		});
	} catch (error) {
		await transaction.rollback();
		return next(new AppError(error.message, 500));
	}
});
