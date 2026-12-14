import type { ApplicationSection, VendorApplication } from "../types";

export const INDIA = 1;

export type FieldValue = ApplicationSection[string];
export interface FieldDef {
  label: string;
  /** The key in the section, or a function when the value is built from several keys. */
  value: string | ((section: ApplicationSection) => FieldValue);
  /** Hide the field unless this is true. */
  when?: (section: ApplicationSection) => boolean;
  /** Where the field has a pin on the map: the keys of its latitude and longitude. */
  pin?: [string, string];
}
export interface SectionDef {
  key: "business" | "bank" | "tax" | "verification";
  /** The key of this part's comments in the application. */
  comments: "business_details" | "bank_details" | "tax_details" | "verification_details";
  /** The comment type the API stores for this part. */
  type: "0" | "1" | "2" | "3";
  title: string;
  /** Groups of fields, each with an optional heading. */
  groups: { heading?: string; fields: FieldDef[] }[];
}

const phone = (s: ApplicationSection) =>
  [s.calling_code, s.mobile].filter(Boolean).join(" ") || null;
const individual = (s: ApplicationSection) => s.tax_payer === "individual";
const entity = (s: ApplicationSection) => s.tax_payer === "legal_entity";
const mailingOwn = (s: ApplicationSection) => !s.mailing_same_as_permanent;

const address = (prefix: string, panama: boolean): FieldDef[] => {
  const key = (name: string) => (prefix ? `${prefix}_${name}` : name);
  return panama
    ? [
        { label: "Province", value: key("state") },
        { label: "District", value: key("district") },
        { label: "Township", value: key("township") },
        { label: "Neighborhood", value: key("neighborhood") },
        { label: "Street", value: key("street"), pin: [key("lat"), key("long")] },
        { label: "Address Details", value: key("address") },
        { label: "Postal code", value: key("pincode") },
      ]
    : [
        { label: "State", value: key("state") },
        { label: "District", value: key("district") },
        { label: "Street", value: key("street") },
        { label: "Address", value: key("address") },
        { label: "Pincode", value: key("pincode") },
      ];
};

/** What the reviewer reads in each part of the application; India and Panama vendors fill in different fields. */
export function sectionsFor(countryId: number): SectionDef[] {
  const panama = countryId !== INDIA;
  return [
    {
      key: "business",
      comments: "business_details",
      type: "0",
      title: "Business Details",
      groups: [
        {
          fields: [
            { label: "Legal Name", value: "legal_name" },
            { label: "Store Name", value: "store_name" },
            { label: "Business Website", value: "business_website" },
            { label: "Phone Number", value: phone },
            ...(panama
              ? [
                  { label: "Province", value: "state" },
                  { label: "District", value: "district" },
                  { label: "Township", value: "township" },
                  { label: "Neighborhood", value: "neighborhood" },
                  {
                    label: "Street or Avenue",
                    value: "street",
                    pin: ["lat", "long"] as [string, string],
                  },
                  { label: "Building, Floor, Office No., Apt. No., House No.", value: "address_1" },
                ]
              : [
                  { label: "State", value: "state" },
                  { label: "City", value: "district" },
                  { label: "Pincode", value: "pincode" },
                  {
                    label: "Address Line 1",
                    value: "address_1",
                    pin: ["lat", "long"] as [string, string],
                  },
                  { label: "Address Line 2", value: "address_2" },
                ]),
          ],
        },
      ],
    },
    {
      key: "bank",
      comments: "bank_details",
      type: "1",
      title: "Bank Details",
      groups: [
        {
          fields: [
            { label: "Bank Name", value: "bank_name" },
            { label: "Account Type", value: "account_type" },
            { label: "Account Holder Name", value: "account_holder" },
            { label: "Account Number", value: "account_number" },
            ...(panama ? [] : [{ label: "IFSC Code", value: "ifsc_code" }]),
          ],
        },
      ],
    },
    {
      key: "tax",
      comments: "tax_details",
      type: "2",
      title: "Tax Details",
      groups: [
        {
          fields: [
            {
              label: "Tax Payer Type",
              value: (s) => (s.tax_payer ? String(s.tax_payer).replace("_", " ") : null),
            },
            { label: "Full Name", value: "fullname", when: individual },
            { label: "Country of Citizenship", value: "citizenship_country", when: individual },
            { label: "National ID No.", value: "national_id_no", when: individual },
            { label: "Type of Beneficial Owner", value: "type_of_beneficial_owner", when: entity },
            { label: "Organization Name", value: "organization", when: entity },
            { label: "Incorporation Country", value: "incorporation_country", when: entity },
            { label: "Tax ID (RUC)", value: "ruc", when: entity },
          ],
        },
        ...(panama
          ? []
          : [
              {
                fields: [
                  { label: "GST Number", value: "gst_number" },
                  { label: "PAN Number", value: "pan_number" },
                ],
              },
            ]),
        { heading: "Permanent Address", fields: address("", panama) },
        {
          heading: "Mailing Address",
          fields: [
            {
              label: "Same as permanent address",
              value: (s) => (s.mailing_same_as_permanent ? "Yes" : "No"),
            },
            ...address("mailing", panama).map((f) => ({ ...f, when: mailingOwn })),
            { label: "PO Box", value: "mailing_po_box", when: mailingOwn },
            { label: "Region", value: "region", when: mailingOwn },
          ],
        },
      ],
    },
    {
      key: "verification",
      comments: "verification_details",
      type: "3",
      title: "Verification Details",
      groups: [
        {
          fields: [
            { label: "First Name", value: "first_name" },
            { label: "Middle Name", value: "middle_name" },
            { label: "Last Name", value: "last_name" },
            { label: "Gender", value: "gender" },
            { label: "Date of Birth", value: "dob" },
            { label: "Email", value: "email" },
            { label: "Phone Number", value: phone },
          ],
        },
        {
          heading: "Permanent Address",
          fields: [{ label: "Country", value: "country" }, ...address("", panama).slice(0, 6)],
        },
        {
          heading: "Document Details",
          fields: [
            { label: "Identity Type", value: "identity_type" },
            { label: "ID Number", value: "id_no" },
            { label: "Country of Issuance", value: "issuance_country" },
            { label: "ID Expiration Date", value: "id_expiry_date" },
          ],
        },
      ],
    },
  ];
}

export function valueOf(def: FieldDef, section: ApplicationSection): FieldValue {
  return typeof def.value === "function" ? def.value(section) : section[def.value];
}

export const sectionData = (app: VendorApplication, key: SectionDef["key"]) => app[key];
