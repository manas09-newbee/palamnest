# PalamNest — Architecture Decisions

Initial proposals; revisit when implementation constraints or product evidence require a change.

## ADR-001: Map-first discovery
**Decision:** The main discovery surface is an interactive map paired with a synchronized list/detail panel.
**Reason:** Location and proximity are central to the PalamNest use case.

## ADR-002: Frontend stack
**Decision:** React, TypeScript, Vite and Tailwind CSS.
**Reason:** A straightforward component-based frontend with a simple static hosting path.

## ADR-003: Map provider
**Decision:** Start with Leaflet and OpenStreetMap-compatible tiles.
**Reason:** Avoid an early paid maps dependency. Respect the chosen tile provider's usage policy and attribution requirements; public OSM tiles are not an unlimited production tile host.

## ADR-004: Backend
**Decision:** Supabase PostgreSQL, Auth and Storage.
**Reason:** Managed relational data, authentication and image storage reduce operational burden.

## ADR-005: Property location privacy
**Decision:** Store property coordinates for map discovery, but do not expose exact residential coordinates or owner's private contact details publicly by default. Public map positions may be approximate. Exact details are shared through an owner-controlled contact workflow.
**Reason:** Residential safety and owner trust are foundational.

## ADR-006: Demo data
**Decision:** Use clearly labelled sample data until real owners submit listings and grant permission to publish them.
**Reason:** Avoid misleading renters or implying availability where no real listing exists.

## ADR-007: Roles and authorization
**Decision:** Model renter, owner and admin roles; enforce ownership and moderation rules in the database with Row Level Security. Frontend route guards are supplementary, not the security boundary.

## ADR-008: Distance
**Decision:** Initially show approximate straight-line distances calculated from coordinates. Do not label them as walking or driving distances. Add a routing provider only when required.

## ADR-009: Approved visual baseline
**Decision:** The founder approved the current PalamNest preview on 29 November 2026 as the baseline visual design for the MVP. Preserve the minimalist navy-and-white visual system, compact search/filter row, desktop split layout (property list/detail panel beside the map), and mobile Map/List switcher.
**Reason:** The current design is readable, simple and practical for map-led property discovery. Future work should improve functionality without unnecessary redesign.
**Change policy:** Do not substantially alter the layout, typography, spacing or colour system without a concrete usability reason and product-owner approval.
**Evidence:** Founder-provided Google AI Studio preview screenshots show the rendered OpenStreetMap tiles, rental price markers, desktop list/map workspace, and mobile map/list states. This confirms visual rendering in that preview; it does not replace build, browser-console, responsive-device or production testing.
