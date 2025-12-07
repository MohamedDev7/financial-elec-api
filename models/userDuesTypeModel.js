// const { DataTypes } = require("sequelize");
// const sequelize = require("./../connection");
// const UserModel = sequelize.define(
// 	"user",
// 	{
// 		// Model attributes are defined here
// 		username: {
// 			type: DataTypes.STRING,
// 			allowNull: false,
// 		},
// 		password: {
// 			type: DataTypes.STRING,
// 			allowNull: false,
// 		},
// 		first_name: {
// 			type: DataTypes.STRING,
// 		},
// 		last_name: {
// 			type: DataTypes.STRING,
// 		},
// 		phone_number: {
// 			type: DataTypes.BIGINT,
// 		},
// 	},
// 	{ timestamps: false }
// );

// module.exports = UserModel;
const { DataTypes } = require("sequelize");

function defineUserDuesTypeModelModel(sequelize, DuesTypeModel) {
	const UserDuesType = sequelize.define(
		"user_dues_type",
		{
			user_id: {
				type: DataTypes.INTEGER,
				allowNull: false,
			},
			dues_type_id: {
				type: DataTypes.INTEGER,
				allowNull: false,
			},
		},
		{
			timestamps: false,
			underscored: true,
		}
	);
	// if (UserModel) {
	// 	UserDuesType.belongsTo(UserModel, {
	// 		foreignKey: "user_id",
	// 	});
	// }
	if (DuesTypeModel) {
		UserDuesType.belongsTo(DuesTypeModel, {
			foreignKey: "dues_type_id",
		});
	}
	return UserDuesType;
}

module.exports = defineUserDuesTypeModelModel;
