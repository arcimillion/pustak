const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();
const isloggedin = require("../middlewares/isLoggedIn");
const productModel = require("../models/productmodel");
const userModel = require("../models/usermodel");

router.get("/", (req, res) => {
  let error = req.flash("error");
  res.render("index", { error });
});

router.get("/shop", isloggedin, async (req, res, next) => {
  try {
    const sortMap = {
      newest: { _id: -1 },
      popular: { _id: 1 },
    };
    const filterMap = {
      discounted: { discount: { $gt: 0 } },
    };
    const filter = filterMap[req.query.filter] || {};
    const sort = sortMap[req.query.sortby] || {};

    let products = await productModel.find(filter).sort(sort);
    let success = req.flash("success");
    res.render("shop", { products, success, sortby: req.query.sortby || "popular", filter: req.query.filter || "" });
  } catch (err) {
    next(err);
  }
});

router.get("/addtocart/:productid", isloggedin, async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.productid)) {
      req.flash("success", "Invalid product ID");
      return res.redirect("/shop");
    }
    const product = await productModel.findById(req.params.productid);
    if (!product) {
      req.flash("success", "Product not found");
      return res.redirect("/shop");
    }
    const user = await userModel.findById(req.user._id);
    user.cart.push(product._id);
    await user.save();
    req.flash("success", "Added to cart");
    res.redirect("/shop");
  } catch (err) {
    next(err);
  }
});

router.post("/removefromcart/:productid", isloggedin, async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.productid)) {
      return res.redirect("/cart");
    }
    const user = await userModel.findById(req.user._id);
    const idx = user.cart.findIndex((id) => id.toString() === req.params.productid);
    if (idx !== -1) {
      user.cart.splice(idx, 1);
      await user.save();
    }
    res.redirect("/cart");
  } catch (err) {
    next(err);
  }
});

router.get("/cart", isloggedin, async (req, res, next) => {
  try {
    const user = await userModel
      .findById(req.user._id)
      .select("-password")
      .populate("cart");
    res.render("cart", { user });
  } catch (err) {
    next(err);
  }
});

module.exports = router;