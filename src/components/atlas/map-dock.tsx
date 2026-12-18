"use client";

import { Map, Landmark, Layers } from "lucide-react";
import { mapPalette } from "@/lib/design/tokens";
import { TeluguText } from "@/components/ui/telugu-text";

interface MapDockProps {
  districtCount: number;
  templeCount: number;
  locale: "en" | "te";
  stateName: string;
  stateNameTe: string | null;
  /** District shading is only drawn where district polygons exist (Andhra Pradesh today). */
  showChoropleth?: boolean;
}

const CHORO_COLORS = mapPalette.choropleth;

export function MapDock({
  districtCount,
  templeCount,
  locale,
  showChoropleth = false,
}: MapDockProps) {
  return (
    <div className="map-dock">
      <div className="summary">
        <div className="summary-item">
          <Map size={17} />
          <span>
            <strong>{districtCount.toLocaleString()}</strong>{" "}
            {locale === "en" ? "districts" : <TeluguText>జిల్లాలు</TeluguText>}
          </span>
        </div>
        <div className="summary-item">
          <Landmark size={17} />
          <span>
            <strong>{templeCount.toLocaleString()}</strong>{" "}
            {locale === "en" ? "mapped temples" : <TeluguText>మ్యాప్ చేయబడిన ఆలయాలు</TeluguText>}
          </span>
        </div>
      </div>

      {showChoropleth && (
        <div className="map-alt">
          <span className="map-alt-text">
            <strong>
              {locale === "en" ? (
                "Mapped in Bharat Kshetra"
              ) : (
                <TeluguText>భారత క్షేత్ర లో మ్యాప్ చేయబడినవి</TeluguText>
              )}
            </strong>{" "}
            —{" "}
            {locale === "en" ? (
              "darker districts show more published temple records. Not a census of all temples."
            ) : (
              <TeluguText>
                ముదురు రంగు జిల్లాల్లో మరిన్ని ప్రచురిత ఆలయాలు ఉన్నాయి. ఇది అన్ని ఆలయాల సమగ్ర జాబితా కాదు.
              </TeluguText>
            )}
          </span>
          <span className="map-alt-compact" aria-hidden="true">
            <strong>{locale === "en" ? "More mapped" : <TeluguText>మరిన్ని మ్యాప్</TeluguText>}</strong>
          </span>
          <button
            type="button"
            className="map-alt-info"
            lang={locale === "te" ? "te" : undefined}
            aria-label={
              locale === "en"
                ? "What does shading mean? Darker districts show more published temple records. Not a census of all temples."
                : "షేడింగ్ అర్థం ఏమిటి? ముదురు జిల్లాల్లో మరిన్ని ప్రచురిత ఆలయాలు ఉన్నాయి."
            }
            title={
              locale === "en"
                ? "Darker districts show more published temple records. Not a census of all temples."
                : "ముదురు రంగు జిల్లాల్లో మరిన్ని ప్రచురిత ఆలయాలు ఉన్నాయి. ఇది అన్ని ఆలయాల సమగ్ర జాబితా కాదు."
            }
          >
            ⓘ
          </button>
        </div>
      )}

      <div className="legend">
        {showChoropleth && (
          <>
            <small>
              <Layers size={15} />{" "}
              {locale === "en" ? (
                "Mapped records per district"
              ) : (
                <TeluguText>జిల్లాకు మ్యాప్ చేయబడిన రికార్డులు</TeluguText>
              )}
            </small>
            <div className="legend-scale">
              {CHORO_COLORS.map((color) => (
                <i key={color} style={{ background: color }} />
              ))}
            </div>
            <div className="legend-labels">
              {locale === "en" ? <span>Fewer</span> : <TeluguText>తక్కువ</TeluguText>}
              {locale === "en" ? <span>More</span> : <TeluguText>ఎక్కువ</TeluguText>}
            </div>
          </>
        )}
        <small
          className="legend-accuracy"
          lang={locale === "te" ? "te" : undefined}
          title={
            locale === "en"
              ? "Hollow pins are indicative placements pending field verification."
              : "బోలు గుర్తులు క్షేత్ర ధృవీకరణలో ఉన్న సూచనాత్మక స్థానాలు."
          }
        >
          <i
            aria-hidden="true"
            style={{
              display: "inline-block",
              width: 10,
              height: 10,
              borderRadius: "50%",
              border: `1.5px solid ${mapPalette.pinApproximateStroke}`,
              background: mapPalette.pinApproximate,
              marginRight: 4,
              verticalAlign: -1,
            }}
          />
          {locale === "en" ? (
            "Hollow pin = location to verify"
          ) : (
            <TeluguText>బోలు గుర్తు = ధృవీకరించాల్సిన స్థానం</TeluguText>
          )}
        </small>
      </div>
    </div>
  );
}