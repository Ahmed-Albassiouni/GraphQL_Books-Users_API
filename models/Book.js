const mongoose = require("mongoose");

const GENRES = [
  "ACTION",
  "FANTASY",
  "DRAMA",
  "HISTORY",
  "SCIENCE",
  "FICTION",
  "ROMANCE",
  "HORROR",
  "BIOGRAPHY",
  "OTHER"
];

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true
    },
    pages: {
      type: Number,
      required: true,
      min: 1
    },
    genre: {
      type: String,
      enum: GENRES,
      default: "OTHER"
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    }
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        delete ret.__v;
        ret.id = ret._id.toString();
        delete ret._id;
        return ret;
      }
    }
  }
);

module.exports = mongoose.model("Book", bookSchema);
