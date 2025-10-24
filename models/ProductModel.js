// models/Product.js
const mongoose = require("mongoose");
const shapeValues = [
  "round",
  "oval",
  "square",
  "rectangle",
  "triangle",
  "heart",
  "marquise",
  "pear",
  "cushion",
  "radiant",
  "emerald",
  "asscher",
  "princess",
  "trillion",
  "baguette",
  "tapered baguette",
  "rose",
  "old european",
  "old mine",
  "briolette",
  "half moon",
  "shield",
  "kite",
  "bullet",
  "hexagon",
  "lozenge",
  "trapeze",
  "hexagonal step",
  "octagon",
  "star",
  "flower",
  "cross"
];

const productSchema = new mongoose.Schema({

  ref: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  type: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  tags: [{
    type: String,
    trim: true
  }],
  price: {
    type: Number,
    required: true,
    min: 0
  },
  volume: {
    type: Number,
    required: false,
    default: 0
  },
  images: [{
    type: String,
    trim: true
  }],
  video: {
    type: String,
    trim: true
  },
  stones: [{
    shape: {
      type: String,
      required: true,
      enum: shapeValues,
      trim: true
    },
    size: {
      width: {
        type: Number,
        required: true,
        min: 0.01
      },
      height: {
        type: Number,
        required: true,
        min: 0.01
      }
    },
    quantity: {
      type: Number,
      required: true,
      min: 1
    }
  }],
  createdAt: {
    type: Date,
    default: Date.now
  }
});


module.exports = mongoose.model("products", productSchema);

