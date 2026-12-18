"use client";

import { Map, Landmark, Layers } from "lucide-react";
import { mapPalette } from "@/lib/design/tokens";
import styles from "./atlas-overlays.module.css";

interface MapDockProps {
  districtCount: number;
  templeCount: number;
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
  locale,
  showChoropleth = false,
  desktopStacked = false,
}: MapDockProps) {
  return (
    <div className={`${styles.mapDock}${desktopStacked ? ` ${styles.mapDockStacked}` : ""}`}>
      <div className={styles.summary}>
        <div className={styles.summaryItem}>
          <Map size={17} />
          <span>
            <strong>{districtCount.toLocaleString()}</strong>{" "}
            {locale === "en" ? "districts" : "జిల్లాలు"}
          </span>
        </div>
        <div className={styles.summaryItem}>
          <Landmark size={17} />
          <span>
            <strong>{templeCount.toLocaleString()}</strong>{" "}
            {locale === "en" ? "mapped temples" : "మ్యాప్ చేయబడిన ఆలయాలు"}
          </span>
        </div>
      </div>

      {showChoropleth && (
        <div className={styles.mapAlt}>
          <span className={styles.mapAltText}>
            <strong>
              {locale === "en" ? "Mapped in Bharat Kshetra" : "భారత క్షేత్ర లో మ్యాప్ చేయబడినవి"}
            </strong>{" "}
            —{" "}
            {locale === "en"
              ? "darker districts show more published temple records. Not a census of all temples."
              : "ముదురు రంగు జిల్లాల్లో మరిన్ని ప్రచురిత ఆలయాలు ఉన్నాయి. ఇది అన్ని ఆలయాల సమగ్ర జాబితా కాదు."}
          </span>
          <span className={styles.mapAltCompact} aria-hidden="true">
            <strong>{locale === "en" ? "More mapped" : "మరిన్ని మ్యాప్"}</strong>
          </span>
          <button
            type="button"
            className={styles.mapAltInfo}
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

      <div className={styles.legend}>
        {showChoropleth && (
          <>
            <small>
              <Layers size={15} />{" "}
              {locale === "en"
                ? "Mapped records per district"
                : "జిల్లాకు మ్యాప్ చేయబడిన రికార్డులు"}
            </small>
            <div className={styles.legendScale}>
              {CHORO_COLORS.map((color) => (
                <i key={color} style={{ background: color }} />
              ))}
            </div>
            <div className={styles.legendLabels}>
              <span>{locale === "en" ? "Fewer" : "తక్కువ"}</span>
              <span>{locale === "en" ? "More" : "ఎక్కువ"}</span>
            </div>
          </>
        )}
        <small
          title={
            locale === "en"
              ? "Hollow pins are indicative placements pending field verification."
              : "బోలు గుర్తులు క్షేత్ర ధృవీకరణలో ఉన్న సూచనాత్మక స్థానాలు."
          }
        >
          <i aria-hidden="true" className={styles.legendHollowPin} />
          {locale === "en" ? "Hollow pin = location to verify" : "బోలు గుర్తు = ధృవీకరించాల్సిన స్థానం"}
        </small>
      </div>
    </div>
  );
}