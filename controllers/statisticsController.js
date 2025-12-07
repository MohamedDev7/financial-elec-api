const catchAsync = require("../utils/catchAsync");
const { getModel } = require("../utils/modelSelect");
exports.getAllStatistics = catchAsync(async (req, res, next) => {
	try {
		const DuesListModel = getModel(req.headers["x-year"], "duesList");
		const DueModel = getModel(req.headers["x-year"], "due");
		const ReceiveModel = getModel(req.headers["x-year"], "receive");
		const PayModel = getModel(req.headers["x-year"], "pay");
		const openDocs = await DuesListModel.findAll({
			where: { state: "قابل للدفع" },
			raw: true,
		});
		const unPaid = await DueModel.findAll({
			where: { pay_id: null },
			raw: true,
		});

		const receives = await ReceiveModel.findAll({
			attributes: [
				[req.db.fn("SUM", req.db.col("net_amount")), "total_amount"],
			],
			raw: true,
		});

		const pays = await PayModel.findAll({
			attributes: [
				[req.db.fn("SUM", req.db.col("net_amount")), "total_amount"],
			],
			raw: true,
		});
		res.status(200).json({
			state: "success",
			statistics: {
				openDocs: openDocs.length,
				unPaid: unPaid.length,
				balance: receives[0].total_amount - pays[0].total_amount,
			},
		});
	} catch (error) {
		throw error;
	}
});
