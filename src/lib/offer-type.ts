export type OfferType = "fresher" | "experienced";

// Keep the selected type in the existing offer text so it survives reloads and
// is available to every recipient without requiring a database schema change.
export function readOfferType(text: string | null | undefined): OfferType {
  return /^Offer Type:\s*Experienced\s*$/im.test(text ?? "") ? "experienced" : "fresher";
}

export function offerTypeHeading(type: OfferType): string {
  return `Offer Type: ${type === "experienced" ? "Experienced" : "Fresher"}`;
}
