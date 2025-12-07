// const { DataTypes } = require("sequelize");
// const sequelize = require("./../connection");
// const DueTypeModel = sequelize.define(
// 	"due_types",
// 	{
// 		name: {
// 			type: DataTypes.STRING,
// 			allowNull: false,
// 		},
// 	},
// 	{ timestamps: false }
// );
// module.exports = DueTypeModel;
const { DataTypes } = require("sequelize");

function defineDueTypeModel(sequelize) {
	return sequelize.define(
		"due_types",
		{
			name: {
				type: DataTypes.STRING,
				allowNull: false,
			},
		},
		{
			timestamps: false,

			underscored: true,
		}
	);
}

module.exports = defineDueTypeModel;
