const mongoose=require('mongoose');

const userSchema=mongoose.Schema({
    fullname:{
        type:String,
        trim:true,
        minLength:3,
        maxLength:20
    },
    email: String,  
    password: String,
    cart: {
        Type: Array,
        default: []
    },
    isadmin: Boolean,
    orders: {
        Type: Array,
        default: []
    },
    contact: Number, 
    picture:String
})

module.exports = mongoose.model("user",userSchema);