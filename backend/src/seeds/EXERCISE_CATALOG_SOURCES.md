# Exercise catalog data

The exercise catalog bootstrap contains 200 distinct records: 137 existing RepReaper movements and 63 additional sourced strength movements, including powerlifting variations and accessories.

The 63 sourced records use public English exercise names, muscle classifications, and equipment classifications from the [wger exercise database API](https://wger.de/api/v2/exerciseinfo/). Each record stores its source record ID, record URL, attribution, and `CC BY-SA 4.0` license in MongoDB. RepReaper's instructions and coaching cues in the supplement are original summaries rather than copied descriptions.

The backend inserts missing bootstrap records at startup without overwriting existing exercise records. It also persists equipment alternatives where a different-equipment movement shares the same movement pattern and a target muscle group; its rationale notes that load and stability demands may differ. To explicitly seed the full catalog into the configured MongoDB database, run `npm run seed:exercises` from `backend/`. The exercise-list API returns the published database total in `pagination.total`; the frontend uses that value instead of embedding a catalog count in the page copy.

Search covers exercise names and aliases, movement patterns, primary and secondary muscles, equipment, instructions, coaching cues, and contraindications. The workout and routine pickers use the same searchable database fields.
