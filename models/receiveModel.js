// const { DataTypes } = require("sequelize");
// const sequelize = require("./../connection");
// const ReceiveModel = sequelize.define(
// 	"receive",
// 	{
// 		date: {
// 			type: DataTypes.DATE,
// 			allowNull: false,
// 		},
// 		amount: {
// 			type: DataTypes.DOUBLE,
// 			allowNull: false,
// 		},
// 		tax: {
// 			type: DataTypes.DOUBLE,
// 			allowNull: false,
// 		},
// 		net_amount: {
// 			type: DataTypes.DOUBLE,
// 			allowNull: false,
// 		},
// 		type: {
// 			type: DataTypes.STRING,
// 			allowNull: false,
// 		},
// 		money_from: {
// 			type: DataTypes.STRING,
// 			allowNull: false,
// 		},
// 		check_number: {
// 			type: DataTypes.INTEGER,
// 		},
// 	},
// 	{ timestamps: false }
// );
// module.exports = ReceiveModel;
const { DataTypes } = require("sequelize");

function defineReceiveModel(sequelize) {
	return sequelize.define(
		"receive",
		{
			date: {
				type: DataTypes.DATE,
				allowNull: false,
			},
			amount: {
				type: DataTypes.DOUBLE,
				allowNull: false,
			},
			tax: {
				type: DataTypes.DOUBLE,
				allowNull: false,
			},
			net_amount: {
				type: DataTypes.DOUBLE,
				allowNull: false,
			},
			type: {
				type: DataTypes.STRING,
				allowNull: false,
			},
			money_from: {
				type: DataTypes.STRING,
				allowNull: false,
			},
			check_number: {
				type: DataTypes.INTEGER,
			},
		},
		{
			timestamps: false,

			underscored: true,
		}
	);
}

module.exports = defineReceiveModel;
