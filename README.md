# REZ Homes

Rooms, boarding houses, family homes, shops and land to rent across Zambia's ten provinces.

- **Site:** https://vidmarshdrck.github.io/rez-homes/
- **Preview with demo accounts:** https://vidmarshdrck.github.io/rez-homes/preview/

## Who uses it

| Role | What they do |
|---|---|
| Tenant | Everyone starts here. Search, save, rate homes and apply to rent. |
| Landlord | Lists properties on a monthly plan (Starter, Landlord or Pro), reviews applications. |
| Agent | Inspects listed properties near them and earns points for each approved report. |
| Admin | Approves landlords and agents, verifies listings, records payments, handles reports. |

## Demo accounts (preview only)

admin@demo.rezhomes, tenant@demo.rezhomes, landlord@demo.rezhomes, agent@demo.rezhomes.
Open `preview/#/demo` and tap one, or sign in with the email and a password of your choice (8+ characters). No password is stored in this repo.

## Run it

```bash
python3 -m http.server 8080   # then open http://localhost:8080/
```

Plain HTML, CSS and JavaScript, no build step. `tools/build_preview.py` makes the `preview/` copy with demo accounts switched on.

## How it's built

- Data lives in the browser (`data.js`), one device at a time. The planned database is `supabase/schema_v7_draft.sql`.
- Google and Apple sign-in, email codes and payments are stand-ins for now.
- Maps: Leaflet and OpenStreetMap. Photo credits: `img/CREDITS.md`.

Full change history: [CHANGELOG.md](CHANGELOG.md)
