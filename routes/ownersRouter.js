const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const router = express.Router();
const ownerModel = require("../models/ownerModel");
const productModel = require("../models/productmodel");
const isOwnerLoggedIn = require("../middlewares/isOwnerLoggedIn");

router.get("/", (req, res) => {
  res.redirect("/owners/admin");
});

router.get("/login", (req, res) => {
  let error = req.flash("error");
  res.render("owner-login", { error });
});

router.post("/login", async (req, res, next) => {
  try {
    const email = typeof req.body.email === "string" ? req.body.email.trim() : "";
    const password = typeof req.body.password === "string" ? req.body.password : "";
    if (!email || !password) {
      req.flash("error", "Email and password are required");
      return res.redirect("/owners/login");
    }

    const owner = await ownerModel.findOne({ email });
    if (!owner) {
      req.flash("error", "Invalid email or password");
      return res.redirect("/owners/login");
    }

    const match = await bcrypt.compare(password, owner.password);
    if (!match) {
      req.flash("error", "Invalid email or password");
      return res.redirect("/owners/login");
    }

    const token = jwt.sign(
      { email: owner.email, id: owner._id, role: "owner" },
      process.env.JWT_KEY || "dev-jwt-secret",
      { expiresIn: "1h" }
    );
    res.cookie("owner_token", token, { httpOnly: true });
    res.redirect("/owners/admin");
  } catch (err) {
    next(err);
  }
});

router.get("/logout", (req, res) => {
  res.clearCookie("owner_token");
  res.redirect("/owners/login");
});

router.get("/admin", isOwnerLoggedIn, (req, res) => {
  let success = req.flash("success");
  res.render("createproducts", { success });
});

router.get("/products", isOwnerLoggedIn, async (req, res, next) => {
  try {
    const products = await productModel.find();
    let success = req.flash("success");
    res.render("admin", { products, success });
  } catch (err) {
    next(err);
  }
});

router.post("/products/delete-all", isOwnerLoggedIn, async (req, res, next) => {
  try {
    await productModel.deleteMany({});
    req.flash("success", "All products deleted");
    res.redirect("/owners/products");
  } catch (err) {
    next(err);
  }
});

if (process.env.NODE_ENV === "development") {
  router.post("/create", async (req, res, next) => {
    try {
      let owners = await ownerModel.find(); // ensures only 1 owner
      if (owners.length > 0) return res.status(403).send("no perms to create new owner");

      const fullname = typeof req.body.fullname === "string" ? req.body.fullname.trim() : "";
      const email = typeof req.body.email === "string" ? req.body.email.trim() : "";
      const password = typeof req.body.password === "string" ? req.body.password : "";
      if (!fullname || !email || !password) {
        return res.status(400).send("fullname, email, and password are required");
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      let newOwner = await ownerModel.create({
        fullname,
        email,
        password: hashedPassword,
      });

      res.status(201).json({
        _id: newOwner._id,
        fullname: newOwner.fullname,
        email: newOwner.email,
      });
    } catch (err) {
      next(err);
    }
  });
}

module.exports = router;