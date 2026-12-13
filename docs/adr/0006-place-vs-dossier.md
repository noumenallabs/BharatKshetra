# ADR 0006 — Separate places from dossiers

Accepted for the local architecture candidate. Supersedes automatic editorial admission in earlier ingest guidance.

A place identifies an attributed location. Keep its point, accuracy, administrative slugs, source, licence and external identities together. Preserve the OSM object type alongside its number. Importing the same observation should be idempotent. A partial source response carries no evidence of deletion. Reconcile conflicting identities before treating them as the same place.

A dossier belongs to one place. Editors can write drafts without changing the pin or its published history. A claim needs an evidence kind and a citation before publication. Suggestions and reports enter review queues. They confer no publication authority.

Launch intent is nationwide attributed pins with Andhra Pradesh as the first region for editorial depth. Neither the reference seed nor a legacy publication flag establishes provenance. Keep source-specific records separable, show attribution and retain licence metadata. The legacy rehearsal keeps unresolved locations withdrawn. Reconcile these against attributed source candidates before activation.

The tradeoff is an intentionally sparse catalog after a fresh install. An empty catalog and a place without history are valid, distinct states. Full public coverage depends on source imports and reviewed dossiers.
