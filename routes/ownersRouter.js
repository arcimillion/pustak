const express = require("express");
const router = express.Router();
const ownerModel = require("../models/ownerModel");

router.get("/", (req, res) => {
  res.send("hey hey");
});

if (process.env.NODE_ENV === "development") {
  router.post("/create", async (req, res) => {
    let owners = await ownerModel.find(); // ensures only 1 owner
    if (owners.length > 0) return res.status(504).send("no perms to create new owner");

    let { fullname, email, password } = req.body;
    let newOwner = await ownerModel.create({
      fullname,
      email,
      password,
    });

    res.status(201).send(newOwner);
  });
}

module.exports = router;