import {
  Temple,
  District,
  PilgrimageRoute,
  SourceCitation,
  CorrectionSubmission,
  AuditLog,
  MediaItem,
  TempleFilterParams,
  SearchResultItem,
  SearchResponse,
  StateInfo,
  AuditAction,
  AuditEntityType,
  CorrectionStatus,
  MediaType,
} from "@/types";
import { DISTRICTS_DATA } from "./districts";
import { TEMPLES_DATA } from "./temples";
import { ROUTES_DATA } from "./routes";
import { SOURCES_DATA } from "./sources";

// Initial seed media items
const INITIAL_MEDIA: MediaItem[] = [
  {
    id: "media-tirumala-gopuram",
    title: "Tirumala Srivari Temple Rajagopuram at Twilight",
    url: "/images/temple-placeholder.svg",
    type: "photo",
    templeId: "temple-tirumala-venkateswara",
    templeName: "Sri Venkateswara Temple",
    districtSlug: "tirupati",
    license: "CC BY-SA 4.0",
    credit: "Wikimedia Commons",
    tags: ["gopuram", "night", "tirumala", "flagship"],
    uploadedAt: "2026-08-01T10:00:00Z",
    width: 1200,
    height: 800,
  },
  {
    id: "media-srisailam-prakaram",
    title: "Sculpted Stone Bas-Relief Wall at Srisailam",
    url: "/images/temple-placeholder.svg",
    type: "photo",
    templeId: "temple-srisailam-mallikarjuna",
    templeName: "Sri Bhramaramba Mallikarjuna Temple",
    districtSlug: "nandyal",
    license: "CC BY-SA 4.0",
    credit: "Archaeological Survey of India Archive",
    tags: ["sculpture", "prakaram", "srisailam", "jyotirlinga"],
    uploadedAt: "2026-08-02T11:00:00Z",
    width: 1200,
    height: 800,
  },
  {
    id: "media-lepakshi-nagalinga",
    title: "Monolithic Seven-Hooded Nagalinga at Lepakshi",
    url: "/images/temple-placeholder.svg",
    type: "photo",
    templeId: "temple-lepakshi-veerabhadra",
    templeName: "Sri Veerabhadra Temple, Lepakshi",
    districtSlug: "anantapur",
    license: "CC BY-SA 4.0",
    credit: "ASI Heritage Survey",
    tags: ["monolith", "nagalinga", "lepakshi", "sculpture"],
    uploadedAt: "2026-08-03T12:00:00Z",
    width: 1200,
    height: 800,
  },
  {
    id: "media-simhachalam-natyamandapa",
    title: "Carved Stone Pillars of Natya Mandapa, Simhachalam",
    url: "/images/temple-placeholder.svg",
    type: "photo",
    templeId: "temple-simhachalam-varaha-narasimha",
    templeName: "Sri Varaha Lakshmi Narasimha Temple",
    districtSlug: "visakhapatnam",
    license: "CC BY-SA 4.0",
    credit: "Simhachalam Devasthanam Archives",
    tags: ["mandapa", "kalinga", "pillars", "simhachalam"],
    uploadedAt: "2026-08-04T14:00:00Z",
    width: 1200,
    height: 800,
  },
];

// Initial seed corrections
const INITIAL_CORRECTIONS: CorrectionSubmission[] = [
  {
    id: "corr-001",
    templeId: "temple-lepakshi-veerabhadra",
    templeSlug: "lepakshi-veerabhadra-temple",
    templeName: "Sri Veerabhadra Swamy Temple, Lepakshi",
    submittedBy: "Dr. K. S. Murthy (Historian)",
    email: "ksmurthy.history@gmail.com",
    category: "epigraphy",
    proposedChanges:
      "Added clarification that the western gopuram inscription of 1538 CE references treasurer Virupanna's younger brother Viranna as co-builder.",
    sourceReferences: "Epigraphia Indica Vol. IX, pp. 589-592",
    status: "approved",
    createdAt: "2026-08-15T09:30:00Z",
    resolvedAt: "2026-08-18T14:20:00Z",
    notes: "Verified against South Indian Inscriptions Vol. IX and merged into history notes.",
  },
  {
    id: "corr-002",
    templeId: "temple-mangalagiri-panakala-narasimha",
    templeSlug: "mangalagiri-panakala-narasimha-temple",
    templeName: "Sri Panakala Lakshmi Narasimha Swamy Temple, Mangalagiri",
    submittedBy: "V. R. Sharma (Pilgrim)",
    email: "vrsharma77@yahoo.co.in",
    category: "logistics",
    proposedChanges:
      "Updated hill shrine afternoon closing time from 3:30 PM to 4:00 PM per latest Devasthanam bulletin.",
    sourceReferences: "Official Temple Board Circular dated 01-August-2026",
    status: "approved",
    createdAt: "2026-08-20T11:15:00Z",
    resolvedAt: "2026-08-21T10:00:00Z",
    notes: "Confirmed with temple administrative officer and updated.",
  },
  {
    id: "corr-003",
    templeId: "temple-draksharamam-bhimeswara",
    templeSlug: "draksharamam-bhimeswara-temple",
    templeName: "Sri Bhimeswara Swamy Temple, Draksharamam",
    submittedBy: "Anil Kumar (Researcher)",
    email: "anilkumar.heritage@outlook.com",
    category: "architecture",
    proposedChanges:
      "Requesting addition of note regarding the unique two-story circumambulatory path around the 14-foot lingam.",
    sourceReferences: "Archaeological Survey of India Memoir No. 45",
    status: "pending",
    createdAt: "2026-08-28T16:45:00Z",
  },
];

// Initial audit logs
const INITIAL_AUDIT_LOGS: AuditLog[] = [
  {
    id: "audit-001",
    timestamp: "2026-08-01T00:00:00Z",
    action: "CREATE",
    entityType: "district",
    entityId: "all-26-ap-districts",
    entityName: "Andhra Pradesh 26 Districts Dataset",
    user: "system_initializer",
    details: "Loaded 26 official Andhra Pradesh districts with boundaries, regional divisions, and rivers.",
  },
  {
    id: "audit-002",
    timestamp: "2026-08-01T00:05:00Z",
    action: "CREATE",
    entityType: "temple",
    entityId: "all-temples-seed",
    entityName: "Master Andhra Temple Catalog",
    user: "curator_admin",
    details: "Seeded 25+ comprehensive authentic temple records with sthala puranas, epigraphs, and festivals.",
  },
  {
    id: "audit-003",
    timestamp: "2026-08-18T14:20:00Z",
    action: "APPROVE_CORRECTION",
    entityType: "correction",
    entityId: "corr-001",
    entityName: "Lepakshi Epigraphy Correction",
    user: "lead_editor",
    details: "Approved and merged epigraphical correction submitted by Dr. K. S. Murthy.",
  },
  {
    id: "audit-004",
    timestamp: "2026-08-21T10:00:00Z",
    action: "APPROVE_CORRECTION",
    entityType: "correction",
    entityId: "corr-002",
    entityName: "Mangalagiri Logistics Timings",
    user: "lead_editor",
    details: "Updated closing hours for Panakala hill temple following verified submission.",
  },
];

// In-Memory Store Class
class DataStore {
  private districts: Map<string, District> = new Map();
  private temples: Map<string, Temple> = new Map();
  private routes: Map<string, PilgrimageRoute> = new Map();
  private sources: Map<string, SourceCitation> = new Map();
  private corrections: Map<string, CorrectionSubmission> = new Map();
  private auditLogs: AuditLog[] = [];
  private media: Map<string, MediaItem> = new Map();

  constructor() {
    this.initialize();
  }

  public initialize() {
    this.districts.clear();
    this.temples.clear();
    this.routes.clear();
    this.sources.clear();
    this.corrections.clear();
    this.media.clear();
    this.auditLogs = [];

    // Load districts
    for (const d of DISTRICTS_DATA) {
      this.districts.set(d.slug, JSON.parse(JSON.stringify(d)));
    }

    // Load temples
    for (const t of TEMPLES_DATA) {
      this.temples.set(t.slug, JSON.parse(JSON.stringify(t)));
    }

    // Recalculate district temple counts dynamically
    this.recalculateDistrictTempleCounts();

    // Load routes
    for (const r of ROUTES_DATA) {
      this.routes.set(r.slug, JSON.parse(JSON.stringify(r)));
    }

    // Load sources
    for (const s of SOURCES_DATA) {
      this.sources.set(s.id, JSON.parse(JSON.stringify(s)));
    }

    // Load corrections
    for (const c of INITIAL_CORRECTIONS) {
      this.corrections.set(c.id, JSON.parse(JSON.stringify(c)));
    }

    // Load media
    for (const m of INITIAL_MEDIA) {
      this.media.set(m.id, JSON.parse(JSON.stringify(m)));
    }

    // Load audit logs
    this.auditLogs = JSON.parse(JSON.stringify(INITIAL_AUDIT_LOGS));
  }

  private recalculateDistrictTempleCounts() {
    // Reset all district temple counts to 0
    for (const dist of this.districts.values()) {
      dist.templeCount = 0;
    }
    // Increment for each published temple
    for (const temple of this.temples.values()) {
      if (temple.status === "published") {
        const dist = this.districts.get(temple.districtSlug);
        if (dist) {
          dist.templeCount += 1;
        }
      }
    }
  }

  // ── Districts ─────────────────────────────────────────────────────────────

  public getDistricts(): District[] {
    return Array.from(this.districts.values()).sort((a, b) =>
      a.name.en.localeCompare(b.name.en)
    );
  }

  public getDistrictBySlug(slug: string): District | undefined {
    return this.districts.get(slug);
  }

  public createDistrict(data: District, user = "admin"): District {
    if (this.districts.has(data.slug)) {
      throw new Error(`District with slug '${data.slug}' already exists.`);
    }
    this.districts.set(data.slug, data);
    this.logAudit("CREATE", "district", data.id || data.slug, data.name.en, user, `Created district ${data.name.en}`);
    return data;
  }

  public updateDistrict(slug: string, data: Partial<District>, user = "admin"): District {
    const existing = this.districts.get(slug);
    if (!existing) {
      throw new Error(`District '${slug}' not found.`);
    }
    const updated = { ...existing, ...data };
    this.districts.set(slug, updated);
    this.logAudit("UPDATE", "district", updated.id, updated.name.en, user, `Updated district ${updated.name.en}`);
    return updated;
  }

  public deleteDistrict(slug: string, user = "admin"): boolean {
    const existing = this.districts.get(slug);
    if (!existing) return false;
    this.districts.delete(slug);
    this.logAudit("DELETE", "district", existing.id, existing.name.en, user, `Deleted district ${existing.name.en}`);
    return true;
  }

  // ── Temples ───────────────────────────────────────────────────────────────

  public getTemples(params: TempleFilterParams = {}): {
    items: Temple[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  } {
    let result = Array.from(this.temples.values());

    // 1. Search filter
    if (params.search && params.search.trim().length > 0) {
      const q = params.search.trim().toLowerCase();
      result = result.filter(
        (t) =>
          t.name.en.toLowerCase().includes(q) ||
          t.name.te.toLowerCase().includes(q) ||
          t.locality.en.toLowerCase().includes(q) ||
          t.locality.te.toLowerCase().includes(q) ||
          t.primaryDeity.toLowerCase().includes(q) ||
          (t.deityTe && t.deityTe.toLowerCase().includes(q)) ||
          t.districtName.toLowerCase().includes(q) ||
          t.tradition.toLowerCase().includes(q) ||
          t.dynasty.toLowerCase().includes(q) ||
          t.architectureStyle.toLowerCase().includes(q) ||
          t.tags.some((tag) => tag.toLowerCase().includes(q)) ||
          t.sthalaPurana.toLowerCase().includes(q)
      );
    }

    // 2. District filter
    if (params.district && params.district.trim().length > 0) {
      const dist = params.district.trim().toLowerCase();
      result = result.filter(
        (t) =>
          t.districtSlug.toLowerCase() === dist ||
          t.districtName.toLowerCase() === dist
      );
    }

    // 3. Deity filter
    if (params.deity && params.deity.trim().length > 0) {
      const d = params.deity.trim().toLowerCase();
      result = result.filter(
        (t) =>
          t.primaryDeity.toLowerCase().includes(d) ||
          (t.deityTe && t.deityTe.toLowerCase().includes(d))
      );
    }

    // 4. Tradition filter
    if (params.tradition && params.tradition.trim().length > 0) {
      const tr = params.tradition.trim().toLowerCase();
      result = result.filter((t) => t.tradition.toLowerCase().includes(tr));
    }

    // 5. Dynasty filter
    if (params.dynasty && params.dynasty.trim().length > 0) {
      const dyn = params.dynasty.trim().toLowerCase();
      result = result.filter((t) => t.dynasty.toLowerCase().includes(dyn));
    }

    // 6. Architecture Style filter
    if (params.architecture && params.architecture.trim().length > 0) {
      const arch = params.architecture.trim().toLowerCase();
      result = result.filter((t) =>
        t.architectureStyle.toLowerCase().includes(arch)
      );
    }

    // 7. Setting filter
    if (params.setting && params.setting.trim().length > 0) {
      const set = params.setting.trim().toLowerCase();
      result = result.filter((t) => t.setting.toLowerCase() === set);
    }

    // 8. Tag filter
    if (params.tag && params.tag.trim().length > 0) {
      const tg = params.tag.trim().toLowerCase();
      result = result.filter((t) =>
        t.tags.some((tag) => tag.toLowerCase().includes(tg))
      );
    }

    // 9. Status filter (defaults to published unless specified)
    if (params.status) {
      result = result.filter((t) => t.status === params.status);
    }

    // 10. Prominence filter
    if (params.prominence) {
      result = result.filter((t) => t.prominence === params.prominence);
    }

    // 11. isFeatured filter
    if (params.isFeatured !== undefined) {
      result = result.filter((t) => t.isFeatured === params.isFeatured);
    }

    // Sorting
    const sortField = params.sort || "name";
    const sortOrder = params.order === "desc" ? -1 : 1;

    result.sort((a, b) => {
      if (sortField === "name") {
        return a.name.en.localeCompare(b.name.en) * sortOrder;
      }
      if (sortField === "centuryCe") {
        return (a.centuryCe - b.centuryCe) * sortOrder;
      }
      if (sortField === "district") {
        return a.districtName.localeCompare(b.districtName) * sortOrder;
      }
      if (sortField === "recent") {
        const dateA = new Date(a.updatedAt || a.createdAt || "2026-01-01").getTime();
        const dateB = new Date(b.updatedAt || b.createdAt || "2026-01-01").getTime();
        return (dateA - dateB) * sortOrder;
      }
      return 0;
    });

    const total = result.length;
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(100, Math.max(1, params.limit || 20));
    const totalPages = Math.ceil(total / limit) || 1;
    const startIndex = (page - 1) * limit;
    const paginatedItems = result.slice(startIndex, startIndex + limit);

    return {
      items: paginatedItems,
      total,
      page,
      limit,
      totalPages,
    };
  }

  public getTempleBySlug(slug: string): Temple | undefined {
    return this.temples.get(slug);
  }

  public getTempleById(id: string): Temple | undefined {
    return Array.from(this.temples.values()).find((t) => t.id === id);
  }

  public createTemple(data: Omit<Temple, "id"> & { id?: string }, user = "admin"): Temple {
    const slug = data.slug;
    if (this.temples.has(slug)) {
      throw new Error(`Temple with slug '${slug}' already exists.`);
    }
    const id = data.id || `temple-${slug}`;
    const now = new Date().toISOString();
    const newTemple: Temple = {
      ...data,
      id,
      createdAt: data.createdAt || now,
      updatedAt: now,
    };
    this.temples.set(slug, newTemple);
    this.recalculateDistrictTempleCounts();
    this.logAudit("CREATE", "temple", id, newTemple.name.en, user, `Created temple ${newTemple.name.en} in ${newTemple.districtName}`);
    return newTemple;
  }

  public updateTemple(slug: string, data: Partial<Temple>, user = "admin"): Temple {
    const existing = this.temples.get(slug);
    if (!existing) {
      throw new Error(`Temple with slug '${slug}' not found.`);
    }
    const now = new Date().toISOString();
    const updatedTemple: Temple = {
      ...existing,
      ...data,
      updatedAt: now,
    };

    // If slug changed, update map key
    if (data.slug && data.slug !== slug) {
      if (this.temples.has(data.slug)) {
        throw new Error(`Temple with slug '${data.slug}' already exists.`);
      }
      this.temples.delete(slug);
      this.temples.set(data.slug, updatedTemple);
    } else {
      this.temples.set(slug, updatedTemple);
    }

    this.recalculateDistrictTempleCounts();
    this.logAudit("UPDATE", "temple", updatedTemple.id, updatedTemple.name.en, user, `Updated temple ${updatedTemple.name.en}`);
    return updatedTemple;
  }

  public deleteTemple(slug: string, user = "admin"): boolean {
    const existing = this.temples.get(slug);
    if (!existing) return false;
    this.temples.delete(slug);
    this.recalculateDistrictTempleCounts();
    this.logAudit("DELETE", "temple", existing.id, existing.name.en, user, `Deleted temple ${existing.name.en}`);
    return true;
  }

  // ── Routes ────────────────────────────────────────────────────────────────

  public getRoutes(): PilgrimageRoute[] {
    return Array.from(this.routes.values());
  }

  public getRouteBySlug(slug: string): PilgrimageRoute | undefined {
    return this.routes.get(slug);
  }

  public createRoute(data: PilgrimageRoute, user = "admin"): PilgrimageRoute {
    if (this.routes.has(data.slug)) {
      throw new Error(`Route with slug '${data.slug}' already exists.`);
    }
    this.routes.set(data.slug, data);
    this.logAudit("CREATE", "route", data.id || data.slug, data.title.en, user, `Created route ${data.title.en}`);
    return data;
  }

  public updateRoute(slug: string, data: Partial<PilgrimageRoute>, user = "admin"): PilgrimageRoute {
    const existing = this.routes.get(slug);
    if (!existing) {
      throw new Error(`Route '${slug}' not found.`);
    }
    const updated = { ...existing, ...data };
    this.routes.set(slug, updated);
    this.logAudit("UPDATE", "route", updated.id, updated.title.en, user, `Updated route ${updated.title.en}`);
    return updated;
  }

  public deleteRoute(slug: string, user = "admin"): boolean {
    const existing = this.routes.get(slug);
    if (!existing) return false;
    this.routes.delete(slug);
    this.logAudit("DELETE", "route", existing.id, existing.title.en, user, `Deleted route ${existing.title.en}`);
    return true;
  }

  // ── Sources ───────────────────────────────────────────────────────────────

  public getSources(): SourceCitation[] {
    return Array.from(this.sources.values());
  }

  public getSourceById(id: string): SourceCitation | undefined {
    return this.sources.get(id);
  }

  public createSource(data: SourceCitation, user = "admin"): SourceCitation {
    if (this.sources.has(data.id)) {
      throw new Error(`Source with ID '${data.id}' already exists.`);
    }
    this.sources.set(data.id, data);
    this.logAudit("CREATE", "source", data.id, data.title, user, `Added source citation '${data.title}'`);
    return data;
  }

  // ── Corrections ───────────────────────────────────────────────────────────

  public getCorrections(filter?: {
    status?: CorrectionStatus;
    templeId?: string;
  }): CorrectionSubmission[] {
    let result = Array.from(this.corrections.values());
    if (filter?.status) {
      result = result.filter((c) => c.status === filter.status);
    }
    if (filter?.templeId) {
      result = result.filter((c) => c.templeId === filter.templeId);
    }
    return result.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  public getCorrectionById(id: string): CorrectionSubmission | undefined {
    return this.corrections.get(id);
  }

  public submitCorrection(
    data: Omit<CorrectionSubmission, "id" | "status" | "createdAt">
  ): CorrectionSubmission {
    const id = `corr-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const submission: CorrectionSubmission = {
      ...data,
      id,
      status: "pending",
      createdAt: new Date().toISOString(),
    };
    this.corrections.set(id, submission);
    this.logAudit(
      "CREATE",
      "correction",
      id,
      submission.templeName,
      submission.submittedBy,
      `Submitted correction suggestion for ${submission.templeName} (${submission.category})`
    );
    return submission;
  }

  public updateCorrectionStatus(
    id: string,
    status: CorrectionStatus,
    notes?: string,
    user = "admin"
  ): CorrectionSubmission {
    const existing = this.corrections.get(id);
    if (!existing) {
      throw new Error(`Correction submission '${id}' not found.`);
    }
    const updated: CorrectionSubmission = {
      ...existing,
      status,
      notes: notes !== undefined ? notes : existing.notes,
      resolvedAt: status === "approved" || status === "rejected" ? new Date().toISOString() : undefined,
    };
    this.corrections.set(id, updated);

    const action: AuditAction =
      status === "approved"
        ? "APPROVE_CORRECTION"
        : status === "rejected"
        ? "REJECT_CORRECTION"
        : "UPDATE";

    this.logAudit(
      action,
      "correction",
      id,
      updated.templeName,
      user,
      `Marked correction for ${updated.templeName} as ${status}. Notes: ${notes || "None"}`
    );

    return updated;
  }

  // ── Global Search ─────────────────────────────────────────────────────────

  public globalSearch(query: string, locale: "en" | "te" = "en", limit = 10): SearchResponse {
    const q = query.trim().toLowerCase();
    if (!q) {
      return { query, total: 0, results: [] };
    }

    const results: SearchResultItem[] = [];

    // 1. Search Temples
    for (const t of this.temples.values()) {
      if (t.status !== "published") continue;
      let matched = false;
      let matchField = "name";

      if (t.name.en.toLowerCase().includes(q)) {
        matched = true;
        matchField = "English Name";
      } else if (t.name.te.toLowerCase().includes(q)) {
        matched = true;
        matchField = "Telugu Name";
      } else if (t.primaryDeity.toLowerCase().includes(q)) {
        matched = true;
        matchField = "Primary Deity";
      } else if (t.locality.en.toLowerCase().includes(q)) {
        matched = true;
        matchField = "Locality";
      } else if (t.districtName.toLowerCase().includes(q)) {
        matched = true;
        matchField = "District";
      } else if (t.tradition.toLowerCase().includes(q)) {
        matched = true;
        matchField = "Tradition";
      } else if (t.tags.some((tag) => tag.toLowerCase().includes(q))) {
        matched = true;
        matchField = "Tag / Feature";
      }

      if (matched) {
        results.push({
          id: t.id,
          type: "temple",
          slug: t.slug,
          title: t.name,
          subtitle: `${t.primaryDeity} • ${t.locality.en}, ${t.districtName}`,
          districtName: t.districtName,
          districtSlug: t.districtSlug,
          matchField,
        });
      }
    }

    // 2. Search Districts
    for (const d of this.districts.values()) {
      let matched = false;
      let matchField = "name";

      if (d.name.en.toLowerCase().includes(q)) {
        matched = true;
        matchField = "District Name (EN)";
      } else if (d.name.te.toLowerCase().includes(q)) {
        matched = true;
        matchField = "District Name (TE)";
      } else if (d.headquarters.toLowerCase().includes(q)) {
        matched = true;
        matchField = "Headquarters";
      } else if (d.geographicalRegion.toLowerCase().includes(q)) {
        matched = true;
        matchField = "Region";
      }

      if (matched) {
        results.push({
          id: d.id,
          type: "district",
          slug: d.slug,
          title: d.name,
          subtitle: `District in ${d.geographicalRegion} • ${d.templeCount} Temples Mapped`,
          region: d.geographicalRegion,
          districtSlug: d.slug,
          matchField,
        });
      }
    }

    // 3. Search Routes
    for (const r of this.routes.values()) {
      if (r.status !== "published") continue;
      let matched = false;
      let matchField = "title";

      if (r.title.en.toLowerCase().includes(q)) {
        matched = true;
        matchField = "Route Title (EN)";
      } else if (r.title.te.toLowerCase().includes(q)) {
        matched = true;
        matchField = "Route Title (TE)";
      } else if (r.theme.toLowerCase().includes(q)) {
        matched = true;
        matchField = "Theme";
      }

      if (matched) {
        results.push({
          id: r.id,
          type: "route",
          slug: r.slug,
          title: r.title,
          subtitle: `${r.theme} • ${r.estimatedDays} Days (${r.totalDistanceKm} km)`,
          matchField,
        });
      }
    }

    // Sort exact matches higher, prioritizing the selected locale
    results.sort((a, b) => {
      const aPrimary = locale === "te" ? a.title.te : a.title.en;
      const bPrimary = locale === "te" ? b.title.te : b.title.en;
      const aExact = aPrimary.toLowerCase() === q || a.title.en.toLowerCase() === q || a.title.te.toLowerCase() === q;
      const bExact = bPrimary.toLowerCase() === q || b.title.en.toLowerCase() === q || b.title.te.toLowerCase() === q;
      if (aExact && !bExact) return -1;
      if (!aExact && bExact) return 1;
      return 0;
    });

    const paginated = results.slice(0, limit);

    return {
      query,
      total: results.length,
      results: paginated,
    };
  }

  // ── State Info ────────────────────────────────────────────────────────────

  public getState(stateSlug: string): StateInfo | undefined {
    if (stateSlug !== "andhra-pradesh" && stateSlug !== "ap") {
      return undefined;
    }
    const publishedCount = Array.from(this.temples.values()).filter(
      (t) => t.status === "published"
    ).length;

    return {
      id: "state-andhra-pradesh",
      code: "AP",
      slug: "andhra-pradesh",
      name: {
        en: "Andhra Pradesh",
        te: "ఆంధ్ర ప్రదేశ్",
      },
      capital: "Amaravati",
      districtCount: this.districts.size,
      publishedTempleCount: publishedCount,
      geographicalRegions: ["Coastal Andhra", "Rayalaseema", "Uttarandhra"],
      majorRivers: [
        "Godavari",
        "Krishna",
        "Penna",
        "Tungabhadra",
        "Vamsadhara",
        "Nagavali",
        "Swarnamukhi",
        "Kundu",
      ],
      summary:
        "Andhra Pradesh, the sacred gateway to Dakshinapatha, is bounded by the Bay of Bengal and the Eastern Ghats. It represents one of Bharat's most vital cradles of temple architecture, epigraphy, and living devotion.",
      summaryTe:
        "దక్షిణాపథ పవిత్ర ప్రవేశద్వారం ఆంధ్రప్రదేశ్; సప్త నదుల పరీవాహక ప్రాంతంలో ద్వాదశ జ్యోతిర్లింగం, పంచారామాలు, నవ నారసింహ క్షేత్రాలు మరియు తిరుమల వైకుంఠ ధామంతో విలసిల్లే పుణ్యభూమి.",
    };
  }

  // ── Audit Logs ────────────────────────────────────────────────────────────

  public getAuditLogs(filter?: {
    entityType?: AuditEntityType;
    entityId?: string;
    limit?: number;
  }): AuditLog[] {
    let result = [...this.auditLogs];
    if (filter?.entityType) {
      result = result.filter((a) => a.entityType === filter.entityType);
    }
    if (filter?.entityId) {
      result = result.filter((a) => a.entityId === filter.entityId);
    }
    result.sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
    return result.slice(0, filter?.limit || 100);
  }

  public logAudit(
    action: AuditAction,
    entityType: AuditEntityType,
    entityId: string,
    entityName: string,
    user: string,
    details: string,
    changes?: Record<string, { old: unknown; new: unknown }>
  ): AuditLog {
    const log: AuditLog = {
      id: `audit-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date().toISOString(),
      action,
      entityType,
      entityId,
      entityName,
      user,
      details,
      changes,
    };
    this.auditLogs.unshift(log);
    return log;
  }

  // ── Media ─────────────────────────────────────────────────────────────────

  public getMedia(filter?: {
    templeId?: string;
    districtSlug?: string;
    type?: MediaType;
  }): MediaItem[] {
    let result = Array.from(this.media.values());
    if (filter?.templeId) {
      result = result.filter((m) => m.templeId === filter.templeId);
    }
    if (filter?.districtSlug) {
      result = result.filter((m) => m.districtSlug === filter.districtSlug);
    }
    if (filter?.type) {
      result = result.filter((m) => m.type === filter.type);
    }
    return result.sort(
      (a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
    );
  }

  public createMedia(data: MediaItem, user = "admin"): MediaItem {
    const id = data.id || `media-${Date.now()}`;
    const item = { ...data, id, uploadedAt: data.uploadedAt || new Date().toISOString() };
    this.media.set(id, item);
    this.logAudit("CREATE", "media", id, item.title, user, `Uploaded media asset '${item.title}'`);
    return item;
  }

  public deleteMedia(id: string, user = "admin"): boolean {
    const existing = this.media.get(id);
    if (!existing) return false;
    this.media.delete(id);
    this.logAudit("DELETE", "media", id, existing.title, user, `Deleted media asset '${existing.title}'`);
    return true;
  }
}

// Global Singleton Store Instance
const globalForStore = globalThis as unknown as { storeInstance?: DataStore };
export const dataStore = globalForStore.storeInstance ?? new DataStore();
if (process.env.NODE_ENV !== "production") {
  globalForStore.storeInstance = dataStore;
}

export default dataStore;
