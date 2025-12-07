const TreasuryModel = require("../models/treasuryModel");
const catchAsync = require("../utils/catchAsync");
const sequelize = require("./../connection");
const { Op } = require("sequelize");
exports.getAllTreasuries = catchAsync(async (req, res, next) => {
	try {
		const treasuries = await TreasuryModel.findAll();
		res.status(200).json({
			state: "success",
			treasuries,
		});
	} catch (error) {
		res.status(501).json({
			state: "error",
			error,
		});
	}
});
exports.getTreasury = catchAsync(async (req, res, next) => {
	try {
		const treasuries = await TreasuryModel.findOne({
			where: { id: req.params.id },
		});
		res.status(200).json({
			status: "success",
			treasuries,
		});
	} catch (error) {
		res.status(501).json({
			state: "error",
			error,
		});
	}
});
exports.addTreasury = catchAsync(async (req, res, next) => {
	try {
		await sequelize.transaction(async (t) => {
			await TreasuryModel.create(
				{
					name: req.body.name,
					balance: req.body.balance,
				},
				{ transaction: t }
			);
		});
		res.status(200).json({
			state: "success",
		});
	} catch (error) {
		res.status(501).json({
			state: "error",
			error,
		});
	}
});
exports.deleteTreasury = catchAsync(async (req, res, next) => {
	try {
		await sequelize.transaction(async (t) => {
			await TreasuryModel.destroy({
				where: { id: req.params.id },
				transaction: t,
			});
		});
		res.status(200).json({ state: "success" });
	} catch (error) {
		res.status(501).json({
			state: "error",
			error,
		});
	}
});

exports.updateTreasury = catchAsync(async (req, res, next) => {
	{
		try {
			await sequelize.transaction(async (t) => {
				await TreasuryModel.update(
					{ name: req.body.name },
					{ where: { id: req.params.id }, transaction: t }
				);
			});
			res.status(200).json({ state: "success" });
		} catch (error) {
			res.status(501).json({
				state: "error",
				error,
			});
		}
	}
});
