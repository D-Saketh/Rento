import mongoose from "mongoose";

const bikeSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    brand: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        required: true,
        trim: true
    },
    pricePerDay: {
        type: Number,
        required: true,
        validate: {
            validator: (value) => value > 0,
            message: "Price per day must be greater than zero"
        }
    },
    location: {
        type: String,
        required: true,
        trim: true
    },
    imageUrl: {
        type: String,
        trim: true
    },
    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    status: {
        type: String,
        enum: ["pending", "approved", "rejected"],
        default: "pending"
    }
}, { timestamps: true });

const Bike = mongoose.model("Bike", bikeSchema);

export default Bike;
