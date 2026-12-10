import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { after, before, beforeEach, describe, it } from "node:test";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { createApp } from "../app.js";

const users = new Map();
const app = createApp();
const originalExists = User.exists;
const originalFindOne = User.findOne;
const originalSave = User.prototype.save;
const previousJwtSecret = process.env.JWT_SECRET;
const previousJwtExpiresIn = process.env.JWT_EXPIRES_IN;
let server;
let baseUrl;

describe("authentication API", () => {
    before(async () => {
        process.env.JWT_SECRET = randomBytes(32).toString("hex");
        process.env.JWT_EXPIRES_IN = "1d";
        server = app.listen(0, "127.0.0.1");
        await new Promise((resolve, reject) => {
            server.once("listening", resolve);
            server.once("error", reject);
        });
        baseUrl = `http://127.0.0.1:${server.address().port}`;
    });

    after(async () => {
        await new Promise((resolve, reject) => {
            server.close((error) => error ? reject(error) : resolve());
        });

        if (previousJwtSecret === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = previousJwtSecret;
        }

        if (previousJwtExpiresIn === undefined) {
            delete process.env.JWT_EXPIRES_IN;
        } else {
            process.env.JWT_EXPIRES_IN = previousJwtExpiresIn;
        }
    });

    beforeEach(() => {
        users.clear();
        User.exists = async ({ email }) => users.has(email) ? { _id: users.get(email)._id } : null;
        User.findOne = ({ email }) => {
            const query = Promise.resolve(users.get(email) ?? null);
            query.select = () => query;
            return query;
        };
        User.prototype.save = async function () {
            if (users.has(this.email)) {
                throw Object.assign(new Error("duplicate key"), { code: 11000 });
            }

            users.set(this.email, this);
            return this;
        };
    });

    after(() => {
        User.exists = originalExists;
        User.findOne = originalFindOne;
        User.prototype.save = originalSave;
    });

    async function request(path, body) {
        return fetch(`${baseUrl}${path}`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(body)
        });
    }

    it("registers customers with a hashed password and safe response", async () => {
        const response = await request("/api/auth/register", {
            name: "  Saketh  ",
            email: "SAKETH@example.com",
            password: "Password123",
            role: "admin"
        });
        const payload = await response.json();
        const user = users.get("saketh@example.com");

        assert.equal(response.status, 201);
        assert.deepEqual(payload.user, {
            id: user._id.toString(),
            name: "Saketh",
            email: "saketh@example.com",
            role: "customer"
        });
        assert.notEqual(user.password, "Password123");
        assert.equal(await bcrypt.compare("Password123", user.password), true);
        assert.equal(JSON.stringify(payload).includes(user.password), false);
        assert.equal("password" in payload.user, false);
    });

    it("rejects duplicate email registrations, including duplicate-key races", async () => {
        await request("/api/auth/register", {
            name: "Saketh",
            email: "saketh@example.com",
            password: "Password123"
        });

        const duplicate = await request("/api/auth/register", {
            name: "Another Name",
            email: "SAKETH@example.com",
            password: "Password456"
        });
        assert.equal(duplicate.status, 409);

        users.clear();
        User.prototype.save = async function () {
            throw Object.assign(new Error("duplicate key"), { code: 11000 });
        };
        const race = await request("/api/auth/register", {
            name: "Saketh",
            email: "saketh@example.com",
            password: "Password123"
        });
        assert.equal(race.status, 409);
    });

    it("requires a valid name, email, and minimum password length", async () => {
        const response = await request("/api/auth/register", {
            name: " ",
            email: "not-an-email",
            password: "short"
        });

        assert.equal(response.status, 400);
        assert.equal(users.size, 0);
    });

    it("logs in with correct credentials and returns a signed token", async () => {
        await request("/api/auth/register", {
            name: "Saketh",
            email: "saketh@example.com",
            password: "Password123"
        });

        const response = await request("/api/auth/login", {
            email: "SAKETH@example.com",
            password: "Password123"
        });
        const payload = await response.json();
        const decoded = jwt.verify(payload.token, process.env.JWT_SECRET);

        assert.equal(response.status, 200);
        assert.equal(decoded.sub, payload.user.id);
        assert.equal(payload.user.role, "customer");
        assert.equal("password" in payload.user, false);
        assert.equal(JSON.stringify(payload).includes(users.get("saketh@example.com").password), false);
    });

    it("returns the same generic error for an incorrect password and unknown email", async () => {
        await request("/api/auth/register", {
            name: "Saketh",
            email: "saketh@example.com",
            password: "Password123"
        });

        const wrongPassword = await request("/api/auth/login", {
            email: "saketh@example.com",
            password: "WrongPass123"
        });
        const unknownEmail = await request("/api/auth/login", {
            email: "unknown@example.com",
            password: "Password123"
        });
        const wrongPasswordBody = await wrongPassword.json();
        const unknownEmailBody = await unknownEmail.json();

        assert.equal(wrongPassword.status, 401);
        assert.equal(unknownEmail.status, 401);
        assert.deepEqual(wrongPasswordBody, unknownEmailBody);
    });

    it("preserves the root endpoint", async () => {
        const response = await fetch(`${baseUrl}/`);

        assert.equal(response.status, 200);
        assert.deepEqual(await response.json(), { message: "Welcome to Rento API" });
    });
});
