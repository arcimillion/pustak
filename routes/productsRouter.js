const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();
const upload = require("../config/multer-config");
const productModel = require("../models/productmodel");
const isOwnerLoggedIn = require("../middlewares/isOwnerLoggedIn");

const safeColor = (value, fallback) => {
  const str = typeof value === "string" ? value.trim() : "";
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(str) ? str : fallback;
};

router.get("/", (req, res) => {
  res.send("hey hey");
});

router.post("/create", isOwnerLoggedIn, upload.single("image"), async (req, res, next) => {
  try {
    const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
    const price = Number(req.body.price);
    const discount = req.body.discount ? Number(req.body.discount) : 0;

    if (!name || !Number.isFinite(price) || price < 0 || !Number.isFinite(discount) || discount < 0) {
      req.flash("success", "Please provide a valid name, price, and discount.");
      return res.redirect("/owners/admin");
    }

    await productModel.create({
      image: req.file ? req.file.buffer : undefined,
      name,
      price,
      discount,
      bgcolor: safeColor(req.body.bgcolor, "#f5f5f4"),
      panelcolor: safeColor(req.body.panelcolor, "#e7e5e4"),
      textcolor: safeColor(req.body.textcolor, "#1c1917"),
    });

    req.flash("success", "Product created successfully");
    res.redirect("/owners/admin");
  } catch (err) {
    next(err);
  }
});

router.post("/delete/:id", isOwnerLoggedIn, async (req, res, next) => {
  try {
    if (mongoose.Types.ObjectId.isValid(req.params.id)) {
      await productModel.findByIdAndDelete(req.params.id);
    }
    res.redirect("/owners/products");
  } catch (err) {
    next(err);
  }
});

module.exports = router;