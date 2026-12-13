import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { GET as detail } from "@/app/api/v1/places/[slug]/route";
import { GET as list } from "@/app/api/v1/places/route";
import { GET as tile } from "@/app/api/v1/tiles/[z]/[x]/[y]/route";
import { GET as version } from "@/app/api/v1/catalog-version/route";
import { checkOpenApi } from "@/lib/contracts/check-openapi";
import { placeListSchema,placeResponseSchema,catalogVersionSchema } from "@/lib/domain/place";
import { getDb, closeDb, sql } from "@/lib/db";
import { closePublicDb } from "@/lib/db/public";

test("OpenAPI catalog responses match the domain schemas",async()=>{
  assert.equal(await checkOpenApi(),true);
});

test("catalog validates pagination and tile coordinates before querying",async()=>{
  const response=await list(new Request("http://localhost/api/v1/places?limit=101"));
  assert.equal(response.status,400);
  const invalid=await tile(new Request("http://localhost/api/v1/tiles/1/2/0"),{params:Promise.resolve({z:"1",x:"2",y:"0"})});
  assert.equal(invalid.status,400);
});

test("real place handlers expose only attributed pins, aggregate tiles and revalidate",{
  skip:!process.env.DATABASE_URL,
},async t=>{
  const url=new URL(process.env.DATABASE_URL!);
  assert.ok(["localhost","127.0.0.1","[::1]"].includes(url.hostname) && url.pathname.endsWith("_test"));
  const key="contract-"+randomUUID();
  const db=getDb();
  t.after(async()=>{
    await sql`UPDATE places SET status='withdrawn' WHERE state_slug=${key}`.execute(db);
    await closePublicDb();
    await closeDb();
  });
  await sql`INSERT INTO places(slug,primary_name,state_slug,geom,source_name,source_url,source_license)
    SELECT ${key}::text||i, 'Test place '||i, ${key}, ST_SetSRID(ST_Point(78+i*0.00001,15),4326),
      'Contract fixture','https://example.org/fixture','CC0' FROM generate_series(1,101) AS i`.execute(db);
  const request=(path:string)=>new Request("http://localhost/api/v1/"+path,{headers:{"x-request-id":key}});
  const catalog=catalogVersionSchema.parse(await (await version(request("catalog-version"))).json());
  const first=placeListSchema.parse(await (await list(request("places?state="+key+"&limit=100"))).json());
  assert.equal(first.items.length,100);
  assert.equal(first.hasMore,true);
  const second=placeListSchema.parse(await (await list(request("places?state="+key+"&cursor="+first.nextCursor))).json());
  assert.equal(second.items.length,1);
  const slug=second.items[0].slug;
  const result=await detail(request("places/"+slug),{params:Promise.resolve({slug})});
  assert.equal(result.headers.get("x-request-id"),key);
  const place=placeResponseSchema.parse(await result.json()).data;
  assert.equal(place.dossier,null);
  assert.equal(place.slug,slug);
  assert.equal(place.attribution.license,"CC0");
  for (const [z,x,y,expected] of [["0","0","0","point_count"],["8","183","117",slug]]) {
    const req=request("tiles/"+[z,x,y].join("/")+"?state="+key+"&v="+catalog.data.version);
    const params=Promise.resolve({z,x,y});
    const response=await tile(req,{params});
    assert.equal(response.status,200);
    assert.ok(Buffer.from(await response.arrayBuffer()).includes(Buffer.from(expected)));
    req.headers.set("if-none-match",response.headers.get("etag")!);
    assert.equal((await tile(req,{params})).status,304);
  }
});
