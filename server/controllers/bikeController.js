import { validationResult } from "express-validator";
import Bike from "../models/Bike.js";

const editableFields = ["name", "brand", "description", "pricePerDay", "location", "imageUrl"];

function validationErrors(req) {
    const result = validationResult(req);

    if (result.isEmpty()) {
        return null;
    }

    return result.array().map(({ path, msg }) => ({ field: path, message: msg }));
}

function sendValidationError(res, errors) {
    return res.status(400).json({ message: "Invalid bike data", errors });
}

function safeBike(bike) {
    return {
        id: bike._id.toString(),
        name: bike.name,
        brand: bike.brand,
        description: bike.description,
        pricePerDay: bike.pricePerDay,
        location: bike.location,
        imageUrl: bike.imageUrl,
        owner: bike.owner.toString(),
        status: bike.status,
        createdAt: bike.createdAt,
        updatedAt: bike.updatedAt
    };
}

async function findOwnedBike(req, res) {
    const bike = await Bike.findById(req.params.id);
    if (!bike) {
        res.status(404).json({ message: "Bike not found" });
        return null;
    }

    if (bike.owner.toString() !== req.user.id) {
        res.status(403).json({ message: "You can only manage your own bikes" });
        return null;
    }

    return bike;
}

export async function createBike(req, res) {
    const errors = validationErrors(req);
    if (errors) {
        return sendValidationError(res, errors);
    }

    const {
        name,
        brand,
        description,
        pricePerDay,
        location,
        imageUrl
    } = req.body;

    const bike = new Bike({
        name,
        brand,
        description,
        pricePerDay,
        location,
        imageUrl,
        owner: req.user.id,
        status: "pending"
    });
    await bike.save();

    return res.status(201).json({
        message: "Bike created successfully",
        bike: safeBike(bike)
    });
}

export async function listApprovedBikes(req, res) {
    const bikes = await Bike.find({ status: "approved" }).sort({ createdAt: -1 });

    return res.status(200).json({ bikes: bikes.map(safeBike) });
}

export async function listMyBikes(req, res) {
    const bikes = await Bike.find({ owner: req.user.id }).sort({ createdAt: -1 });

    return res.status(200).json({ bikes: bikes.map(safeBike) });
}

export async function getApprovedBike(req, res) {
    const errors = validationErrors(req);
    if (errors) {
        return sendValidationError(res, errors);
    }

    const bike = await Bike.findOne({ _id: req.params.id, status: "approved" });
    if (!bike) {
        return res.status(404).json({ message: "Bike not found" });
    }

    return res.status(200).json({ bike: safeBike(bike) });
}

export async function updateBike(req, res) {
    const errors = validationErrors(req);
    if (errors) {
        return sendValidationError(res, errors);
    }

    const updates = Object.fromEntries(
        Object.entries(req.body ?? {}).filter(([field]) => editableFields.includes(field))
    );
    if (Object.keys(updates).length === 0) {
        return res.status(400).json({ message: "At least one editable bike field is required" });
    }

    const bike = await findOwnedBike(req, res);
    if (!bike) {
        return;
    }

    Object.assign(bike, updates);
    bike.status = "pending";
    await bike.save();

    return res.status(200).json({
        message: "Bike updated successfully",
        bike: safeBike(bike)
    });
}

export async function deleteBike(req, res) {
    const errors = validationErrors(req);
    if (errors) {
        return sendValidationError(res, errors);
    }

    const bike = await findOwnedBike(req, res);
    if (!bike) {
        return;
    }

    await Bike.findByIdAndDelete(req.params.id);

    return res.status(200).json({ message: "Bike deleted successfully" });
}

async function setBikeStatus(req, res, status) {
    const errors = validationErrors(req);
    if (errors) {
        return sendValidationError(res, errors);
    }

    const bike = await Bike.findById(req.params.id);
    if (!bike) {
        return res.status(404).json({ message: "Bike not found" });
    }

    bike.status = status;
    await bike.save();

    return res.status(200).json({
        message: `Bike ${status} successfully`,
        bike: safeBike(bike)
    });
}

export function approveBike(req, res) {
    return setBikeStatus(req, res, "approved");
}

export function rejectBike(req, res) {
    return setBikeStatus(req, res, "rejected");
}
