const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");
const { Op } = require("sequelize");
const { getModel } = require("../utils/modelSelect");

const getRequestYear = (req) =>
	req.year || req.headers["x-year"] || process.env.YEAR;

exports.addPay = catchAsync(async (req, res, next) => {
	const year = getRequestYear(req);
	const PayModel = getModel(year, "pay");
	const DueModel = getModel(year, "due");
	const DuesListModel = getModel(year, "duesList");

	const data = await req.db.transaction(async (t) => {
		const checkDuse = await DueModel.findOne({
			where: {
				id: { [Op.in]: req.body.selection.map((el) => el.id) },
				pay_id: { [Op.ne]: null },
			},
			transaction: t,
		});
		if (checkDuse) {
			throw new AppError(
				"لا يمكن صرف المستحقات اكثر من مرة، الرجاء التحقق من المستحقات المحددة",
				400,
			);
		}
		let total = 0;
		let duesIds = [];
		const date = new Date();
		const timezoneOffset = date.getTimezoneOffset();
		const adjustedDate = new Date(date.getTime() - timezoneOffset * 60000);
		const paidAt = adjustedDate.toISOString().slice(0, 19).replace("T", " ");
		req.body.selection.forEach((el) => {
			total = total + el.amount;
			duesIds.push(el.id);
		});
		const titles = req.body.selection.map((el) => el.title);
		const uniqueTitles = [...new Set(titles)];
		const joinedUniqueTitles = uniqueTitles.join(" + ");

		const pay = await PayModel.create(
			{
				name: req.body.name,
				amount: req.body.amount,
				date: paidAt,
				title: joinedUniqueTitles,
				tax: req.body.tax,
				is_closed: 0,
				is_list: req.body.is_list,
				net_amount: req.body.net_amount,
			},
			{ transaction: t },
		);
		await DueModel.update(
			{
				paid_at: paidAt,
				pay_id: pay.id,
			},
			{
				where: { id: { [Op.in]: duesIds } },
				transaction: t,
			},
		);

		// Check if any affected dues list now has all its dues paid, and close it automatically if so
		const affectedDues = await DueModel.findAll({
			where: { id: { [Op.in]: duesIds } },
			attributes: ["dues_list_id"],
			raw: true,
			transaction: t,
		});

		const affectedListIds = [
			...new Set(affectedDues.map((d) => d.dues_list_id).filter(Boolean)),
		];

		for (const listId of affectedListIds) {
			const remainingUnpaidCount = await DueModel.count({
				where: {
					dues_list_id: listId,
					pay_id: null,
				},
				transaction: t,
			});

			if (remainingUnpaidCount === 0) {
				// 1. Close the dues list
				await DuesListModel.update(
					{ state: "مغلق" },
					{
						where: { id: listId },
						transaction: t,
					},
				);

				// 2. Mark all payment vouchers associated with this list as closed
				const allListDues = await DueModel.findAll({
					where: { dues_list_id: listId },
					attributes: ["pay_id"],
					raw: true,
					transaction: t,
				});

				const listPayIds = [
					...new Set(allListDues.map((d) => d.pay_id).filter(Boolean)),
				];

				if (listPayIds.length > 0) {
					await PayModel.update(
						{ is_closed: 1 },
						{
							where: { id: { [Op.in]: listPayIds } },
							transaction: t,
						},
					);
				}
			}
		}

		return await PayModel.findByPk(pay.id, { transaction: t });
	});
	res.status(200).json({
		state: "success",
		data,
	});
});

exports.getAllPays = catchAsync(async (req, res, next) => {
	const PayModel = getModel(getRequestYear(req), "pay");
	const whereConditions = {};

	if (req.query.name)
		whereConditions.name = { [Op.like]: `%${req.query.name}%` };
	const page = Number(req.query.page) || 0;
	const limit = Number(req.query.limit) || 0;
	let pays = [];
	if (page === 0 && limit === 0) {
		pays = await PayModel.findAll({
			where: whereConditions,
			order: [["id", "DESC"]],
			raw: true,
		});
	} else {
		pays = await PayModel.findAll({
			where: whereConditions,
			order: [["id", "DESC"]],
			limit: limit,
			offset: limit * page,
			raw: true,
		});
	}

	const total = await PayModel.count({ where: whereConditions });
	res.status(200).json({
		state: "success",
		pays,
		total,
	});
});
exports.getPay = catchAsync(async (req, res, next) => {
	const year = getRequestYear(req);
	const PayModel = getModel(year, "pay");
	const DueModel = getModel(year, "due");
	const BeneficiaryModel = getModel(year, "beneficiary");
	const DepartmentModel = getModel(year, "department");

	const DuesListModel = getModel(year, "duesList");

	const pay = await PayModel.findByPk(req.params.id, {
		raw: true,
	});
	if (!pay) {
		return next(new AppError(" سند الصرف غير موجود", 404));
	}
	const dues = await DueModel.findAll({
		where: { pay_id: req.params.id },
		include: [
			{
				model: DuesListModel,
				attributes: ["id", "title", "type", "department_id"],
				include: [
					{
						model: DepartmentModel,
						attributes: ["name"],
					},
				],
			},
			{
				model: BeneficiaryModel,
				attributes: ["name"],
			},
		],
	});
	pay.dues = dues;

	res.status(200).json({
		status: "success",
		pay,
	});
});
exports.deletePay = catchAsync(async (req, res, next) => {
	const year = getRequestYear(req);
	const PayModel = getModel(year, "pay");
	const DueModel = getModel(year, "due");

	try {
		await req.db.transaction(async (t) => {
			const pay = await PayModel.findByPk(req.params.id, { transaction: t });
			if (!pay) {
				throw new AppError("سند الصرف غير موجود", 404);
			}
			if (Number(pay.is_closed)) {
				throw new AppError("لا يمكن حذف سند صرف مغلق", 400);
			}
			await PayModel.destroy({
				where: { id: req.params.id },
				transaction: t,
			});
			await DueModel.update(
				{
					paid_at: null,
					pay_id: null,
				},
				{
					where: { pay_id: req.params.id },
					transaction: t,
				},
			);
		});
		res.status(200).json({
			state: "success",
		});
	} catch (error) {
		if (error instanceof AppError) {
			return next(error);
		}
		return next(new AppError(error.message, 500));
	}
});
