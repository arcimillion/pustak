const jwt = require("jsonwebtoken");
const userModel = require("../models/usermodel");

module.exports = async function (req, res, next) {
  if (!req.cookies.token) {
    req.flash("error", "You need to login first");
    return res.redirect("/login");
  }

  try {
    let decoded = jwt.verify(req.cookies.token, process.env.JWT_KEY || "dev-jwt-secret");
    let user = await userModel
      .findOne({ email: decoded.email })
      .select("-password");
    if (!user) {
      res.clearCookie("token");
      req.flash("error", "You need to login first");
      return res.redirect("/login");
    }
    req.user = user;
    next();
  } catch (err) {
    if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
      res.clearCookie("token");
      req.flash("error", "Session expired, please login again.");
      return res.redirect("/login");
    }
    next(err);
  }
};