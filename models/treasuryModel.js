const { DataTypes } = require("sequelize");
const sequelize = require("./../connection");
const TreasuryModel = sequelize.define(
	"Treasury",
	{
		name: {
			type: DataTypes.STRING,
			allowNull: false,
		},
		balance: {
			type: DataTypes.DOUBLE,
			allowNull: false,
		},
	},
	{ timestamps: false }
);
module.exports = TreasuryModel;
