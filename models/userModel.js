const { DataTypes } = require("sequelize");

function defineUserModel(sequelize, PermissionModel, UserDuesTypeModel) {
	const UserModel = sequelize.define(
		"user",
		{
			username: {
				type: DataTypes.STRING,
				allowNull: false,
			},
			password: {
				type: DataTypes.STRING,
				allowNull: false,
			},
			first_name: {
				type: DataTypes.STRING,
				allowNull: true,
			},
			last_name: {
				type: DataTypes.STRING,
				allowNull: true,
			},
			phone_number: {
				type: DataTypes.BIGINT,
				allowNull: true,
			},
		},
		{
			timestamps: false,
			underscored: true,
		}
	);
	if (PermissionModel) {
		UserModel.hasMany(PermissionModel, { foreignKey: "user_id" });
	}
	if (UserDuesTypeModel) {
		UserModel.hasMany(UserDuesTypeModel, { foreignKey: "user_id" });
	}
	return UserModel;
}

module.exports = defineUserModel;
