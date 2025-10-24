const mongoose = require("mongoose");

const CartSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  status: {
    type: String,
    required: true
  },
  products: [
    {
      productId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "products",
        required: true
      },
      material: {
        type: String,
        required: true,
      },
      finish: {
        type: String,
        required: true,
      },
      price: {
        type: Number,
        default: 0,
        min: 0
      },
      quantity: {
        type: Number,
        default: 1,
        min: 1
      },
      comment: {
        type: String,
        trim: true,
        maxlength: 500
      }
    }
  ],
  created_at: Date,
});


const cart = mongoose.model("carts", CartSchema);
module.exports = cart;
