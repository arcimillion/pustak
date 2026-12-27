const express=require('express');
const router=express.Router();
const {registerUser, loginUser, logoutUser}=require ("../controllers/authController")
const generateToken=require('../utils/generateToken');
router.get("/", (req,res)=>{
    res.send("hey hey");
});
console.log("registerUser is:", registerUser);
router.post("/register", registerUser);
router.post("/login", loginUser);
router.get("/logout", logoutUser);
module.exports=router;