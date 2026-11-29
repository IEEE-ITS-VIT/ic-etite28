export type IdCardFieldFont =
  | "Helvetica"
  | "Helvetica-Bold"
  | "Times-Roman"
  | "Times-Bold"
  | "Courier";

export type IdCardFieldKey =
  | "photo"
  | "name"
  | "category"
  | "affiliation"
  | "department"
  | "badge_number"
  | "barcode"
  | "events"
  | "custom";

export interface IdCardLayoutField {
  id: string;
  key: IdCardFieldKey;
  label: string;
  x: number; // 0 to 1 normalized coordinate from left
  y: number; // 0 to 1 normalized coordinate from top
  font: IdCardFieldFont;
  fontSize: number;
  color: string;
  align: "left" | "center" | "right";
  width?: number; // 0 to 1 normalized width
  height?: number; // 0 to 1 normalized height (for photo/barcode)
  customText?: string;
  visible?: boolean;
}

export interface IdCardLayout {
  fields: IdCardLayoutField[];
}

export interface IdCardTemplateRow {
  id: string;
  file_b64: string | null;
  preview_b64: string | null;
  mime: string;
  width: number;
  height: number;
  layout: string; // JSON string of IdCardLayout
  updated_at: string;
}

export interface DelegateBadgeData {
  id: string;
  userId: string;
  name: string;
  email: string;
  phone?: string | null;
  category: string;
  affiliation: string;
  department?: string | null;
  designation?: string | null;
  country: string;
  badgeNumber: string;
  photoUrl?: string | null;
  photoB64?: string | null;
  registeredEvents: {
    id: "icetite" | "bolt" | "technext";
    name: string;
    tag: string;
  }[];
}

export const ID_CARD_FIELD_DEFINITIONS: {
  key: IdCardFieldKey;
  label: string;
  defaultFont: IdCardFieldFont;
  defaultFontSize: number;
  defaultColor: string;
  defaultAlign: "left" | "center" | "right";
  defaultWidth?: number;
  defaultHeight?: number;
}[] = [
  {
    key: "photo",
    label: "Attendee Photo",
    defaultFont: "Helvetica",
    defaultFontSize: 10,
    defaultColor: "#0f172a",
    defaultAlign: "center",
    defaultWidth: 0.38,
    defaultHeight: 0.28,
  },
  {
    key: "name",
    label: "Attendee Name",
    defaultFont: "Helvetica-Bold",
    defaultFontSize: 16,
    defaultColor: "#002147",
    defaultAlign: "center",
    defaultWidth: 0.9,
  },
  {
    key: "category",
    label: "Delegate Role / Category",
    defaultFont: "Helvetica-Bold",
    defaultFontSize: 11,
    defaultColor: "#b45309",
    defaultAlign: "center",
    defaultWidth: 0.85,
  },
  {
    key: "affiliation",
    label: "Institution / Organization",
    defaultFont: "Helvetica",
    defaultFontSize: 10,
    defaultColor: "#334155",
    defaultAlign: "center",
    defaultWidth: 0.88,
  },
  {
    key: "department",
    label: "Department / School",
    defaultFont: "Helvetica",
    defaultFontSize: 9,
    defaultColor: "#64748b",
    defaultAlign: "center",
    defaultWidth: 0.85,
  },
  {
    key: "events",
    label: "Registered Events (1-3 Badges)",
    defaultFont: "Helvetica-Bold",
    defaultFontSize: 9,
    defaultColor: "#0369a1",
    defaultAlign: "center",
    defaultWidth: 0.9,
  },
  {
    key: "badge_number",
    label: "Badge / Unique ID Number",
    defaultFont: "Courier",
    defaultFontSize: 11,
    defaultColor: "#0f172a",
    defaultAlign: "center",
    defaultWidth: 0.8,
  },
  {
    key: "barcode",
    label: "Scannable Barcode",
    defaultFont: "Courier",
    defaultFontSize: 8,
    defaultColor: "#000000",
    defaultAlign: "center",
    defaultWidth: 0.75,
    defaultHeight: 0.12,
  },
  {
    key: "custom",
    label: "Custom Text / Header",
    defaultFont: "Helvetica-Bold",
    defaultFontSize: 10,
    defaultColor: "#002147",
    defaultAlign: "center",
    defaultWidth: 0.8,
  },
];

export const DEFAULT_ID_CARD_LAYOUT: IdCardLayout = {
  fields: [
    {
      id: "f_custom_hdr",
      key: "custom",
      label: "Conference Header",
      x: 0.5,
      y: 0.08,
      font: "Helvetica-Bold",
      fontSize: 13,
      color: "#002147",
      align: "center",
      width: 0.9,
      customText: "ic-ETITE'28 · VIT VELLORE",
    },
    {
      id: "f_photo",
      key: "photo",
      label: "Attendee Photo",
      x: 0.5,
      y: 0.26,
      font: "Helvetica",
      fontSize: 10,
      color: "#0f172a",
      align: "center",
      width: 0.42,
      height: 0.28,
    },
    {
      id: "f_name",
      key: "name",
      label: "Attendee Name",
      x: 0.5,
      y: 0.46,
      font: "Helvetica-Bold",
      fontSize: 17,
      color: "#002147",
      align: "center",
      width: 0.92,
    },
    {
      id: "f_category",
      key: "category",
      label: "Delegate Role / Category",
      x: 0.5,
      y: 0.52,
      font: "Helvetica-Bold",
      fontSize: 11,
      color: "#b45309",
      align: "center",
      width: 0.88,
    },
    {
      id: "f_affiliation",
      key: "affiliation",
      label: "Institution / Organization",
      x: 0.5,
      y: 0.58,
      font: "Helvetica",
      fontSize: 10.5,
      color: "#334155",
      align: "center",
      width: 0.9,
    },
    {
      id: "f_events",
      key: "events",
      label: "Registered Events",
      x: 0.5,
      y: 0.67,
      font: "Helvetica-Bold",
      fontSize: 9.5,
      color: "#0369a1",
      align: "center",
      width: 0.92,
    },
    {
      id: "f_barcode",
      key: "barcode",
      label: "Scannable Barcode",
      x: 0.5,
      y: 0.82,
      font: "Courier",
      fontSize: 8.5,
      color: "#000000",
      align: "center",
      width: 0.78,
      height: 0.12,
    },
    {
      id: "f_badge_num",
      key: "badge_number",
      label: "Badge / Unique ID Number",
      x: 0.5,
      y: 0.92,
      font: "Courier",
      fontSize: 11,
      color: "#475569",
      align: "center",
      width: 0.8,
    },
  ],
};
