import { Router } from "express";
import { body } from "express-validator";
import { login, register } from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/me", protect, (req, res) => {
    res.json({
        id: req.user.id,
        role: req.user.role
    });
});

const validateEmail = body("email")
    .isString().withMessage("Email is required")
    .bail()
    .trim()
    .toLowerCase()
    .isEmail().withMessage("Enter a valid email address");

router.post(
    "/register",
    body("name")
        .isString().withMessage("Name is required")
        .bail()
        .trim()
        .notEmpty().withMessage("Name is required"),
    validateEmail,
    body("password")
        .isString().withMessage("Password is required")
        .bail()
        .isLength({ min: 8 }).withMessage("Password must be at least 8 characters"),
    register
);

router.post(
    "/login",
    validateEmail,
    body("password")
        .isString().withMessage("Password is required")
        .bail()
        .notEmpty().withMessage("Password is required"),
    login
);

export default router;
