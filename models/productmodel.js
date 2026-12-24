const mongoose=require('mongoose');
const productSchema=mongoose.Schema({
    image: String,
    name :String,
    price: Number,
    discout:{
        type:Number,
        default:0
    },
    bgcolor: String,
    panelcolor: String,
    textcolor: String
})

modules.exports = mongoose.model("product", productSchema);