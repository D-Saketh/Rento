import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { after, before, beforeEach, describe, it } from "node:test";
import { createServer } from "node:http";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { createApp } from "../app.js";
import Bike from "../models/Bike.js";
import Booking from "../models/Booking.js";
import { utcToday } from "../utils/dateOnly.js";

const bikes = new Map();
const bookings = new Map();
const previousJwtSecret = process.env.JWT_SECRET;
const secret = randomBytes(32).toString("hex");
const app = createApp();
const originalBikeFindById = Bike.findById;
const originalBikeFindOneAndUpdate = Bike.findOneAndUpdate;
const originalBookingExists = Booking.exists;
const originalBookingFind = Booking.find;
const originalBookingFindById = Booking.findById;
const originalBookingSave = Booking.prototype.save;
const originalStartSession = mongoose.startSession;
let server;
let baseUrl;

describe("rental booking API", () => {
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

        Bike.findById = originalBikeFindById;
        Bike.findOneAndUpdate = originalBikeFindOneAndUpdate;
        Booking.exists = originalBookingExists;
        Booking.find = originalBookingFind;
        Booking.findById = originalBookingFindById;
        Booking.prototype.save = originalBookingSave;
        mongoose.startSession = originalStartSession;
    });

    beforeEach(() => {
        bikes.clear();
        bookings.clear();

        Bike.findById = async (id) => bikes.get(String(id)) ?? null;
        Bike.findOneAndUpdate = async ({ _id: id, status }, update) => {
            const bike = bikes.get(String(id));
            if (!bike || bike.status !== status) {
                return null;
            }

            bike.__v = (bike.__v ?? 0) + (update.$inc.__v ?? 0);
            return bike;
        };
        Booking.exists = (filter) => {
            const conflict = [...bookings.values()].some((booking) => {
                if (filter.bike && booking.bike.toString() !== filter.bike.toString()) {
                    return false;
                }
                if (filter.status && booking.status !== filter.status) {
                    return false;
                }
                if (filter._id?.$ne && booking._id.toString() === filter._id.$ne.toString()) {
                    return false;
                }
                if (filter.startDate?.$lt && !(booking.startDate < filter.startDate.$lt)) {
                    return false;
                }
                if (filter.endDate?.$gt && !(booking.endDate > filter.endDate.$gt)) {
                    return false;
                }
                return true;
            });
            return query(conflict ? { _id: new mongoose.Types.ObjectId() } : null);
        };
        Booking.find = (filter) => {
            const results = [...bookings.values()].filter((booking) =>
                Object.entries(filter).every(([field, value]) =>
                    String(booking[field]) === String(value)
                )
            );
            return query(results);
        };
        Booking.findById = (id) => query(bookings.get(String(id)) ?? null);
        Booking.prototype.save = async function () {
            const now = new Date();
            this.createdAt ??= now;
            this.updatedAt = now;
            bookings.set(this._id.toString(), this);
            return this;
        };
        mongoose.startSession = async () => ({
            withTransaction: async (callback) => callback(),
            endSession: async () => {}
        });
    });

    function query(value) {
        const result = Promise.resolve(value);
        result.session = () => result;
        result.sort = () => result;
        return result;
    }

    function dateAt(offsetDays) {
        const date = utcToday();
        date.setUTCDate(date.getUTCDate() + offsetDays);
        return date.toISOString().slice(0, 10);
    }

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

    function seedBike({ owner = new mongoose.Types.ObjectId().toString(), status = "approved", pricePerDay = 100 } = {}) {
        const bike = new Bike({
            name: "City Bike",
            brand: "Rento",
            description: "Daily rental",
            pricePerDay,
            location: "Pune",
            owner,
            status
        });
        bikes.set(bike._id.toString(), bike);
        return bike;
    }

    async function seedBooking({ bike, customer, startDate, endDate, status = "pending" }) {
        const booking = new Booking({
            bike: bike._id,
            customer,
            startDate: new Date(`${startDate}T00:00:00.000Z`),
            endDate: new Date(`${endDate}T00:00:00.000Z`),
            totalPrice: bike.pricePerDay,
            status
        });
        await booking.save();
        return booking;
    }

    function bookingRequest(bikeId, overrides = {}) {
        return {
            bike: bikeId,
            startDate: dateAt(1),
            endDate: dateAt(3),
            ...overrides
        };
    }

    it("creates a booking with server-calculated price and ignores assigned fields", async () => {
        const bike = seedBike({ pricePerDay: 125 });
        const customerId = new mongoose.Types.ObjectId().toString();
        const response = await request(
            "POST",
            "/api/bookings",
            tokenFor("customer", customerId),
            {
                ...bookingRequest(bike._id.toString()),
                customer: new mongoose.Types.ObjectId().toString(),
                totalPrice: 1,
                status: "approved"
            }
        );
        const payload = await response.json();
        const savedBooking = bookings.get(payload.booking.id);

        assert.equal(response.status, 201);
        assert.equal(savedBooking.customer.toString(), customerId);
        assert.equal(savedBooking.totalPrice, 250);
        assert.equal(savedBooking.status, "pending");
        assert.equal(payload.booking.customer, customerId);
        assert.equal(payload.booking.totalPrice, 250);
        assert.equal(payload.booking.status, "pending");
        assert.equal(payload.booking.startDate, dateAt(1));
        assert.equal(payload.booking.endDate, dateAt(3));
    });

    it("rejects missing fields, invalid dates, and past start dates", async () => {
        const bike = seedBike();
        const token = tokenFor();
        const missing = await request("POST", "/api/bookings", token, {});
        const invalidDate = await request(
            "POST",
            "/api/bookings",
            token,
            bookingRequest(bike._id.toString(), { startDate: "2026-02-30" })
        );
        const pastDate = await request(
            "POST",
            "/api/bookings",
            token,
            bookingRequest(bike._id.toString(), { startDate: "2000-01-01" })
        );
        const reverseRange = await request(
            "POST",
            "/api/bookings",
            token,
            bookingRequest(bike._id.toString(), {
                startDate: dateAt(3),
                endDate: dateAt(1)
            })
        );

        assert.equal(missing.status, 400);
        assert.equal(invalidDate.status, 400);
        assert.equal(pastDate.status, 400);
        assert.equal(reverseRange.status, 400);
        assert.equal(bookings.size, 0);
    });

    it("rejects unapproved and nonexistent bikes", async () => {
        const pendingBike = seedBike({ status: "pending" });
        const token = tokenFor();
        const pendingResponse = await request(
            "POST",
            "/api/bookings",
            token,
            bookingRequest(pendingBike._id.toString())
        );
        const missingResponse = await request(
            "POST",
            "/api/bookings",
            token,
            bookingRequest(new mongoose.Types.ObjectId().toString())
        );

        assert.equal(pendingResponse.status, 400);
        assert.equal(missingResponse.status, 404);
        assert.equal(bookings.size, 0);
    });

    it("prevents customers from booking their own bikes", async () => {
        const customerId = new mongoose.Types.ObjectId().toString();
        const bike = seedBike({ owner: customerId });
        const response = await request(
            "POST",
            "/api/bookings",
            tokenFor("customer", customerId),
            bookingRequest(bike._id.toString())
        );

        assert.equal(response.status, 403);
        assert.equal(bookings.size, 0);
    });

    it("limits customer booking lists and details to their own bookings", async () => {
        const bike = seedBike();
        const customerId = new mongoose.Types.ObjectId().toString();
        const otherCustomerId = new mongoose.Types.ObjectId().toString();
        const ownBooking = await seedBooking({
            bike,
            customer: customerId,
            startDate: dateAt(1),
            endDate: dateAt(2)
        });
        const otherBooking = await seedBooking({
            bike,
            customer: otherCustomerId,
            startDate: dateAt(3),
            endDate: dateAt(4)
        });

        const listResponse = await request(
            "GET",
            "/api/bookings/mine",
            tokenFor("customer", customerId)
        );
        const ownDetail = await request(
            "GET",
            `/api/bookings/${ownBooking._id}`,
            tokenFor("customer", customerId)
        );
        const otherDetail = await request(
            "GET",
            `/api/bookings/${otherBooking._id}`,
            tokenFor("customer", customerId)
        );

        assert.equal(listResponse.status, 200);
        assert.deepEqual((await listResponse.json()).bookings.map(({ id }) => id), [
            ownBooking._id.toString()
        ]);
        assert.equal(ownDetail.status, 200);
        assert.equal(otherDetail.status, 403);
    });

    it("allows admins to view all bookings and details", async () => {
        const bike = seedBike();
        const first = await seedBooking({
            bike,
            customer: new mongoose.Types.ObjectId().toString(),
            startDate: dateAt(1),
            endDate: dateAt(2)
        });
        await seedBooking({
            bike,
            customer: new mongoose.Types.ObjectId().toString(),
            startDate: dateAt(3),
            endDate: dateAt(4)
        });

        const listResponse = await request("GET", "/api/bookings", tokenFor("admin"));
        const detailResponse = await request(
            "GET",
            `/api/bookings/${first._id}`,
            tokenFor("admin")
        );
        const customerListResponse = await request("GET", "/api/bookings", tokenFor());

        assert.equal(listResponse.status, 200);
        assert.equal((await listResponse.json()).bookings.length, 2);
        assert.equal(detailResponse.status, 200);
        assert.equal(customerListResponse.status, 403);
    });

    it("allows admins to approve and reject pending bookings", async () => {
        const bike = seedBike();
        const customerId = new mongoose.Types.ObjectId().toString();
        const approve = await seedBooking({
            bike,
            customer: customerId,
            startDate: dateAt(1),
            endDate: dateAt(2)
        });
        const reject = await seedBooking({
            bike,
            customer: customerId,
            startDate: dateAt(3),
            endDate: dateAt(4)
        });

        const approveResponse = await request(
            "PATCH",
            `/api/bookings/${approve._id}/approve`,
            tokenFor("admin")
        );
        const rejectResponse = await request(
            "PATCH",
            `/api/bookings/${reject._id}/reject`,
            tokenFor("admin")
        );

        assert.equal(approveResponse.status, 200);
        assert.equal(rejectResponse.status, 200);
        assert.equal(bookings.get(approve._id.toString()).status, "approved");
        assert.equal(bookings.get(reject._id.toString()).status, "rejected");
    });

    it("restricts cancellation to the customer and pending or approved bookings", async () => {
        const bike = seedBike();
        const customerId = new mongoose.Types.ObjectId().toString();
        const otherCustomerId = new mongoose.Types.ObjectId().toString();
        const pending = await seedBooking({
            bike,
            customer: customerId,
            startDate: dateAt(1),
            endDate: dateAt(2)
        });
        const approved = await seedBooking({
            bike,
            customer: customerId,
            startDate: dateAt(3),
            endDate: dateAt(4),
            status: "approved"
        });
        const rejected = await seedBooking({
            bike,
            customer: customerId,
            startDate: dateAt(5),
            endDate: dateAt(6),
            status: "rejected"
        });

        const cancelPending = await request(
            "PATCH",
            `/api/bookings/${pending._id}/cancel`,
            tokenFor("customer", customerId)
        );
        const cancelApproved = await request(
            "PATCH",
            `/api/bookings/${approved._id}/cancel`,
            tokenFor("customer", customerId)
        );
        const cancelRejected = await request(
            "PATCH",
            `/api/bookings/${rejected._id}/cancel`,
            tokenFor("customer", customerId)
        );
        const cancelOther = await request(
            "PATCH",
            `/api/bookings/${pending._id}/cancel`,
            tokenFor("customer", otherCustomerId)
        );

        assert.equal(cancelPending.status, 200);
        assert.equal(cancelApproved.status, 200);
        assert.equal(cancelRejected.status, 400);
        assert.equal(cancelOther.status, 403);
        assert.equal(bookings.get(pending._id.toString()).status, "cancelled");
        assert.equal(bookings.get(approved._id.toString()).status, "cancelled");
    });

    it("completes only approved bookings and frees availability afterward", async () => {
        const bike = seedBike();
        const customerId = new mongoose.Types.ObjectId().toString();
        const approved = await seedBooking({
            bike,
            customer: customerId,
            startDate: dateAt(1),
            endDate: dateAt(3),
            status: "approved"
        });
        const pending = await seedBooking({
            bike,
            customer: customerId,
            startDate: dateAt(4),
            endDate: dateAt(5)
        });

        const completeResponse = await request(
            "PATCH",
            `/api/bookings/${approved._id}/complete`,
            tokenFor("admin")
        );
        const invalidComplete = await request(
            "PATCH",
            `/api/bookings/${pending._id}/complete`,
            tokenFor("admin")
        );
        const replacement = await request(
            "POST",
            "/api/bookings",
            tokenFor(),
            bookingRequest(bike._id.toString(), {
                startDate: dateAt(1),
                endDate: dateAt(3)
            })
        );

        assert.equal(completeResponse.status, 200);
        assert.equal(bookings.get(approved._id.toString()).status, "completed");
        assert.equal(invalidComplete.status, 400);
        assert.equal(replacement.status, 201);
    });

    it("prevents overlap with approved bookings but allows adjacent dates", async () => {
        const bike = seedBike();
        await seedBooking({
            bike,
            customer: new mongoose.Types.ObjectId().toString(),
            startDate: dateAt(2),
            endDate: dateAt(4),
            status: "approved"
        });

        const overlapping = await request(
            "POST",
            "/api/bookings",
            tokenFor(),
            bookingRequest(bike._id.toString(), {
                startDate: dateAt(3),
                endDate: dateAt(5)
            })
        );
        const adjacent = await request(
            "POST",
            "/api/bookings",
            tokenFor(),
            bookingRequest(bike._id.toString(), {
                startDate: dateAt(4),
                endDate: dateAt(5)
            })
        );

        assert.equal(overlapping.status, 400);
        assert.equal(adjacent.status, 201);
    });

    it("rechecks conflicts during approval so overlapping requests cannot both be approved", async () => {
        const bike = seedBike();
        const customerId = new mongoose.Types.ObjectId().toString();
        const first = await seedBooking({
            bike,
            customer: customerId,
            startDate: dateAt(1),
            endDate: dateAt(3)
        });
        const second = await seedBooking({
            bike,
            customer: new mongoose.Types.ObjectId().toString(),
            startDate: dateAt(2),
            endDate: dateAt(4)
        });

        const firstResponse = await request(
            "PATCH",
            `/api/bookings/${first._id}/approve`,
            tokenFor("admin")
        );
        const secondResponse = await request(
            "PATCH",
            `/api/bookings/${second._id}/approve`,
            tokenFor("admin")
        );

        assert.equal(firstResponse.status, 200);
        assert.equal(secondResponse.status, 400);
        assert.equal(bookings.get(first._id.toString()).status, "approved");
        assert.equal(bookings.get(second._id.toString()).status, "pending");
    });

    it("does not let rejected, cancelled, or completed bookings block dates", async () => {
        const bike = seedBike();
        for (const status of ["rejected", "cancelled", "completed"]) {
            await seedBooking({
                bike,
                customer: new mongoose.Types.ObjectId().toString(),
                startDate: dateAt(1),
                endDate: dateAt(3),
                status
            });
        }

        const response = await request(
            "POST",
            "/api/bookings",
            tokenFor(),
            bookingRequest(bike._id.toString())
        );

        assert.equal(response.status, 201);
    });

    it("returns 400 for invalid IDs and 404 for unknown booking IDs", async () => {
        const token = tokenFor();
        const adminToken = tokenFor("admin");
        const invalid = await request("GET", "/api/bookings/not-an-id", token);
        const missing = new mongoose.Types.ObjectId().toString();
        const unknown = await request("GET", `/api/bookings/${missing}`, token);
        const unknownApproval = await request(
            "PATCH",
            `/api/bookings/${missing}/approve`,
            adminToken
        );

        assert.equal(invalid.status, 400);
        assert.equal(unknown.status, 404);
        assert.equal(unknownApproval.status, 404);
    });
});
