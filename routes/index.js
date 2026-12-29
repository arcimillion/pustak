const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();
const isloggedin = require("../middlewares/isLoggedIn");
const productModel = require("../models/productmodel");
const userModel = require("../models/usermodel");

router.get("/", async (req, res) => {
  let featured = [];
  try {
    featured = await productModel.find().sort({ _id: -1 }).limit(6);
  } catch {
    featured = [];
  }
  res.render("home", { featured });
});

router.get("/login", (req, res) => {
  let error = req.flash("error");
  res.render("index", { error });
});

router.get("/register", (req, res) => {
  res.redirect("/login");
});

router.get("/product/:id", async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.redirect("/shop");
    }
    const product = await productModel.findById(req.params.id);
    if (!product) {
      req.flash("success", "Product not found");
      return res.redirect("/shop");
    }
    res.render("product", { product });
  } catch (err) {
    next(err);
  }
});

router.get("/shop", isloggedin, async (req, res, next) => {
  try {
    const sortMap = {
      newest: { _id: -1 },
      popular: { _id: 1 },
      price_asc: { price: 1 },
      price_desc: { price: -1 },
    };
    const filter = {};
    const activeFilter = req.query.filter === "discounted" ? "discounted" : "";
    if (activeFilter === "discounted") {
      filter.discount = { $gt: 0 };
    }

    const tag = typeof req.query.tag === "string" ? req.query.tag.trim().toLowerCase() : "";
    if (tag) {
      filter.tags = tag;
    }

    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    if (q) {
      const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(escaped, "i");
      filter.$or = [{ name: regex }, { tags: regex }];
    }

    const sort = sortMap[req.query.sortby] || {};
    const products = await productModel.find(filter).sort(sort);
    const allTags = (await productModel.distinct("tags")).filter(Boolean).sort();
    const success = req.flash("success");

    res.render("shop", {
      products,
      allTags,
      q,
      tag,
      success,
      sortby: sortMap[req.query.sortby] ? req.query.sortby : "popular",
      filter: activeFilter,
    });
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

router.post("/cart/increment/:productid", isloggedin, async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.productid)) {
      return res.redirect("/cart");
    }
    const product = await productModel.findById(req.params.productid);
    if (product) {
      const user = await userModel.findById(req.user._id);
      user.cart.push(product._id);
      await user.save();
    }
    res.redirect("/cart");
  } catch (err) {
    next(err);
  }
});

router.post("/cart/decrement/:productid", isloggedin, async (req, res, next) => {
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

router.post("/removefromcart/:productid", isloggedin, async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.productid)) {
      return res.redirect("/cart");
    }
    const user = await userModel.findById(req.user._id);
    user.cart = user.cart.filter((id) => id.toString() !== req.params.productid);
    await user.save();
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

    const groupedMap = new Map();
    const cartProducts = (user && Array.isArray(user.cart)) ? user.cart : [];
    for (const product of cartProducts) {
      if (!product) continue;
      const key = product._id.toString();
      if (groupedMap.has(key)) {
        groupedMap.get(key).qty += 1;
      } else {
        groupedMap.set(key, { product, qty: 1 });
      }
    }

    res.render("cart", {
      user,
      cartItems: Array.from(groupedMap.values()),
      success: req.flash("success"),
    });
  } catch (err) {
    next(err);
  }
});

router.post("/checkout", isloggedin, async (req, res, next) => {
  try {
    const fullname = typeof req.body.fullname === "string" ? req.body.fullname.trim() : "";
    const phone = typeof req.body.phone === "string" ? req.body.phone.trim() : "";
    const address = typeof req.body.address === "string" ? req.body.address.trim() : "";
    const city = typeof req.body.city === "string" ? req.body.city.trim() : "";
    const pincode = typeof req.body.pincode === "string" ? req.body.pincode.trim() : "";

    if (!fullname || !phone || !address || !city || !pincode) {
      req.flash("success", "Please fill in all shipping address fields");
      return res.redirect("/cart");
    }

    const user = await userModel.findById(req.user._id).populate("cart");
    const cartProducts = (user && Array.isArray(user.cart)) ? user.cart.filter(Boolean) : [];
    if (cartProducts.length === 0) {
      req.flash("success", "Your cart is empty");
      return res.redirect("/cart");
    }

    let total = 20;
    const items = cartProducts.map((p) => {
      const price = Number(p.price) || 0;
      const discount = Math.min(price, Number(p.discount) || 0);
      total += price - discount;
      return {
        productId: p._id,
        name: p.name,
        price,
        discount,
      };
    });

    user.orders.push({
      items,
      total,
      shippingAddress: { fullname, phone, address, city, pincode },
      createdAt: new Date(),
    });
    user.cart = [];
    await user.save();

    req.flash("success", "Order placed");
    res.redirect("/cart");
  } catch (err) {
    next(err);
  }
});

module.exports = router;