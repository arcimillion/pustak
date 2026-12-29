const userModel=require("../models/usermodel")
const bcrypt=require("bcryptjs")
const jwt=require("jsonwebtoken")
const generateToken=require("../utils/generateToken");

module.exports.registerUser=async (req, res, next)=>{
    try{

        let {email, password, fullname}= req.body;
        let user= await  userModel.findOne({email: email});
        if(user)    return res.status(401).send("You already have an account, please login.");
        bcrypt.genSalt(10, (err, salt)=>{
            if (err) return next(err);
            bcrypt.hash(password,salt, async (err,hash)=>{
                if(err) return res.send(err.message);
                else{
                    try {
                        let user=await userModel.create({
                            email,
                            password: hash,
                            fullname
                        })
                        let token=generateToken(user)
                        res.cookie("token",token);
                        res.redirect("/shop");
                    } catch (createErr) {
                        next(createErr);
                    }
                }
            })
        })
    }
    catch(err){
        console.log(err.message);
        next(err);
    }
}

module.exports.loginUser = async (req, res)=>{
    try {
        let {email, password} = req.body;
        let user = await userModel.findOne({email: email});
        if (!user) return res.status(401).send("You dont have an account, please register.");
        bcrypt.compare(password, user.password, (err, result) => {
            if (err) return res.status(500).send(err.message);
            if (result) {
                let token = generateToken(user);
                res.cookie("token", token);
                res.redirect("/shop");
            } else {
                res.status(401).send("Incorrect password");
            }
        });
    } catch (err) {
        console.log(err.message);
        res.status(500).send(err.message);
    }
}

module.exports.logoutUser = (req, res) => {
    res.clearCookie("token");
    res.redirect("/");
}
