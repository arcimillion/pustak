const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();
const upload = require("../config/multer-config");
const productModel = require("../models/productmodel");
const isOwnerLoggedIn = require("../middlewares/isOwnerLoggedIn");

const hexOr = (val, fallback) =>
  typeof val === "string" && /^#[0-9a-f]{3,6}$/i.test(val.trim()) ? val.trim() : fallback;

const parseTags = (val) =>
  typeof val === "string"
    ? Array.from(new Set(val.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean)))
    : [];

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
      tags: parseTags(req.body.tags),
      bgcolor: hexOr(req.body.bgcolor, "#f5f5f4"),
      panelcolor: hexOr(req.body.panelcolor, "#e7e5e4"),
      textcolor: hexOr(req.body.textcolor, "#1c1917"),
    });

    req.flash("success", "Product created successfully");
    res.redirect("/owners/admin");
  } catch (err) {
    next(err);
  }
});

router.get("/edit/:id", isOwnerLoggedIn, async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      req.flash("success", "Invalid product ID");
      return res.redirect("/owners/products");
    }
    const product = await productModel.findById(req.params.id);
    if (!product) {
      req.flash("success", "Product not found");
      return res.redirect("/owners/products");
    }
    res.render("editproduct", { product, success: req.flash("success") });
  } catch (err) {
    next(err);
  }
});

router.post("/edit/:id", isOwnerLoggedIn, upload.single("image"), async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      req.flash("success", "Invalid product ID");
      return res.redirect("/owners/products");
    }
    const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
    const price = Number(req.body.price);
    const discount = req.body.discount ? Number(req.body.discount) : 0;

    if (!name || !Number.isFinite(price) || price < 0 || !Number.isFinite(discount) || discount < 0) {
      req.flash("success", "Please provide a valid name, price, and discount.");
      return res.redirect(`/products/edit/${req.params.id}`);
    }

    const update = {
      name,
      price,
      discount,
      tags: parseTags(req.body.tags),
      bgcolor: hexOr(req.body.bgcolor, "#f5f5f4"),
      panelcolor: hexOr(req.body.panelcolor, "#e7e5e4"),
      textcolor: hexOr(req.body.textcolor, "#1c1917"),
    };
    if (req.file) {
      update.image = req.file.buffer;
    }

    await productModel.findByIdAndUpdate(req.params.id, update, { new: true });
    req.flash("success", "Product updated");
    res.redirect("/owners/products");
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