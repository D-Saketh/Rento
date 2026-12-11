import { Router } from "express";
import { body, param } from "express-validator";
import {
    approveBike,
    createBike,
    deleteBike,
    getApprovedBike,
    listApprovedBikes,
    listMyBikes,
    rejectBike,
    updateBike
} from "../controllers/bikeController.js";
import { adminOnly, protect } from "../middleware/authMiddleware.js";

const router = Router();

const requiredString = (field) => body(field)
    .isString().withMessage(`${field} is required`)
    .bail()
    .trim()
    .notEmpty().withMessage(`${field} is required`);

const createValidation = [
    requiredString("name"),
    requiredString("brand"),
    requiredString("description"),
    body("pricePerDay")
        .isFloat({ gt: 0 }).withMessage("Price per day must be greater than zero")
        .bail()
        .toFloat(),
    requiredString("location"),
    body("imageUrl").optional()
        .isString().withMessage("Image URL must be a string")
        .bail()
        .trim()
];

const updateValidation = [
    body("name").optional()
        .isString().withMessage("Name must be a string")
        .bail()
        .trim()
        .notEmpty().withMessage("Name cannot be empty"),
    body("brand").optional()
        .isString().withMessage("Brand must be a string")
        .bail()
        .trim()
        .notEmpty().withMessage("Brand cannot be empty"),
    body("description").optional()
        .isString().withMessage("Description must be a string")
        .bail()
        .trim()
        .notEmpty().withMessage("Description cannot be empty"),
    body("pricePerDay").optional()
        .isFloat({ gt: 0 }).withMessage("Price per day must be greater than zero")
        .bail()
        .toFloat(),
    body("location").optional()
        .isString().withMessage("Location must be a string")
        .bail()
        .trim()
        .notEmpty().withMessage("Location cannot be empty"),
    body("imageUrl").optional()
        .isString().withMessage("Image URL must be a string")
        .bail()
        .trim()
];

const validateBikeId = param("id")
    .isMongoId().withMessage("Bike ID must be a valid MongoDB ID");

function missingBikeId(req, res) {
    return res.status(400).json({ message: "Bike ID is required" });
}

router.post("/", protect, createValidation, createBike);
router.get("/", listApprovedBikes);
router.get("/mine", protect, listMyBikes);
router.get("/:id", validateBikeId, getApprovedBike);

router.put("/", protect, missingBikeId);
router.put("/:id", protect, validateBikeId, updateValidation, updateBike);
router.delete("/", protect, missingBikeId);
router.delete("/:id", protect, validateBikeId, deleteBike);

router.patch("/approve", protect, adminOnly, missingBikeId);
router.patch("/reject", protect, adminOnly, missingBikeId);
router.patch("/:id/approve", protect, adminOnly, validateBikeId, approveBike);
router.patch("/:id/reject", protect, adminOnly, validateBikeId, rejectBike);

export default router;
