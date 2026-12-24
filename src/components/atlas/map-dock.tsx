"use client";

import { Map, Landmark, Layers } from "lucide-react";
import { mapPalette } from "@/lib/design/tokens";
import { TeluguText } from "@/components/ui/telugu-text";
import styles from "./atlas-overlays.module.css";

interface MapDockProps {
  districtCount: number;
  templeCount: number;
  templeCountHasMore?: boolean;
  filtered?: boolean;
  locale: "en" | "te";
  stateName: string;
  stateNameTe: string | null;
  /** District shading is only drawn where district polygons exist (Andhra Pradesh today). */
  showChoropleth?: boolean;
  /** When stacked inside the desktop bottom container beside the explore panel. */
  desktopStacked?: boolean;
}

const CHORO_COLORS = mapPalette.choropleth;

export function MapDock({
  districtCount,
  templeCount,
  templeCountHasMore = false,
  filtered = false,
  locale,
  showChoropleth = false,
  desktopStacked = false,
}: MapDockProps) {
  const te = locale === "te";

  return (
    <div
      className={`${styles.mapDock}${desktopStacked ? ` ${styles.mapDockStacked}` : ""}`}
    >
      <div
        className={`${styles.summary}${showChoropleth ? ` ${styles.summaryWithDivider}` : ""}`}
      >
        <div className={styles.summaryItem}>
          <Map size={17} />
          <span>
            <strong>{districtCount.toLocaleString()}</strong>{" "}
            {te ? (
              <TeluguText>జిల్లాలు</TeluguText>
            ) : districtCount === 1 ? (
              "district"
            ) : (
              "districts"
            )}
          </span>
        </div>
        <div className={styles.summaryItem}>
          <Landmark size={17} />
          <span>
            <strong>
              {templeCount.toLocaleString()}
              {templeCountHasMore ? "+" : ""}
            </strong>{" "}
            {filtered ? (
              te ? (
                <TeluguText>సరిపోలే ఆలయాలు</TeluguText>
              ) : templeCount === 1 && !templeCountHasMore ? (
                "matching temple"
              ) : (
                "matching temples"
              )
            ) : te ? (
              <TeluguText>మ్యాప్ చేయబడిన ఆలయాలు</TeluguText>
            ) : (
              "mapped temples"
            )}
          </span>
        </div>
      </div>

      {showChoropleth && (
        <div className={styles.mapAlt}>
          <span lang={te ? "te" : undefined} className={styles.mapAltText}>
            <strong>
              {te
                ? "భారత క్షేత్ర లో మ్యాప్ చేయబడినవి"
                : "Mapped in Bharat Kshetra"}
            </strong>{" "}
            —{" "}
            {te
              ? "ముదురు రంగు జిల్లాల్లో మరిన్ని ప్రచురిత ఆలయాలు ఉన్నాయి. ఇది అన్ని ఆలయాల సమగ్ర జాబితా కాదు."
              : "darker districts show more published temple records. Not a census of all temples."}
          </span>
          <span
            lang={te ? "te" : undefined}
            className={styles.mapAltCompact}
            aria-hidden="true"
          >
            <strong>{te ? "మరిన్ని మ్యాప్" : "More mapped"}</strong>
          </span>
          <button
            type="button"
            lang={te ? "te" : undefined}
            className={styles.mapAltInfo}
            aria-label={
              te
                ? "షేడింగ్ అర్థం ఏమిటి? ముదురు జిల్లాల్లో మరిన్ని ప్రచురిత ఆలయాలు ఉన్నాయి."
                : "What does shading mean? Darker districts show more published temple records. Not a census of all temples."
            }
            title={
              te
                ? "ముదురు రంగు జిల్లాల్లో మరిన్ని ప్రచురిత ఆలయాలు ఉన్నాయి. ఇది అన్ని ఆలయాల సమగ్ర జాబితా కాదు."
                : "Darker districts show more published temple records. Not a census of all temples."
            }
          >
            ⓘ
          </button>
        </div>
      )}

      <div className={styles.legend}>
        {showChoropleth && (
          <>
            <small lang={te ? "te" : undefined}>
              <Layers size={15} />{" "}
              {te
                ? "జిల్లాకు మ్యాప్ చేయబడిన రికార్డులు"
                : "Mapped records per district"}
            </small>
            <div className={styles.legendScale}>
              {CHORO_COLORS.map((color) => (
                <i key={color} style={{ background: color }} />
              ))}
            </div>
            <div className={styles.legendLabels}>
              <span lang={te ? "te" : undefined}>
                {te ? "తక్కువ" : "Fewer"}
              </span>
              <span lang={te ? "te" : undefined}>{te ? "ఎక్కువ" : "More"}</span>
            </div>
          </>
        )}
        <small
          lang={te ? "te" : undefined}
          title={
            te
              ? "బోలు గుర్తులు క్షేత్ర ధృవీకరణలో ఉన్న సూచనాత్మక స్థానాలు."
              : "Hollow dots are indicative placements pending field verification."
          }
        >
          <i aria-hidden="true" className={styles.legendHollowPin} />
          {te
            ? "బోలు గుర్తు = ధృవీకరించాల్సిన స్థానం"
            : "Hollow dot = location to verify"}
        </small>
      </div>
    </div>
  );
}
