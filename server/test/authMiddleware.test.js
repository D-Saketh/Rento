import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { after, before, describe, it } from "node:test";
import { createServer } from "node:http";
import express from "express";
import jwt from "jsonwebtoken";
import { createApp } from "../app.js";
import { adminOnly, protect } from "../middleware/authMiddleware.js";

const previousJwtSecret = process.env.JWT_SECRET;
const secret = randomBytes(32).toString("hex");
const app = createApp();
const adminApp = express();
let server;
let adminServer;
let baseUrl;
let adminBaseUrl;

adminApp.get("/protected", protect, (req, res) => {
    res.json(req.user);
});
adminApp.get("/admin", protect, adminOnly, (req, res) => {
    res.json({ message: "Admin access granted" });
});

describe("JWT authentication and authorization middleware", () => {
    before(async () => {
        process.env.JWT_SECRET = secret;
        server = createServer(app);
        adminServer = createServer(adminApp);

        await Promise.all([
            new Promise((resolve, reject) => {
                server.once("error", reject);
                server.listen(0, "127.0.0.1", resolve);
            }),
            new Promise((resolve, reject) => {
                adminServer.once("error", reject);
                adminServer.listen(0, "127.0.0.1", resolve);
            })
        ]);

        baseUrl = `http://127.0.0.1:${server.address().port}`;
        adminBaseUrl = `http://127.0.0.1:${adminServer.address().port}`;
    });

    after(async () => {
        await Promise.all([
            new Promise((resolve, reject) => {
                server.close((error) => error ? reject(error) : resolve());
            }),
            new Promise((resolve, reject) => {
                adminServer.close((error) => error ? reject(error) : resolve());
            })
        ]);

        if (previousJwtSecret === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = previousJwtSecret;
        }
    });

    function tokenFor(role, expiresIn = "1h") {
        return jwt.sign({ sub: `${role}-user-id`, role }, secret, { expiresIn });
    }

    async function get(url, token) {
        const headers = token ? { Authorization: `Bearer ${token}` } : {};
        return fetch(url, { headers });
    }

    it("returns 401 when the authorization header is missing", async () => {
        const response = await get(`${adminBaseUrl}/protected`);

        assert.equal(response.status, 401);
        assert.deepEqual(await response.json(), { message: "Authentication required" });
    });

    it("returns 401 for malformed Bearer headers", async () => {
        for (const authorization of ["Bearer", "Basic token", "Bearer one two"]) {
            const response = await fetch(`${adminBaseUrl}/protected`, {
                headers: { Authorization: authorization }
            });

            assert.equal(response.status, 401);
            assert.deepEqual(await response.json(), { message: "Authentication required" });
        }
    });

    it("returns 401 for invalid and expired JWTs without exposing details", async () => {
        const invalid = await get(`${adminBaseUrl}/protected`, "not.a.jwt");
        const expired = await get(`${adminBaseUrl}/protected`, tokenFor("customer", "-1s"));
        const invalidBody = await invalid.json();
        const expiredBody = await expired.json();

        assert.equal(invalid.status, 401);
        assert.equal(expired.status, 401);
        assert.deepEqual(invalidBody, { message: "Invalid or expired token" });
        assert.deepEqual(expiredBody, invalidBody);
        assert.equal(JSON.stringify(invalidBody).includes(secret), false);
    });

    it("attaches the customer ID and role from a valid token", async () => {
        const response = await get(
            `${adminBaseUrl}/protected`,
            tokenFor("customer")
        );

        assert.equal(response.status, 200);
        assert.deepEqual(await response.json(), {
            id: "customer-user-id",
            role: "customer"
        });
    });

    it("allows an admin token through adminOnly", async () => {
        const response = await get(`${adminBaseUrl}/admin`, tokenFor("admin"));

        assert.equal(response.status, 200);
        assert.deepEqual(await response.json(), { message: "Admin access granted" });
    });

    it("returns 403 when a customer accesses an admin route", async () => {
        const response = await get(`${adminBaseUrl}/admin`, tokenFor("customer"));

        assert.equal(response.status, 403);
        assert.deepEqual(await response.json(), { message: "Admin access required" });
    });

    it("returns only the authenticated ID and role from GET /api/auth/me", async () => {
        const response = await get(
            `${baseUrl}/api/auth/me`,
            tokenFor("customer")
        );

        assert.equal(response.status, 200);
        assert.deepEqual(await response.json(), {
            id: "customer-user-id",
            role: "customer"
        });
    });
});
