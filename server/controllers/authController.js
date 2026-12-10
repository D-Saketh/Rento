import bcrypt from "bcryptjs";
import { validationResult } from "express-validator";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

function getValidationErrors(req) {
    const result = validationResult(req);

    if (result.isEmpty()) {
        return null;
    }

    return result.array().map(({ path, msg }) => ({ field: path, message: msg }));
}

function safeUser(user) {
    return {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role
    };
}

function isDuplicateEmailError(error) {
    return error?.code === 11000;
}

export async function register(req, res, next) {
    const errors = getValidationErrors(req);
    if (errors) {
        return res.status(400).json({ message: "Invalid registration details", errors });
    }

    const { name, email, password } = req.body;

    try {
        if (await User.exists({ email })) {
            return res.status(409).json({ message: "Email is already registered" });
        }

        const passwordHash = await bcrypt.hash(password, 12);
        const user = new User({ name, email, password: passwordHash });
        await user.save();

        return res.status(201).json({
            message: "Registration successful",
            user: safeUser(user)
        });
    } catch (error) {
        if (isDuplicateEmailError(error)) {
            return res.status(409).json({ message: "Email is already registered" });
        }

        return next(error);
    }
}

export async function login(req, res, next) {
    const errors = getValidationErrors(req);
    if (errors) {
        return res.status(400).json({ message: "Invalid login details", errors });
    }

    const { email, password } = req.body;
    const user = await User.findOne({ email }).select("+password");

    if (!user || !(await user.comparePassword(password))) {
        return res.status(401).json({ message: "Invalid email or password" });
    }

    const secret = process.env.JWT_SECRET;
    const expiresIn = process.env.JWT_EXPIRES_IN;
    if (!secret || !expiresIn) {
        const error = new Error("JWT_SECRET and JWT_EXPIRES_IN must be configured");
        error.status = 500;
        return next(error);
    }

    const token = jwt.sign(
        { sub: user._id.toString(), role: user.role },
        secret,
        { expiresIn }
    );

    return res.status(200).json({
        message: "Login successful",
        token,
        user: safeUser(user)
    });
}
