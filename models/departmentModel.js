const { DataTypes } = require("sequelize");

function defineDepartmentModel(sequelize) {
	return sequelize.define(
		"department",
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

module.exports = defineDepartmentModel;
