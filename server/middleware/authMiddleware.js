import jwt from "jsonwebtoken";

export function protect(req, res, next) {
    const authorization = req.get("Authorization");
    const match = authorization?.match(/^Bearer\s+([^\s]+)$/i);

    if (!match) {
        return res.status(401).json({ message: "Authentication required" });
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
        console.error("Authentication middleware is missing JWT configuration");
        return res.status(500).json({ message: "Internal server error" });
    }

    let payload;
    try {
        payload = jwt.verify(match[1], secret);
    } catch {
        return res.status(401).json({ message: "Invalid or expired token" });
    }

    if (
        payload === null
        || typeof payload !== "object"
        || typeof payload.sub !== "string"
        || payload.sub.length === 0
        || !["customer", "admin"].includes(payload.role)
    ) {
        return res.status(401).json({ message: "Invalid or expired token" });
    }

    req.user = {
        id: payload.sub,
        role: payload.role
    };

    return next();
}

export function adminOnly(req, res, next) {
    if (!req.user) {
        return res.status(401).json({ message: "Authentication required" });
    }

    if (req.user.role !== "admin") {
        return res.status(403).json({ message: "Admin access required" });
    }

    return next();
}
