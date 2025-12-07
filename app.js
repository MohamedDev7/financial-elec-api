const express = require("express");
const globalErrorHandler = require("./controllers/errorController");
const authRouter = require("./routes/authRoutes");
const userRouter = require("./routes/userRoutes");
const authController = require("./controllers/authController");
const duesRouter = require("./routes/duesRoute");
const beneficiariesRouter = require("./routes/beneficiariesRoute");
const jobInfoRouter = require("./routes/jobInfoRoute");
const dueTypesRouter = require("./routes/dueTypesRoute");
const departmentsRoute = require("./routes/departmentsRoute");
const duesListsRouter = require("./routes/duesListsRoute");
const receivesRouter = require("./routes/receivesRoute");
const payRouter = require("./routes/payRoute");
const salaryAdvanceRouter = require("./routes/salaryAdvanceRoute");
const statisticsRouter = require("./routes/statisticsRoute");
const searchRouter = require("./routes/searchRoute");
const reportsRouter = require("./routes/reportsRoutes");
const smsRouter = require("./routes/smsRoute");
const cors = require("cors");
const AppError = require("./utils/appError");
const { selectDbMiddleware } = require("./controllers/dbSelectController");
const corsOptions = {
	origin: "http://localhost:5173",
	// "Access-Control-Allow-Credentials": true,
	// optionSuccessStatus: 200,
	credentials: false,
};

// Get a list of available devices
const app = express();
app.use((req, res, next) => {
	res.header("Access-Control-Allow-Credentials", true);
	next();
});
app.use(cors(corsOptions));
app.use(express.json());
app.use("/api/v1/auth", authRouter);
app.all("/*", authController.protect);
app.all("/*", authController.restrictToDueType);
app.use("/*", selectDbMiddleware);
app.use("/api/v1/users", userRouter);
app.use("/api/v1/dues", duesRouter);
app.use("/api/v1/beneficiaries", beneficiariesRouter);
app.use("/api/v1/jobs", jobInfoRouter);
app.use("/api/v1/dueTypes", dueTypesRouter);
app.use("/api/v1/duesLists", duesListsRouter);
app.use("/api/v1/receives", receivesRouter);
app.use("/api/v1/pay", payRouter);
app.use("/api/v1/salaryAdvance", salaryAdvanceRouter);
app.use("/api/v1/statistics", statisticsRouter);
app.use("/api/v1/search", searchRouter);
app.use("/api/v1/reports", reportsRouter);
app.use("/api/v1/departments", departmentsRoute);
app.use("/api/v1/sms", smsRouter);

app.all("/*", (req, res, next) => {
	next(new AppError(`cant find ${req.originalUrl} on this server`, 404));
});
app.use(globalErrorHandler);
module.exports = app;
