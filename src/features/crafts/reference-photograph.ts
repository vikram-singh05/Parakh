export type ReferencePhotograph = {
  src: string;
  loupeSrc: string;
  width: number;
  height: number;
  alt: string;
  title: string;
  detail: string;
  creator: string;
  licence: string;
  licenceUrl: string;
  sourceUrl: string;
  sourceLabel: string;
  modifications: string;
};

export const landingPhotograph: ReferencePhotograph = {
  src: "/images/banarasi-detail.webp",
  loupeSrc: "/images/banarasi-loupe.webp",
  width: 1600,
  height: 1200,
  alt: "Close detail of a purple Banarasi brocade sari, with gold supplementary-weft paisley motifs and a repeating bird border.",
  title: "Purple Banarasi brocade",
  detail:
    "Gold zari paisley, vine and bird motifs on a purple silk ground. The photograph is a detail of a sari, not a verified specimen in the corpus.",
  creator: "Anilbhardwajnoida",
  licence: "CC BY-SA 3.0",
  licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
  sourceUrl: "https://commons.wikimedia.org/wiki/File:Konia,_brocade_sari.jpg",
  sourceLabel: "Konia, brocade sari on Wikimedia Commons",
  modifications: "Cropped and re-encoded to WebP.",
};
