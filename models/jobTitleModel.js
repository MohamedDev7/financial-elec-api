// const { DataTypes } = require("sequelize");
// const sequelize = require("./../connection");
// const JobTitleModel = sequelize.define(
// 	"job_title",
// 	{
// 		title: {
// 			type: DataTypes.STRING,
// 			allowNull: false,
// 		},
// 		feeding_amount: {
// 			type: DataTypes.DOUBLE,
// 			allowNull: false,
// 		},
// 	},
// 	{ timestamps: false }
// );

// module.exports = JobTitleModel;
const { DataTypes } = require("sequelize");

function defineJobTitleModel(sequelize) {
	return sequelize.define(
		"job_title",
		{
			title: {
				type: DataTypes.STRING,
				allowNull: false,
			},
			feeding_amount: {
				type: DataTypes.DOUBLE,
				allowNull: false,
			},
			travel_allowance_amount: {
				type: DataTypes.DOUBLE,
				allowNull: false,
			},
			housing_allowance_amount: {
				type: DataTypes.DOUBLE,
				allowNull: false,
			},
			petrol_allowance_amount: {
				type: DataTypes.INTEGER,
				allowNull: false,
			},
		},
		{
			timestamps: false,

			underscored: true,
		}
	);
}

module.exports = defineJobTitleModel;
