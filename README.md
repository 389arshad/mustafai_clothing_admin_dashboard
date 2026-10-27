# Clothing Store Admin Dashboard

React/Vite dashboard for the Spring Boot clothing backend. It supports password login, category browsing, product creation with image upload, editing, deletion, logout, and separate suit-part image uploads.

## Run it

1. Copy `.env.example` to `.env` and set `VITE_API_BASE_URL` to the backend address (normally `http://localhost:8080`).
2. In the Spring Boot `application.yml`, include the dashboard address in `app.cors.allowed-origins`, for example: `http://localhost:5173`.
3. Run `npm install`.
4. Run `npm run dev` and open the URL Vite shows (usually `http://localhost:5173`).

## Login flow

Enter the configured admin username and password. A valid login returns an admin JWT. The dashboard keeps this token only in `sessionStorage`, which is cleared when you sign out or the backend rejects the session.

## Product endpoints used

The dashboard uses `/api/sarees`, `/api/suits`, `/api/panties`, `/api/bras`, and `/api/dupattas`. It sends product create/update requests as `multipart/form-data` with the image file and all product fields. For suits, the `Parts` action manages `/api/suits/{suitId}/parts` for `salwar`, `payzama`, and `dupatta` images after the suit has been created. The `Matching` action on sarees, suits, panties, bras, and dupattas manages multiple matching items linked to the selected product, including their size, color, and `colorHexaCode`.
