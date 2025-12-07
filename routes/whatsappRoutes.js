const express = require("express");
const whasappController = require("./../controllers/whasappController");
const router = express.Router();

router.route("/getQr").get(whasappController.getQR);
router.route("/sendMessages").post(whasappController.sendMessages);

module.exports = router;
