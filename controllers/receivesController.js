const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");

const { Op } = require("sequelize");

const { getModel } = require("../utils/modelSelect");

const getRequestYear = (req) =>
	req.year || req.headers["x-year"] || process.env.YEAR;

exports.addReceive = catchAsync(async (req, res, next) => {
	if (!Array.isArray(req.body.added) || req.body.added.length === 0) {
		return next(
			new AppError("يرجى اختيار كشوفات مستحقات صالحة وعدم تكرارها", 400),
		);
	}

	const rawIds = req.body.added.map((el) => Number(el?.dueList_id));
	const hasInvalidId = rawIds.some((id) => !Number.isInteger(id) || id <= 0);
	const listIds = [...new Set(rawIds)];
	if (hasInvalidId || listIds.length !== rawIds.length) {
		return next(
			new AppError("يرجى اختيار كشوفات مستحقات صالحة وعدم تكرارها", 400),
		);
	}

	try {
		let receive;
		await req.db.transaction(async (t) => {
			const year = getRequestYear(req);
			const ReceiveModel = getModel(year, "receive");
			const DuesListModel = getModel(year, "duesList");
			const DueModel = getModel(year, "due");

			const lists = await DuesListModel.findAll({
				where: { id: { [Op.in]: listIds } },
				raw: true,
				transaction: t,
			});
			if (lists.length !== listIds.length) {
				throw new AppError("أحد كشوفات المستحقات المحددة غير موجود", 404);
			}

			const invalidList = lists.find(
				(list) => list.state !== "تمت المراجعة" || list.receive_id !== null,
			);
			if (invalidList) {
				throw new AppError(
					"لا يمكن إنشاء سند استلام إلا لكشوفات حالتها (تمت المراجعة) ولم يتم استلام مبلغها مسبقاً",
					400,
				);
			}

			const paidCount = await DueModel.count({
				where: {
					dues_list_id: { [Op.in]: listIds },
					pay_id: { [Op.ne]: null },
				},
				transaction: t,
			});
			if (paidCount > 0) {
				throw new AppError(
					"لا يمكن إنشاء سند استلام لوجود مستحقات مصروفة مرتبطة بأحد الكشوفات المحددة",
					400,
				);
			}

			const dues = await DueModel.findAll({
				where: { dues_list_id: { [Op.in]: listIds } },
				attributes: ["amount", "tax"],
				raw: true,
				transaction: t,
			});
			if (dues.length === 0) {
				throw new AppError(
					"لا يمكن إنشاء سند استلام لكشوفات لا تحتوي على مستحقات",
					400,
				);
			}

			const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
			const totalAmount = round2(
				dues.reduce((sum, d) => sum + (Number(d.amount) || 0), 0),
			);
			const totalTax = round2(
				dues.reduce((sum, d) => sum + (Number(d.tax) || 0), 0),
			);
			const totalNet = round2(totalAmount - totalTax);

			const parseOptionalAmount = (val) => {
				if (val === undefined || val === null || val === "") return null;
				const num = Number(val);
				return Number.isFinite(num) ? round2(num) : NaN;
			};
			const clientAmount = parseOptionalAmount(req.body.amount);
			const clientTax = parseOptionalAmount(req.body.tax);
			const clientNet = parseOptionalAmount(req.body.net_amount);
			const TOLERANCE = 0.01;
			const hasMismatch =
				(clientAmount !== null &&
					(!Number.isFinite(clientAmount) ||
						Math.abs(clientAmount - totalAmount) > TOLERANCE)) ||
				(clientTax !== null &&
					(!Number.isFinite(clientTax) ||
						Math.abs(clientTax - totalTax) > TOLERANCE)) ||
				(clientNet !== null &&
					(!Number.isFinite(clientNet) ||
						Math.abs(clientNet - totalNet) > TOLERANCE));
			if (hasMismatch) {
				const displayedClientNet =
					clientNet !== null && Number.isFinite(clientNet) ? clientNet : "-";
				throw new AppError(
					`لا يمكن حفظ سند الاستلام لعدم تطابق المبلغ مع مجموع الكشوفات الفعلي (المُرسل صافي: ${displayedClientNet}، الفعلي صافي: ${totalNet}). يرجى تحديث الصفحة والمراجعة`,
					400,
				);
			}

			receive = await ReceiveModel.create(
				{
					money_from: req.body.from,
					net_amount: totalNet,
					amount: totalAmount,
					tax: totalTax,
					type: req.body.type,
					check_number: req.body.checkNumber ?? req.body.check_number ?? null,
					date: req.body.date,
				},
				{ transaction: t, raw: true },
			);

			const [updatedCount] = await DuesListModel.update(
				{ receive_id: receive.id, state: "قابل للدفع" },
				{
					where: {
						id: { [Op.in]: listIds },
						state: "تمت المراجعة",
						receive_id: null,
					},
					transaction: t,
				},
			);
			if (updatedCount !== listIds.length) {
				throw new AppError(
					"تغيّرت حالة أحد الكشوفات أثناء الحفظ، يرجى تحديث الصفحة والمحاولة مرة أخرى",
					409,
				);
			}
		});
		res.status(200).json({
			state: "success",
			receive,
		});
	} catch (error) {
		if (error instanceof AppError) {
			return next(error);
		}
		return next(
			new AppError(error.message || "حدث خطأ أثناء إنشاء سند الاستلام", 500),
		);
	}
});
// exports.addMultiReceives = catchAsync(async (req, res, next) => {
// 	const transaction = await req.db.transaction();

// 	try {
// 		const receivesData = req.body.added.map((el) => ({
// 			money_from: req.body.from,
// 			title: el.title,
// 			amount: el.amount,
// 			receiver: "",
// 			type: req.body.type,
// 			check_number: req.body.checkNumber,
// 			dues_list_id: el.duesListId,
// 			date: req.body.date,
// 		}));

// 		const ids = req.body.added.map((el) => el.duesListId);

// 		await ReceiveModel.bulkCreate(receivesData, { transaction });

// 		await DuesListModel.update(
// 			{ money_received: 1, state: "payable" },
// 			{
// 				where: { id: { [Op.in]: ids } },
// 				transaction,
// 			}
// 		);

// 		await DueModel.update(
// 			{ state: "unPaid" },
// 			{
// 				where: { dues_list_id: { [Op.in]: ids } },
// 				transaction,
// 			}
// 		);

// 		await transaction.commit();

// 		res.status(200).json({
// 			state: "success",
// 		});
// 	} catch (error) {
// 		await transaction.rollback();
// 		throw error;
// 	}
// });
exports.getAllReceives = catchAsync(async (req, res, next) => {
	const ReceiveModel = getModel(getRequestYear(req), "receive");
	const page = Number(req.query.page) || 0;
	const limit = Number(req.query.limit) || 0;
	let receives = [];
	if (page === 0 && limit === 0) {
		receives = await ReceiveModel.findAll({
			order: [["id", "DESC"]],
			raw: true,
		});
	} else {
		receives = await ReceiveModel.findAll({
			order: [["id", "DESC"]],
			limit: limit,
			offset: limit * page,
			raw: true,
		});
	}
	const total = await ReceiveModel.count();
	res.status(200).json({
		state: "success",
		receives,
		total,
	});
});
exports.getReceiveById = catchAsync(async (req, res, next) => {
	const year = getRequestYear(req);
	const ReceiveModel = getModel(year, "receive");
	const DuesListModel = getModel(year, "duesList");
	const receive = await ReceiveModel.findByPk(req.params.id, { raw: true });
	let duesLists = [];
	if (receive) {
		duesLists = await DuesListModel.findAll({
			where: {
				receive_id: req.params.id,
			},
			raw: true,
		});
	}
	receive.duesLists = duesLists;
	res.status(200).json({
		state: "success",
		receive,
	});
});
exports.deleteReceives = catchAsync(async (req, res, next) => {
	const year = getRequestYear(req);
	const ReceiveModel = getModel(year, "receive");
	const DuesListModel = getModel(year, "duesList");
	const DueModel = getModel(year, "due");
	try {
		await req.db.transaction(async (t) => {
			const duesLists = await DuesListModel.findAll({
				where: {
					receive_id: {
						[Op.in]: req.body.ids,
					},
				},
				transaction: t,
				raw: true,
			});
			const dues = await DueModel.findAll({
				where: {
					dues_list_id: {
						[Op.in]: duesLists.map((el) => el.id),
					},
					pay_id: {
						[Op.ne]: null,
					},
				},
				transaction: t,
			});
			if (dues.length > 0) {
				throw new AppError(
					"لا يمكن حذف السند بسبب صرف المستحقات المرتبطة به",
					400,
				);
			}
			await DuesListModel.update(
				{ state: "تمت المراجعة", receive_id: null },
				{
					where: { id: { [Op.in]: duesLists.map((el) => el.id) } },
					transaction: t,
				},
			);
			await ReceiveModel.destroy({
				where: {
					id: {
						[Op.in]: req.body.ids,
					},
				},
				transaction: t,
			});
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
