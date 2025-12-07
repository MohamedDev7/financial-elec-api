const catchAsync = require("../utils/catchAsync");
const db = require("./../connection");
const AppError = require("../utils/appError");
exports.addSalaryAdvance = catchAsync(async (req, res, next) => {
	try {
		await db.beginTransactionPromise();
		const q = `INSERT INTO salary_advance (name, amount, date,financial_num,user_id) VALUES (?)`;
		const values = [
			req.body.name.name,
			req.body.amount,
			req.body.date,
			req.body.name.financial_num,
			req.user.id,
		];
		id = await db.query(q, [values]);
		q2 = `SELECT * FROM  salary_advance WHERE id= ?`;
		const salaryAdvance = await db.query(q2, id.insertId);

		await db.commitPromise();
		res.status(200).json({
			state: "success",
			salaryAdvance: salaryAdvance[0],
		});
	} catch (error) {
		await db.rollbackPromise();
		return next(new AppError(error, 500));
	}
});

exports.getSalaryAdvance = catchAsync(async (req, res, next) => {
	q = `SELECT * FROM  salary_advance WHERE id= ?`;
	const salaryAdvance = await db.query(q, req.params.id);
	res.status(200).json({
		state: "success",
		salaryAdvance: salaryAdvance[0],
	});
});
exports.getSalaryAdvanceByFinancialNum = catchAsync(async (req, res, next) => {
	q = `SELECT * FROM  salary_advance WHERE financial_num= ? AND isPaid=0`;
	const salaryAdvance = await db.query(q, req.params.id);

	res.status(200).json({
		state: "success",
		salaryAdvance,
	});
});
exports.getSalaryAdvancesForMultiBeneficiaries = catchAsync(
	async (req, res, next) => {
		const financialNums = [...new Set(req.body.map((el) => el.financial_num))];
		q = `SELECT financial_num, name, SUM(amount) AS total_amount
FROM salary_advance
WHERE financial_num IN (${financialNums}) AND isPaid = 0
GROUP BY financial_num, name`;
		const salaryAdvances = await db.query(q, req.params.id);

		res.status(200).json({
			state: "success",
			salaryAdvances,
		});
	}
);
exports.getAllSalaryAdvances = catchAsync(async (req, res, next) => {
	q = `SELECT * FROM  salary_advance ORDER BY id DESC`;
	const salaryAdvances = await db.query(q, req.params.id);

	res.status(200).json({
		state: "success",
		salaryAdvances,
	});
});
exports.deleteSalaryAdvance = catchAsync(async (req, res, next) => {
	const q = `DELETE FROM salary_advance WHERE id= ? `;
	const value = [req.params.id];
	await db.query(q, value);
	res.status(200).json({
		state: "success",
	});
});
