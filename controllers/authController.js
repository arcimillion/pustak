const userModel=require("../models/usermodel")
const ownerModel=require("../models/ownerModel")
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

module.exports.loginUser = async (req, res, next)=>{
    try {
        const email = typeof req.body.email === "string" ? req.body.email.trim() : "";
        const password = typeof req.body.password === "string" ? req.body.password : "";
        if (!email || !password) {
            req.flash("error", "Email and password are required");
            return res.redirect("/login");
        }

        const owner = await ownerModel.findOne({ email });
        if (owner) {
            const match = await bcrypt.compare(password, owner.password);
            if (!match) {
                req.flash("error", "Incorrect password");
                return res.redirect("/login");
            }
            const token = jwt.sign(
                { email: owner.email, id: owner._id, role: "owner" },
                process.env.JWT_KEY || "dev-jwt-secret",
                { expiresIn: "1h" }
            );
            res.clearCookie("token");
            res.cookie("owner_token", token, { httpOnly: true });
            return res.redirect("/owners/admin");
        }

        let user = await userModel.findOne({ email });
        if (!user) {
            req.flash("error", "You don't have an account, please register.");
            return res.redirect("/login");
        }
        bcrypt.compare(password, user.password, (err, result) => {
            if (err) return next(err);
            if (result) {
                let token = generateToken(user);
                res.clearCookie("owner_token");
                res.cookie("token", token);
                res.redirect("/shop");
            } else {
                req.flash("error", "Incorrect password");
                res.redirect("/login");
            }
        });
    } catch (err) {
        console.log(err.message);
        next(err);
    }
}

module.exports.logoutUser = (req, res) => {
    res.clearCookie("token");
    res.clearCookie("owner_token");
    res.redirect("/");
}
