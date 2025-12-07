const express = require("express");
const jobsInfoController = require("./../controllers/jobsInfoController");
const router = express.Router();
router.route("/titles").get(jobsInfoController.getALlJobTitles);
router.route("/types").get(jobsInfoController.getALlJobTypes);
router.route("/degrees").get(jobsInfoController.getALlJobDegrees);

module.exports = router;
