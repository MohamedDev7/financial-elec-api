// const { DataTypes } = require("sequelize");
// const sequelize = require("./../connection");
// const JobTypeModel = sequelize.define(
// 	"job_type",
// 	{
// 		name: {
// 			type: DataTypes.STRING,
// 			allowNull: false,
// 		},
// 		max_feeding_days: {
// 			type: DataTypes.INTEGER,
// 			allowNull: false,
// 		},
// 		feeding_tax: {
// 			type: DataTypes.INTEGER,
// 			allowNull: false,
// 		},
// 		extra_hours_tax: {
// 			type: DataTypes.INTEGER,
// 			allowNull: false,
// 		},
// 		shift_bonus_tax: {
// 			type: DataTypes.INTEGER,
// 			allowNull: false,
// 		},
// 		max_shift_bonus_days: {
// 			type: DataTypes.INTEGER,
// 			allowNull: false,
// 		},
// 		max_extra_hours: {
// 			type: DataTypes.INTEGER,
// 			allowNull: false,
// 		},
// 	},
// 	{ timestamps: false }
// );

// module.exports = JobTypeModel;
const { DataTypes } = require("sequelize");

function defineJobTypeModel(sequelize) {
	return sequelize.define(
		"job_type",
		{
			name: {
				type: DataTypes.STRING,
				allowNull: false,
			},
			max_feeding_days: {
				type: DataTypes.INTEGER,
				allowNull: false,
			},
			feeding_tax: {
				type: DataTypes.INTEGER,
				allowNull: false,
			},
			extra_hours_tax: {
				type: DataTypes.INTEGER,
				allowNull: false,
			},
			shift_bonus_tax: {
				type: DataTypes.INTEGER,
				allowNull: false,
			},
			travel_allowance_tax: {
				type: DataTypes.INTEGER,
				allowNull: false,
			},
			max_shift_bonus_days: {
				type: DataTypes.INTEGER,
				allowNull: false,
			},
			max_extra_hours: {
				type: DataTypes.INTEGER,
				allowNull: false,
			},
			max_travel_allowance_days: {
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

module.exports = defineJobTypeModel;
