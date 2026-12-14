import { queueCorrection } from "@/lib/repositories/correction-queue";
import { browsePlaces, districtRows, findPlace, stateRows, type PlaceFilters } from "@/lib/repositories/public-place";
import type { TempleFilterParams } from "@/lib/repositories/temple-repository";
import type { Filters, Locale, TempleSummary } from "@/lib/domain/schemas";
import type { PlaceSummary } from "@/lib/domain/place";

function legacySummary(place:PlaceSummary) {
  return {
    ...(place.distanceKm !== undefined ? {distanceKm:place.distanceKm} : {}),
    id:place.id,slug:place.slug,name:{primary:place.name,local:null},stateSlug:place.stateSlug,
    district:{id:null,slug:place.districtSlug ?? "",name:place.districtSlug ?? "",localName:null},
    locality:"",tradition:place.tradition ?? "",settings:place.setting?[place.setting]:[],
    location:{latitude:place.latitude,longitude:place.longitude,accuracy:place.accuracy},
    thumbnail:null,scheduleStatus:"unknown",sourceStatus:place.hasDossier?"reviewed":"unknown",
    attribution:place.attribution,saved:false,canonicalUrl:"/temples/"+encodeURIComponent(place.slug),
  };
}

export interface PublicTempleQueryParams extends TempleFilterParams {
  hasDossier?: boolean;
  stateSlug?: string;
  district?: string;
}

export interface PublicTempleListResult {
  items: Array<TempleSummary | ReturnType<typeof legacySummary>>;
  hasMore: boolean;
  nextCursor: string | null;
  total?: number;
}

export interface PublicSearchResult {
  query: string;
  results: Array<{
    id: string;
    kind: "temple" | "district";
    slug: string;
    title: string;
    titleTe?: string;
    subtitle: string;
    districtSlug: string;
    districtName?: string;
    evidenceTier?: string;
    rankScore?: number;
  }>;
  nextCursor: string | null;
}

export interface PublicRouteSummary {
  id: string;
  slug: string;
  title: { en: string; te: string | null };
  summary: { en: string; te: string | null };
  theme: string;
  geographicSpan: string;
  suggestedDuration: string | null;
  transportCaveat: string | null;
  isIllustrativeLine: boolean;
  stopCount: number;
  sourceStatusLabel: string;
}

export interface PublicRouteDetail {
  id: string;
  slug: string;
  title: { en: string; te: string | null };
  summary: { en: string; te: string | null };
  theme: string;
  geographicSpan: string;
  suggestedDuration: string | null;
  transportCaveat: string | null;
  isIllustrativeLine: boolean;
  stops: Array<{
    id: string;
    stopOrder: number;
    templeId: string;
    templeSlug: string;
    name: { primary: string; local: string | null };
    location: { latitude: number; longitude: number };
    note?: { en: string | null; te: string | null };
  }>;
}

export interface PublicCorrectionInput {
  templeId?: string;
  templeSlug?: string;
  templeName: string;
  submittedBy: string;
  email: string;  category: string;
  proposedChanges: string;
  sourceReferences?: string;
  consentGiven?: boolean;
}

export class PublicCatalogService {
  async listStates() {
    return (await stateRows()).map(row=>({
      id:row.id,code:row.code,slug:row.slug,name:{en:row.name_en,te:row.name_te},
      countryCode:"IN" as const,districtCount:row.districts,publishedTempleCount:row.places,
      status:"active" as const,
    }));
  }

  async getState(slug="all") {
    const states=await this.listStates();
    if (slug==="all" || slug==="pan-india") return {
      id:"pan-india",slug:"all",code:"IN",countryCode:"IN",name:{en:"All India",te:"అఖిల భారత"},
      districtCount:states.reduce((count,row)=>count+row.districtCount,0),
      publishedTempleCount:states.reduce((count,row)=>count+row.publishedTempleCount,0),status:"active",
    };
    return states.find(row=>row.slug===slug || row.id===slug || row.code===slug) ?? null;
  }

  async getStateBySlug(slug:string) { return this.getState(slug); }
  async getStateWithCounts(slug:string) { return this.getState(slug); }

  async listDistricts(state:string,filters?:Filters,_options?:{includeGeometry?:boolean;locale?:Locale}) {
    return (await districtRows(state,filters)).map(row=>({
      id:row.id,stateId:row.state_id,stateSlug:row.state_slug,code:row.code,slug:row.slug,name:{en:row.name_en,te:row.name_te},
      centroid:{latitude:row.centroid_lat,longitude:row.centroid_lng},
      templeCount:row.places,hasMatch:row.places>0,
    }));
  }

  async getDistrict(state:string,slug:string) {
    const district=(await this.listDistricts(state)).find(row=>row.slug===slug || row.id===slug);
    return district ? {...district,publishedTempleCount:district.templeCount} : null;
  }

  async getPlace(slug:string,state?:string,acceptId=false) {
    const place=await findPlace(slug,state,acceptId);
    const visit=place?.dossier?.visit;
    if (place?.dossier && visit && (Date.parse(visit.expires_at)<=Date.now() || Date.parse(visit.verified_at)>Date.now())) {
      delete place.dossier.visit;
    }
    return place;
  }

  async listPlaces(params:PlaceFilters) {
    return browsePlaces(params);
  }

  async listTemples(state="all",params:PublicTempleQueryParams={}):Promise<PublicTempleListResult> {
    const offset=params.cursor && /^\d{1,9}$/.test(params.cursor)?Number(params.cursor):0;
    const result=await browsePlaces({...params,stateSlug:state,offset});
    return {...result,items:result.items.map(legacySummary)};
  }

  async getTemple(state:string,slug:string,_locale:Locale="en") {
    const place=await this.getPlace(slug,state,true);
    if (!place) return null;
    return {...legacySummary(place),dossier:place.dossier,claims:place.dossier?.claims ?? []};
  }

  async search(query:string,_locale:Locale,options:{limit?:number;stateSlug?:string;cursor?:string}={}):Promise<PublicSearchResult> {
    const result=await browsePlaces({
      search:query.trim(),stateSlug:options.stateSlug,limit:options.limit,
      offset:options.cursor && /^\d{1,9}$/.test(options.cursor)?Number(options.cursor):0,
    });
    return {query,results:result.items.map(place=>({
      id:place.id,kind:"temple",title:place.name,slug:place.slug,
      districtSlug:place.districtSlug ?? "",subtitle:[place.districtSlug,place.stateSlug].filter(Boolean).join(", "),
    })),nextCursor:result.nextCursor};
  }

  // No route snapshots have been published to the restricted read model.
  async listRoutes(_state:string):Promise<PublicRouteSummary[]> {return [];}
  async getRoute(_state:string,_slug:string):Promise<PublicRouteDetail|null> {return null;}

  async getSavedTemples(ids:string[]) {
    const results=[];
    for (let index=0;index<ids.length;index+=100) {
      const page=await browsePlaces({ids:ids.slice(index,index+100),limit:100});
      results.push(...page.items.map(place=>({...legacySummary(place),saved:true})));
    }
    return results;
  }

  /**
   * Submit a public correction suggestion into PostgreSQL
   */
  async submitCorrection(input: PublicCorrectionInput): Promise<{ id: string; status: string }> {
    return queueCorrection(input);
  }
}

export const publicCatalogService = new PublicCatalogService();
