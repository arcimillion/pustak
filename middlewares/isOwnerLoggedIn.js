const jwt = require("jsonwebtoken");
const ownerModel = require("../models/ownerModel");

module.exports = async function (req, res, next) {
  if (!req.cookies.owner_token) {
    req.flash("error", "Owner login required");
    return res.redirect("/owners/login");
  }

  try {
    const decoded = jwt.verify(
      req.cookies.owner_token,
      process.env.JWT_KEY || "dev-jwt-secret"
    );
    if (decoded.role !== "owner") {
      res.clearCookie("owner_token");
      req.flash("error", "Owner access required");
      return res.redirect("/owners/login");
    }
    const owner = await ownerModel.findById(decoded.id).select("-password");
    if (!owner) {
      res.clearCookie("owner_token");
      req.flash("error", "Owner login required");
      return res.redirect("/owners/login");
    }
    req.owner = owner;
    next();
  } catch (err) {
    if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
      res.clearCookie("owner_token");
      req.flash("error", "Session expired, please login again.");
      return res.redirect("/owners/login");
    }
    next(err);
  }
};
