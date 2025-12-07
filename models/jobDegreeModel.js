// const { DataTypes } = require("sequelize");
// const sequelize = require("./../connection");
// const JobDegreeModel = sequelize.define(
// 	"job_degree",
// 	{
// 		degree: {
// 			type: DataTypes.INTEGER,
// 			allowNull: false,
// 		},
// 		salary: {
// 			type: DataTypes.DOUBLE,
// 			allowNull: false,
// 		},
// 	},
// 	{ timestamps: false }
// );

// module.exports = JobDegreeModel;
const { DataTypes } = require("sequelize");

function defineJobDegreeModel(sequelize) {
	return sequelize.define(
		"job_degree",
		{
			degree: {
				type: DataTypes.INTEGER,
				allowNull: false,
			},
			salary: {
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
			feeding_amount: {
				type: DataTypes.DOUBLE,
				allowNull: false,
			},
		},
		{
			timestamps: false,

			underscored: true,
		}
	);
}

module.exports = defineJobDegreeModel;
