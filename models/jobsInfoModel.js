const { DataTypes } = require("sequelize");
const sequelize = require("./../connection");
const JobTitleModel = require("./jobTitleModel");
const JobTypeModel = require("./jobTypeModel");
const BeneficiaryModel = sequelize.define(
	"beneficiary",
	{
		name: {
			type: DataTypes.STRING,
			allowNull: false,
		},
		job_title_id: {
			type: DataTypes.INTEGER,
			allowNull: false,
		},
		job_type_id: {
			type: DataTypes.INTEGER,
			allowNull: false,
		},
		phone_number: {
			type: DataTypes.INTEGER,
		},
		location: {
			type: DataTypes.STRING,
		},
	},
	{ timestamps: false }
);
BeneficiaryModel.belongsTo(JobTitleModel, { foreignKey: "job_title_id" });
BeneficiaryModel.belongsTo(JobTypeModel, { foreignKey: "job_type_id" });
module.exports = BeneficiaryModel;
