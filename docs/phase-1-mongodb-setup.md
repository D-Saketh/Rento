# Phase 1: MongoDB setup

## Backend

The Rento backend uses Node.js, Express, Mongoose, and dotenv. dotenv loads configuration from the local environment, and Mongoose connects to MongoDB Atlas using `process.env.MONGO_URI`. Express starts listening only after that database connection succeeds; if it fails, the server logs a clear error without printing credentials.

The API root is `GET /`, which returns:

```json
{"message":"Welcome to Rento API"}
```

## Environment variables

Set these in the local `server/.env` file. The repository includes `server/.env.example` with placeholders; never put real credentials in the example file or commit them.

| Variable | Purpose |
| --- | --- |
| `PORT` | Port for the Express server |
| `MONGO_URI` | MongoDB Atlas connection URI |
| `CLIENT_URL` | Allowed client origin for CORS |

## Code0 activity and verification

Code0 implemented MongoDB connectivity and created `server/.env.example`.

- `node --check server.js` passed.
- Git ignores `server/.env`.
- The MongoDB Atlas connection succeeded.
- `curl -i http://localhost:5001/` returned HTTP 200 with the expected JSON response.

Port 5001 is used locally because port 5000 returned an Apple AirTunes response on macOS.
