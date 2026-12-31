const AppError = require("../utils/appError");
const catchAsync = require("../utils/catchAsync");
const { fn, col, literal, Op, where, Sequelize } = require("sequelize");
const { getModel } = require("../utils/modelSelect");
const { raw } = require("mysql");

const getRequestYear = (req) =>
	req.year || req.headers["x-year"] || process.env.YEAR;

exports.getAllDuesLists = catchAsync(async (req, res, next) => {
	try {
		const DuesListModel = getModel(getRequestYear(req), "duesList");
		const DueModel = getModel(getRequestYear(req), "due");
		const DepartmentModel = getModel(getRequestYear(req), "department");
		const userTypes = req.DueTypes.map((el) => el.name);
		const duesTypes = req.query.type
			? req.query.type.split(",").filter((s) => s.length > 0)
			: [];

		const whereConditions = {
			type: {
				[Sequelize.Op.in]: duesTypes.length > 0 ? duesTypes : userTypes,
			},
		};

		if (req.query.state)
			whereConditions.state = { [Op.in]: req.query.state.split(",") };
		// if (req.query.type)
		// 	whereConditions.type = { [Op.in]: req.query.type.split(",") };
		if (req.query.month)
			whereConditions.month = { [Op.in]: req.query.month.split(",") };

		if (req.query.department) {
			// Split and filter out empty strings and trim spaces
			const depIds = req.query.department
				.split(",")
				.map((id) => id.trim())
				.filter((id) => id.length > 0);

			if (depIds.length > 0) {
				whereConditions[Op.or] = depIds.map((depId) =>
					where(literal(`FIND_IN_SET(${depId}, department_id)`), { [Op.gt]: 0 })
				);
			}
		}

		if (req.query.id) whereConditions.id = req.query.id;
		const page = Number(req.query.page) || 0;
		const limit = Number(req.query.limit) || 0;
		let duesLists;

		if (page === 0 && limit === 0) {
			duesLists = await DuesListModel.findAll({
				where: whereConditions,
				// include: [
				// 	{
				// 		model: DepartmentModel,
				// 		attributes: ["name"],
				// 	},
				// ],
				order: [["id", "DESC"]],
				raw: true,
			});
		} else {
			duesLists = await DuesListModel.findAll({
				where: whereConditions,
				// include: [
				// 	{
				// 		model: DepartmentModel,
				// 		attributes: ["name"],
				// 	},
				// ],
				order: [["id", "DESC"]],
				limit: limit,
				offset: limit * page,
				raw: true,
			});
		}

		const total = await DuesListModel.count({ where: whereConditions });
		const dues = await DueModel.findAll({
			where: {
				dues_list_id: {
					[Op.in]: duesLists.map((el) => el.id),
				},
			},
			attributes: [
				"dues_list_id",
				[fn("SUM", col("amount")), "totalAmount"],
				[fn("SUM", col("tax")), "totalTax"],
				[literal("SUM(amount) - SUM(tax)"), "netAmount"],
			],
			group: ["dues_list_id"],
			raw: true,
		});
		const duesStates = await DueModel.findAll({
			where: {
				dues_list_id: {
					[Op.in]: duesLists.map((el) => el.id),
				},
			},
			attributes: ["id", "dues_list_id", "pay_id"],
			raw: true,
		});
		const departments = await DepartmentModel.findAll({ raw: true });

		duesLists.forEach((el) => {
			// const departmentIds = el.department_id?.split(",");
			// const departmentMatch = departments.filter((dep) =>
			// 	departmentIds?.includes(dep.id.toString())
			// );
			// const departmentName = departmentMatch.map((dep) => dep.name).join(", ");
			const due = dues.find((due) => due.dues_list_id === el.id);
			const unPaid = duesStates.filter(
				(dueState) => !dueState.pay_id && dueState.dues_list_id === el.id
			);
			// el.title = el.title || `${el.type} لـ ${departmentName} لشهر ${el.month}`;
			el.amount = due?.totalAmount || 0;
			el.tax = due?.totalTax || 0;
			el.net_amount = due?.netAmount || 0;
			el.is_paid = unPaid.length > 0 ? false : true;
		});

		res.status(200).json({
			state: "success",
			duesLists,
			total,
		});
	} catch (error) {
		// Handle AppError instances properly
		if (error instanceof AppError) {
			return next(error);
		}
		// Handle other errors
		return next(
			new AppError(error.message || "حدث خطأ أثناء جلب كشوفات المستحقات", 500)
		);
	}
});
exports.getDuesList = catchAsync(async (req, res, next) => {
	const year = getRequestYear(req);
	const DuesListModel = getModel(year, "duesList");
	const DueModel = getModel(year, "due");
	const JobTitleModel = getModel(year, "jobTitle");
	const JobTypeModel = getModel(year, "jobType");
	const JobDegreeModel = getModel(year, "jobDegree");
	const BeneficiaryModel = getModel(year, "beneficiary");

	const duesList = await DuesListModel.findByPk(req.params.id, {
		raw: true,
	});
	if (!duesList) {
		return next(new AppError("كشف المستحقات غير موجود", 404));
	}
	const dues = await DueModel.findAll({
		where: { dues_list_id: req.params.id },
		include: [
			{
				model: BeneficiaryModel,
				attributes: ["name"],
				include: [
					{
						model: JobTitleModel,
					},
					{
						model: JobTypeModel,
					},
					{
						model: JobDegreeModel,
					},
				],
			},
		],
	});
	duesList.dues = dues;
	res.status(200).json({
		status: "success",
		duesList,
	});
});
exports.addDuesList = catchAsync(async (req, res, next) => {
	try {
		await req.db.transaction(async (t) => {
			const year = getRequestYear(req);
			const DuesListModel = getModel(year, "duesList");
			const DueModel = getModel(year, "due");
			const DepartmentModel = getModel(year, "department");
			const JobTitleModel = getModel(year, "jobTitle");
			const departments = await DepartmentModel.findAll({
				raw: true,
			});
			const jobTitles = await JobTitleModel.findAll({
				raw: true,
			});
			const department = req.body.department?.join(",");
			let title = "";
			if (req.body.type === "اخرى") {
				title = req.body.title;
			} else if (req.body.type === "مخصصات بترول") {
				const jobTitle = req.body.jobTitle?.join(",");
				const uniqueJobTitles = [...new Set(jobTitle.split(","))];
				const jobTitleNames = uniqueJobTitles
					.map((jobTitleId) => {
						const jobTitle = jobTitles.find(
							(jobTitle) => jobTitle.id === Number(jobTitleId)
						);
						return jobTitle?.title;
					})
					.join(", ");
				title = `مخصصات بترول لشهر ${req.body.month} لـ ${jobTitleNames}`;
			} else {
				const uniqueDepartments = [...new Set(department.split(","))];
				const departmentNames = uniqueDepartments
					.map((depId) => {
						const department = departments.find(
							(dep) => dep.id === Number(depId)
						);
						return department?.name;
					})
					.join(", ");
				title = `${req.body.type} لشهر ${req.body.month} لـ ${departmentNames}`;
			}
			const duesList = await DuesListModel.create(
				{
					reference_number: req.body.reference_number,
					date: req.body.date,
					state: "تحت المراجعة",
					type: req.body.type,
					receive_id: null,
					title: title,
					department_id: department || null,
					month: req.body.month,
				},
				{ transaction: t }
			);
			let dues = [];
			if (req.body.type === "غذاءات") {
				dues = req.body.addedEmployees.map((el) => ({
					...el,
					id: null,
					state: "تحت المراجعة",
					dues_list_id: duesList.id,
					added_at: req.body.date,
					month: req.body.month,
					type: req.body.type,
				}));
			} else if (req.body.type === "اضافي") {
				dues = req.body.addedEmployees.map((el) => ({
					...el,
					id: null,
					state: "تحت المراجعة",
					dues_list_id: duesList.id,
					added_at: req.body.date,
					month: req.body.month,
					type: req.body.type,
				}));
			} else if (req.body.type === "علاوة نوبة") {
				dues = req.body.addedEmployees.map((el) => ({
					...el,
					id: null,
					state: "تحت المراجعة",
					dues_list_id: duesList.id,
					added_at: req.body.date,
					month: req.body.month,
					type: req.body.type,
				}));
			} else if (req.body.type === "بدل سفر") {
				dues = req.body.addedEmployees.map((el) => ({
					...el,
					id: null,
					state: "تحت المراجعة",
					dues_list_id: duesList.id,
					added_at: req.body.date,
					month: req.body.month,
					type: req.body.type,
				}));
			} else if (req.body.type === "مخصصات بترول") {
				const checkDues = await DueModel.findAll({
					where: { month: req.body.month, type: "مخصصات بترول" },
					attributes: ["beneficiary_id"],
					raw: true,
				});

				if (
					req.body.addedEmployees.some((el) =>
						checkDues.some(
							(checkDue) => checkDue.beneficiary_id === el.beneficiary_id
						)
					)
				) {
					throw new AppError("تم صرف مخصصات البترول لهذا الشهر من قبل", 500);
				}
				dues = req.body.addedEmployees.map((el) => ({
					...el,
					id: null,
					state: "تحت المراجعة",
					dues_list_id: duesList.id,
					added_at: req.body.date,
					month: req.body.month,
					type: req.body.type,
				}));
			} else {
				dues = req.body.addedEmployees.map((el) => ({
					...el,
					id: null,
					state: "تحت المراجعة",
					dues_list_id: duesList.id,
					added_at: req.body.date,
					type: req.body.type,
				}));
			}

			await DueModel.bulkCreate(dues, { transaction: t });
		});
		res.status(200).json({
			state: "success",
		});
	} catch (error) {
		// Handle AppError instances properly
		if (error instanceof AppError) {
			return next(error);
		}
		// Handle other errors
		return next(
			new AppError(error.message || "حدث خطأ أثناء إضافة كشف المستحقات", 500)
		);
	}
});

exports.updateDuesListState = catchAsync(async (req, res, next) => {
	try {
		await req.db.transaction(async (t) => {
			const year = getRequestYear(req);
			const DuesListModel = getModel(year, "duesList");
			const DueModel = getModel(year, "due");
			const PayModel = getModel(year, "pay");

			if (
				req.body.state === "تحت المراجعة" ||
				req.body.state === "تمت المراجعة"
			) {
				const protectedLists = await DuesListModel.findAll({
					where: {
						id: {
							[Op.in]: req.body.duesLists,
						},
						[Op.or]: [
							{ state: { [Op.in]: ["قابل للدفع", "مغلق"] } },
							{ receive_id: { [Op.ne]: null } },
						],
					},
					transaction: t,
				});
				if (protectedLists.length > 0) {
					throw new AppError(
						"لا يمكن إرجاع كشف تم استلام مبلغه أو إغلاقه إلى (تحت المراجعة) أو (تمت المراجعة)",
						400
					);
				}
				const paidCount = await DueModel.count({
					where: {
						dues_list_id: {
							[Op.in]: req.body.duesLists,
						},
						pay_id: { [Op.ne]: null },
					},
					transaction: t,
				});
				if (paidCount > 0) {
					throw new AppError(
						"لا يمكن تغيير حالة كشف لوجود مستحقات مصروفة مرتبطة به",
						400
					);
				}
				await DuesListModel.update(
					{ state: req.body.state },
					{
						where: {
							id: {
								[Op.in]: req.body.duesLists,
							},
						},
						transaction: t,
					}
				);
			} else if (req.body.state === "قابل للدفع") {
				const duesLists = await DuesListModel.findAll({
					where: {
						id: {
							[Op.in]: req.body.duesLists,
						},
						state: { [Op.notIn]: ["مستلمة", "قابل للدفع"] },
					},
					transaction: t,
				});
				if (duesLists.length > 0) {
					throw new AppError(
						"لا يمكن تغيير الحالة لوجود كشوفات لم يتم استلام المبالغ الخاصة بها",
						500
					);
				}
				await DuesListModel.update(
					{ state: req.body.state },
					{
						where: {
							id: {
								[Op.in]: req.body.duesLists,
							},
						},
						transaction: t,
					}
				);
			} else if (req.body.state === "مغلق") {
				const dues = await DueModel.findAll({
					where: {
						dues_list_id: {
							[Op.in]: req.body.duesLists,
						},
					},
					raw: true,
					transaction: t,
				});
				const unPaid = dues.filter((el) => !el.pay_id);
				if (unPaid.length > 0) {
					throw new AppError(
						"لا يمكن اغلاق هذا الكشف لعدم دفع كافة المستحقات المرتبطه به",
						500
					);
				} else {
					const paysIds = [
						...new Set(dues.map((el) => el.pay_id).filter(Boolean)),
					];
					await DuesListModel.update(
						{ state: req.body.state },
						{
							where: {
								id: {
									[Op.in]: req.body.duesLists,
								},
							},
							transaction: t,
						}
					);
					if (paysIds.length > 0) {
						await PayModel.update(
							{ is_closed: 1 },
							{
								where: {
									id: {
										[Op.in]: paysIds,
									},
								},
								transaction: t,
							}
						);
					}
				}
			}
		});
		res.status(200).json({
			state: "success",
		});
	} catch (error) {
		// Handle AppError instances properly
		if (error instanceof AppError) {
			return next(error);
		}
		// Handle other errors
		return next(
			new AppError(error.message || "حدث خطأ أثناء تحديث حالة الكشف", 500)
		);
	}
});
exports.approveDuesList = catchAsync(async (req, res, next) => {
	const transaction = await req.db.transaction();

	try {
		const year = getRequestYear(req);
		const DuesListModel = getModel(year, "duesList");
		const DueModel = getModel(year, "due");

		await DuesListModel.update(
			{ is_approved: req.body.approve },
			{
				where: { id: { [Op.in]: req.body.ids } },
				transaction,
			}
		);

		await DueModel.update(
			{ is_approved: req.body.approve },
			{
				where: { dues_list_id: { [Op.in]: req.body.ids } },
				transaction,
			}
		);

		await transaction.commit();
		res.status(200).json({
			state: "success",
		});
	} catch (error) {
		await transaction.rollback();
		// Handle AppError instances properly
		if (error instanceof AppError) {
			return next(error);
		}
		// Handle other errors
		return next(
			new AppError(
				error.message || "حدث خطأ أثناء الموافقة على كشف المستحقات",
				500
			)
		);
	}
});
exports.updateDuesList = catchAsync(async (req, res, next) => {
	try {
		await req.db.transaction(async (t) => {
			const year = getRequestYear(req);
			const DuesListModel = getModel(year, "duesList");
			const DueModel = getModel(year, "due");
			const existingDuesList = await DuesListModel.findByPk(req.params.id, {
				transaction: t,
			});
			if (!existingDuesList) {
				throw new AppError("كشف المستحقات غير موجود", 404);
			}
			if (existingDuesList.state !== "تحت المراجعة") {
				throw new AppError("لا يمكن تعديل هذا الكشف إلا إذا كانت حالته (تحت المراجعة)", 400);
			}
			if (existingDuesList.receive_id !== null) {
				throw new AppError("لا يمكن تعديل كشف مرتبط بسند استلام", 400);
			}
			const paidCount = await DueModel.count({
				where: {
					dues_list_id: req.params.id,
					pay_id: { [Op.ne]: null },
				},
				transaction: t,
			});
			if (paidCount > 0) {
				throw new AppError("لا يمكن تعديل كشف لوجود مستحقات مصروفة مرتبطة به", 400);
			}
			const DepartmentModel = getModel(year, "department");
			const JobTitleModel = getModel(year, "jobTitle");
			const departments = await DepartmentModel.findAll({
				raw: true,
			});
			const jobTitles = await JobTitleModel.findAll({
				raw: true,
			});
			// check if month and type is petrol allowance and there is another dues list with the same month and type
			if (req.body.type === "مخصصات بترول") {
				await DueModel.destroy({
					where: {
						beneficiary_id: {
							[Op.in]: req.body.addedEmployees.map((el) => el.id),
						},
						month: req.body.month,
						type: "مخصصات بترول",
					},
					transaction: t,
				});
				const dues = await DueModel.findAll({
					where: {
						month: req.body.month,
						type: "مخصصات بترول",
					},
					attributes: ["beneficiary_id"],
					raw: true,
					transaction: t,
				});
				if (
					req.body.addedEmployees.some((el) =>
						dues.some(
							(checkDue) => checkDue.beneficiary_id === el.beneficiary_id
						)
					)
				) {
					throw new AppError("تم صرف مخصصات البترول لهذا الشهر من قبل", 500);
				}
			}
			const department = req.body.department?.join(",");
			let title = "";
			if (req.body.type === "اخرى") {
				title = req.body.title;
			} else if (req.body.type === "مخصصات بترول") {
				const jobTitle = req.body.jobTitle?.join(",");
				const uniqueJobTitles = [...new Set(jobTitle.split(","))];

				const jobTitleNames = uniqueJobTitles
					.map((jobTitleId) => {
						const jobTitle = jobTitles.find(
							(jobTitle) => jobTitle.id === Number(jobTitleId)
						);
						return jobTitle?.title;
					})
					.join(", ");
				title = `مخصصات بترول لشهر ${req.body.month} لـ ${jobTitleNames}`;
			} else {
				const uniqueDepartments = [...new Set(department.split(","))];
				const departmentNames = uniqueDepartments
					.map((depId) => {
						const department = departments.find(
							(dep) => dep.id === Number(depId)
						);
						return department?.name;
					})
					.join(", ");
				title = `${req.body.type} لشهر ${req.body.month} لـ ${departmentNames}`;
			}

			await DuesListModel.update(
				{
					reference_number: req.body.reference_number,
					date: req.body.date,
					state: "تحت المراجعة",
					title: title,
					type: req.body.detailedType,
					receive_id: null,
					month: req.body.month,
					department_id: department,
				},
				{
					where: { id: req.params.id },
					transaction: t,
				}
			);

			//updating dues
			let duesToAdd = [];
			let duesToEdit = [];
			let duesToDelete = [];
			req.body.addedEmployees.forEach((el) => {
				if (el.db_id) {
					duesToEdit.push({
						...el,
						id: el.db_id,
						added_at: req.body.date,
						month: req.body.month,
					});
				}
				if (!el.db_id) {
					duesToAdd.push({
						...el,
						id: null,
						state: "تحت المراجعة",
						dues_list_id: req.params.id,
						added_at: req.body.date,
						month: req.body.month,
						type: req.body.type,
					});
				}
			});

			const dbDues = await DueModel.findAll({
				where: {
					dues_list_id: req.params.id,
				},
				raw: true,
			});
			duesToDelete = dbDues.filter(
				(dbDue) =>
					!req.body.addedEmployees
						.filter((el) => el.db_id)
						.some((reqDue) => reqDue.db_id === dbDue.id)
			);
			const duesToDeleteIds = duesToDelete.map((el) => el.id);
			const updateDuesPromises = duesToEdit.map((el) => {
				return DueModel.update(el, {
					where: { id: el.db_id },
					transaction: t,
				});
			});

			await Promise.all(updateDuesPromises);
			await DueModel.destroy({
				where: {
					id: {
						[Op.in]: duesToDeleteIds,
					},
				},
				transaction: t,
			});
			await DueModel.bulkCreate(duesToAdd, {
				transaction: t,
			});
		});
		res.status(200).json({
			state: "success",
		});
	} catch (error) {
		// Handle AppError instances properly
		if (error instanceof AppError) {
			return next(error);
		}
		// Handle other errors
		return next(
			new AppError(error.message || "حدث خطأ أثناء تحديث كشف المستحقات", 500)
		);
	}
});

exports.deleteDueList = catchAsync(async (req, res, next) => {
	const ids = String(req.query.ids || "")
		.split(",")
		.map((id) => id.trim())
		.filter(Boolean);
	if (!ids.length) {
		return next(new AppError("يرجى تحديد كشف واحد على الأقل للحذف", 400));
	}

	try {
		await req.db.transaction(async (t) => {
			const year = getRequestYear(req);
			const DuesListModel = getModel(year, "duesList");
			const DueModel = getModel(year, "due");

			const lists = await DuesListModel.findAll({
				where: { id: { [Op.in]: ids } },
				raw: true,
				transaction: t,
			});
			const invalidList = lists.find(
				(list) => list.state !== "تحت المراجعة" || list.receive_id !== null
			);
			if (invalidList) {
				throw new AppError(
					"لا يمكن حذف كشف مستحقات إلا إذا كانت حالته (تحت المراجعة) ولم يتم استلام مبلغه",
					400
				);
			}

			const paidCount = await DueModel.count({
				where: {
					dues_list_id: { [Op.in]: ids },
					pay_id: { [Op.ne]: null },
				},
				transaction: t,
			});
			if (paidCount > 0) {
				throw new AppError(
					"لا يمكن حذف كشف مستحقات لوجود مستحقات مصروفة مرتبطة به",
					400
				);
			}

			await DueModel.destroy({
				where: { dues_list_id: { [Op.in]: ids } },
				transaction: t,
			});
			await DuesListModel.destroy({
				where: { id: { [Op.in]: ids } },
				transaction: t,
			});
		});

		res.status(200).json({
			state: "success",
		});
	} catch (error) {
		if (error instanceof AppError) {
			return next(error);
		}
		return next(
			new AppError(error.message || "حدث خطأ أثناء حذف كشف المستحقات", 500)
		);
	}
});
exports.updateDuesListSentState = catchAsync(async (req, res, next) => {
	try {
		await req.db.transaction(async (t) => {
			const DuesListModel = getModel(getRequestYear(req), "duesList");

			await DuesListModel.update(
				{ message_sent: 1 },
				{
					where: {
						id: {
							[Op.in]: req.body.ids,
						},
					},
					transaction: t,
				}
			);
		});
		res.status(200).json({
			state: "success",
		});
	} catch (error) {
		return next(
			new AppError(error.message || "حدث خطأ أثناء تحديث حالة الكشف", 500)
		);
	}
});
