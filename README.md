"# PetHub" 

## Local development

From the project root, run:

```sh
npm run dev
```

This starts the Vite website and the Express API together. The API listens on
port 5000 by default, or on the local port configured by `VITE_API_URL`, and
stores data in `PetHub Backend/data/db.json` by default. If `DATABASE_URL` is
configured in the project root environment, the backend uses Postgres instead.
Stop both services with Ctrl+C.

To run only the API, use `npm run dev:backend`."

The app starts with an empty database. Existing PetHub records and old
browser-local demo data are cleared once when this version is started; future
registrations, pet listings, requests, carts, and other supported API changes
are saved through the backend. Search accepts animal types such as `dog` and
`cat`; `animal` or `pet` searches all listings."
