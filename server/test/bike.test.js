import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { after, before, beforeEach, describe, it } from "node:test";
import { createServer } from "node:http";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { createApp } from "../app.js";
import Bike from "../models/Bike.js";

const bikes = new Map();
const previousJwtSecret = process.env.JWT_SECRET;
const secret = randomBytes(32).toString("hex");
const app = createApp();
const originalFind = Bike.find;
const originalFindOne = Bike.findOne;
const originalFindById = Bike.findById;
const originalFindByIdAndDelete = Bike.findByIdAndDelete;
const originalSave = Bike.prototype.save;
let server;
let baseUrl;

const bikeInput = {
    name: "City Bike",
    brand: "Rento",
    description: "Comfortable city bike",
    pricePerDay: 25,
    location: "Pune"
};

describe("bike management API", () => {
    before(async () => {
        process.env.JWT_SECRET = secret;
        server = createServer(app);
        await new Promise((resolve, reject) => {
            server.once("error", reject);
            server.listen(0, "127.0.0.1", resolve);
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

        Bike.find = originalFind;
        Bike.findOne = originalFindOne;
        Bike.findById = originalFindById;
        Bike.findByIdAndDelete = originalFindByIdAndDelete;
        Bike.prototype.save = originalSave;
    });

    beforeEach(() => {
        bikes.clear();
        Bike.find = (filter) => {
            const results = [...bikes.values()].filter((bike) =>
                Object.entries(filter).every(([field, value]) =>
                    String(bike[field]) === String(value)
                )
            );
            const query = Promise.resolve(results);
            query.sort = () => query;
            return query;
        };
        Bike.findOne = async (filter) => [...bikes.values()].find((bike) =>
            Object.entries(filter).every(([field, value]) =>
                String(bike[field]) === String(value)
            )
        ) ?? null;
        Bike.findById = async (id) => bikes.get(String(id)) ?? null;
        Bike.findByIdAndDelete = async (id) => {
            const bike = bikes.get(String(id)) ?? null;
            bikes.delete(String(id));
            return bike;
        };
        Bike.prototype.save = async function () {
            const now = new Date();
            this.createdAt ??= now;
            this.updatedAt = now;
            bikes.set(this._id.toString(), this);
            return this;
        };
    });

    function tokenFor(role = "customer", userId = new mongoose.Types.ObjectId().toString()) {
        return jwt.sign({ sub: userId, role }, secret, { expiresIn: "1h" });
    }

    async function request(method, path, token, body) {
        const headers = {};
        if (token) {
            headers.Authorization = `Bearer ${token}`;
        }
        if (body !== undefined) {
            headers["content-type"] = "application/json";
        }

        return fetch(`${baseUrl}${path}`, {
            method,
            headers,
            body: body === undefined ? undefined : JSON.stringify(body)
        });
    }

    async function seedBike({ owner, status = "pending", ...fields } = {}) {
        const bike = new Bike({
            ...bikeInput,
            ...fields,
            owner: owner ?? new mongoose.Types.ObjectId().toString(),
            status
        });
        await bike.save();
        return bike;
    }

    it("creates a pending bike owned by the authenticated user", async () => {
        const ownerId = new mongoose.Types.ObjectId().toString();
        const response = await request(
            "POST",
            "/api/bikes",
            tokenFor("customer", ownerId),
            { ...bikeInput, owner: new mongoose.Types.ObjectId().toString(), status: "approved" }
        );
        const payload = await response.json();
        const savedBike = bikes.get(payload.bike.id);

        assert.equal(response.status, 201);
        assert.equal(savedBike.owner.toString(), ownerId);
        assert.equal(savedBike.status, "pending");
        assert.equal(payload.bike.owner, ownerId);
        assert.equal(payload.bike.status, "pending");
    });

    it("rejects invalid bike data", async () => {
        const response = await request(
            "POST",
            "/api/bikes",
            tokenFor(),
            { ...bikeInput, pricePerDay: 0 }
        );

        assert.equal(response.status, 400);
        assert.equal(bikes.size, 0);
    });

    it("lists and exposes only approved bikes publicly", async () => {
        const approved = await seedBike({ status: "approved" });
        const pending = await seedBike({ status: "pending" });
        await seedBike({ status: "rejected" });

        const listResponse = await request("GET", "/api/bikes");
        const listPayload = await listResponse.json();
        const approvedDetail = await request("GET", `/api/bikes/${approved._id}`);
        const pendingDetail = await request("GET", `/api/bikes/${pending._id}`);

        assert.equal(listResponse.status, 200);
        assert.deepEqual(listPayload.bikes.map((bike) => bike.id), [approved._id.toString()]);
        assert.equal(approvedDetail.status, 200);
        assert.equal(pendingDetail.status, 404);
    });

    it("lists only the authenticated user's bikes", async () => {
        const ownerId = new mongoose.Types.ObjectId().toString();
        const ownBike = await seedBike({ owner: ownerId, status: "pending" });
        await seedBike({ owner: ownerId, status: "approved" });
        await seedBike({ status: "approved" });

        const response = await request("GET", "/api/bikes/mine", tokenFor("customer", ownerId));
        const payload = await response.json();

        assert.equal(response.status, 200);
        assert.equal(payload.bikes.length, 2);
        assert.ok(payload.bikes.every((bike) => bike.owner === ownerId));
        assert.ok(payload.bikes.some((bike) => bike.id === ownBike._id.toString()));
    });

    it("prevents owners from changing or deleting another user's bike", async () => {
        const bike = await seedBike({ status: "pending" });
        const ownerId = new mongoose.Types.ObjectId().toString();
        const token = tokenFor("customer", ownerId);

        const updateResponse = await request("PUT", `/api/bikes/${bike._id}`, token, {
            name: "Hijacked Bike",
            owner: ownerId,
            status: "approved"
        });
        const deleteResponse = await request("DELETE", `/api/bikes/${bike._id}`, token);

        assert.equal(updateResponse.status, 403);
        assert.equal(deleteResponse.status, 403);
        assert.equal(bikes.get(bike._id.toString()).name, bikeInput.name);
        assert.equal(bikes.get(bike._id.toString()).status, "pending");
    });

    it("allows owners to edit and delete their own bikes without changing protected fields", async () => {
        const ownerId = new mongoose.Types.ObjectId().toString();
        const bike = await seedBike({ owner: ownerId });
        const token = tokenFor("customer", ownerId);

        const updateResponse = await request("PUT", `/api/bikes/${bike._id}`, token, {
            name: "Updated Bike",
            owner: new mongoose.Types.ObjectId().toString(),
            status: "approved"
        });
        const updatePayload = await updateResponse.json();

        assert.equal(updateResponse.status, 200);
        assert.equal(updatePayload.bike.name, "Updated Bike");
        assert.equal(updatePayload.bike.owner, ownerId);
        assert.equal(updatePayload.bike.status, "pending");

        const deleteResponse = await request("DELETE", `/api/bikes/${bike._id}`, token);
        assert.equal(deleteResponse.status, 200);
        assert.equal(bikes.has(bike._id.toString()), false);
    });

    it("resets approved bikes to pending after an owner edit", async () => {
        const ownerId = new mongoose.Types.ObjectId().toString();
        const bike = await seedBike({ owner: ownerId, status: "approved" });
        const response = await request(
            "PUT",
            `/api/bikes/${bike._id}`,
            tokenFor("customer", ownerId),
            { name: "Revised Bike", status: "approved" }
        );
        const payload = await response.json();

        assert.equal(response.status, 200);
        assert.equal(payload.bike.status, "pending");
        assert.equal(bikes.get(bike._id.toString()).status, "pending");
    });

    it("resets rejected bikes to pending after an owner edit", async () => {
        const ownerId = new mongoose.Types.ObjectId().toString();
        const bike = await seedBike({ owner: ownerId, status: "rejected" });
        const response = await request(
            "PUT",
            `/api/bikes/${bike._id}`,
            tokenFor("customer", ownerId),
            { description: "Updated details", status: "rejected" }
        );
        const payload = await response.json();

        assert.equal(response.status, 200);
        assert.equal(payload.bike.status, "pending");
        assert.equal(bikes.get(bike._id.toString()).status, "pending");
    });

    it("allows admins to approve and reject bikes", async () => {
        const approvedBike = await seedBike();
        const rejectedBike = await seedBike();
        const adminToken = tokenFor("admin");

        const approveResponse = await request(
            "PATCH",
            `/api/bikes/${approvedBike._id}/approve`,
            adminToken
        );
        const rejectResponse = await request(
            "PATCH",
            `/api/bikes/${rejectedBike._id}/reject`,
            adminToken
        );

        assert.equal(approveResponse.status, 200);
        assert.equal(rejectResponse.status, 200);
        assert.equal(bikes.get(approvedBike._id.toString()).status, "approved");
        assert.equal(bikes.get(rejectedBike._id.toString()).status, "rejected");
    });

    it("denies bike approval and rejection to non-admin users", async () => {
        const bike = await seedBike();
        const customerToken = tokenFor();

        const approveResponse = await request(
            "PATCH",
            `/api/bikes/${bike._id}/approve`,
            customerToken
        );
        const rejectResponse = await request(
            "PATCH",
            `/api/bikes/${bike._id}/reject`,
            customerToken
        );

        assert.equal(approveResponse.status, 403);
        assert.equal(rejectResponse.status, 403);
        assert.equal(bikes.get(bike._id.toString()).status, "pending");
    });

    it("returns appropriate errors for missing, invalid, and unknown bike IDs", async () => {
        const token = tokenFor();
        const adminToken = tokenFor("admin");
        const unknownId = new mongoose.Types.ObjectId().toString();

        const missingUpdate = await request("PUT", "/api/bikes/", token);
        const missingDelete = await request("DELETE", "/api/bikes/", token);
        const missingApproval = await request("PATCH", "/api/bikes/approve", adminToken);
        const invalidId = await request("GET", "/api/bikes/not-an-object-id");
        const unknownIdResponse = await request("GET", `/api/bikes/${unknownId}`);
        const unknownUpdate = await request("PUT", `/api/bikes/${unknownId}`, token, {
            name: "Updated Bike"
        });

        assert.equal(missingUpdate.status, 400);
        assert.equal(missingDelete.status, 400);
        assert.equal(missingApproval.status, 400);
        assert.equal(invalidId.status, 400);
        assert.equal(unknownIdResponse.status, 404);
        assert.equal(unknownUpdate.status, 404);
    });
});
