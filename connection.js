const { Sequelize } = require("sequelize");
require("mysql2");
const sequelizeElec = new Sequelize("elec", "root", "717252160", {
	host: "localhost",
	dialect: "mysql",
	logging: false,
});
const sequelizeElec2024 = new Sequelize("elec-2024", "root", "717252160", {
	host: "localhost",
	dialect: "mysql",
	logging: false,
});
module.exports = {
	sequelizeElec,
	sequelizeElec2024,
};
