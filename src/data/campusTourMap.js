// ==========================================================
// CampusMate AI — Campus Building ID ↔ Official 360° Tour Mapping
// Uses ONLY the verified official LNCT virtual tour URL already in MapPage.jsx.
// Zero scraped content, zero invented panorama deep links.
// When LNCT provides building-specific panorama URLs, replace individual `url` entries below.
// ==========================================================

export const OFFICIAL_LNCT_TOUR_URL = "https://tour.lnct.ac.in/LNCT/";

export const CAMPUS_360_TOUR_MAP = {
  central_library: {
    url: OFFICIAL_LNCT_TOUR_URL,
    label: "Central Library — Official 360° Campus Tour",
    scope: "official-campus-tour",
    note: "Opens the official LNCT virtual tour. Select the Library scene inside the tour viewer.",
  },
  admin_office: {
    url: OFFICIAL_LNCT_TOUR_URL,
    label: "Administration Block — Official 360° Campus Tour",
    scope: "official-campus-tour",
    note: "Opens the official LNCT virtual tour. Select the Administration / Lakshmi Narayan Block scene inside the viewer.",
  },
  main_block: {
    url: OFFICIAL_LNCT_TOUR_URL,
    label: "Main Block — Official 360° Campus Tour",
    scope: "official-campus-tour",
    note: "Opens the official LNCT virtual tour. Select the Main Block scene inside the viewer.",
  },
  academic_a: {
    url: OFFICIAL_LNCT_TOUR_URL,
    label: "Charles Babbage Block — Official 360° Campus Tour",
    scope: "official-campus-tour",
    note: "Opens the official LNCT virtual tour. Select the Academic Block scene inside the viewer.",
  },
  lnct_new_building_1: {
    url: OFFICIAL_LNCT_TOUR_URL,
    label: "LNCT Excellence Building — Official 360° Campus Tour",
    scope: "official-campus-tour",
    note: "Opens the official LNCT virtual tour.",
  },
  ms_swaminathan_block: {
    url: OFFICIAL_LNCT_TOUR_URL,
    label: "M.S. Swaminathan Block — Official 360° Campus Tour",
    scope: "official-campus-tour",
    note: "Opens the official LNCT virtual tour.",
  },
  ramnath_guha_block: {
    url: OFFICIAL_LNCT_TOUR_URL,
    label: "Ramnath Guha Block — Official 360° Campus Tour",
    scope: "official-campus-tour",
    note: "Opens the official LNCT virtual tour.",
  },
  jc_bose_block: {
    url: OFFICIAL_LNCT_TOUR_URL,
    label: "J.C. Bose Block — Official 360° Campus Tour",
    scope: "official-campus-tour",
    note: "Opens the official LNCT virtual tour.",
  },
  aryabhatta_auditorium: {
    url: OFFICIAL_LNCT_TOUR_URL,
    label: "Aryabhatta Auditorium — Official 360° Campus Tour",
    scope: "official-campus-tour",
    note: "Opens the official LNCT virtual tour.",
  },
  main_block_canteen: {
    url: OFFICIAL_LNCT_TOUR_URL,
    label: "Main Block Canteen — Official 360° Campus Tour",
    scope: "official-campus-tour",
    note: "Opens the official LNCT virtual tour.",
  },
  cafe_9: {
    url: OFFICIAL_LNCT_TOUR_URL,
    label: "Cafe 9 — Official 360° Campus Tour",
    scope: "official-campus-tour",
    note: "Opens the official LNCT virtual tour.",
  },
  tripuri_hostel: {
    url: OFFICIAL_LNCT_TOUR_URL,
    label: "Tripuri Hostel — Official 360° Campus Tour",
    scope: "official-campus-tour",
    note: "Opens the official LNCT virtual tour.",
  },
  main_gate: {
    url: OFFICIAL_LNCT_TOUR_URL,
    label: "Main Gate Entrance — Official 360° Campus Tour",
    scope: "official-campus-tour",
    note: "Opens the official LNCT virtual tour.",
  },
  bus_stand: {
    url: OFFICIAL_LNCT_TOUR_URL,
    label: "Campus Bus Stand — Official 360° Campus Tour",
    scope: "official-campus-tour",
    note: "Opens the official LNCT virtual tour.",
  },
};

export function get360TourInfo(locationId, fallbackName = "LNCT University Campus") {
  if (locationId && CAMPUS_360_TOUR_MAP[locationId]) {
    return CAMPUS_360_TOUR_MAP[locationId];
  }
  return {
    url: OFFICIAL_LNCT_TOUR_URL,
    label: `${fallbackName} — Official 360° Campus Tour`,
    scope: "official-campus-tour",
    note: "Opens the official LNCT University virtual tour. Individual building panorama deep-links are not yet published separately.",
  };
}
