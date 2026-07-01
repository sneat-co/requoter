import { IIdAndBrief } from '@sneat/core';
import { IContactBrief } from '@sneat/extension-contactus-contract';
import {
  IAssetContext,
  IAssetDocumentExtra,
} from '@sneat/mod-assetus-core';
import {
  IProfileView,
  IProfileViewDriver,
  IProfileViewInsurance,
  IStoredProfileDbo,
  IVehicleRef,
} from '@sneat/extension-requoter-contract';

type ContactWithBrief = IIdAndBrief<IContactBrief>;
export type DocumentAsset = IAssetContext<'document', IAssetDocumentExtra>;

/** Display name for a contact: full name, else title, else the id. Mirrors the
 * drivers-block derivation so a driver reads the same everywhere. */
export function contactDisplayName(contact: ContactWithBrief): string {
  const names = contact.brief.names;
  const full = [names?.firstName, names?.lastName].filter(Boolean).join(' ');
  return full || contact.brief.title || contact.id;
}

/** Resolve each referenced driver contactId to a view driver. When the contact
 * briefs are unavailable (no contactus service / not loaded), the id is shown as
 * the name so the row is never blank. */
export function mapProfileDrivers(
  contacts: readonly ContactWithBrief[],
  contactIDs: readonly string[],
): IProfileViewDriver[] {
  return contactIDs.map((contactID) => {
    const contact = contacts.find((c) => c.id === contactID);
    return {
      contactID,
      name: contact ? contactDisplayName(contact) : contactID,
    };
  });
}

/** Project the Assetus insurance DOCUMENT asset onto the view's insurance block.
 * Falls back to the profile's own cover date when the document is missing. */
export function documentAssetToInsurance(
  asset: DocumentAsset | undefined,
  fallbackRenewalDate?: string,
): IProfileViewInsurance | undefined {
  if (!asset) {
    return fallbackRenewalDate ? { renewalDate: fallbackRenewalDate } : undefined;
  }
  const extra = (asset.dbo?.extra ?? asset.brief?.extra) as
    | IAssetDocumentExtra
    | undefined;
  return {
    docID: asset.id,
    insurer: extra?.issuedBy,
    policyNumber: extra?.number,
    renewalDate: extra?.expiresOn ?? fallbackRenewalDate,
  };
}

/** Assemble the read-only view from the stored profile + the re-read records. */
export function composeProfileView(
  profileID: string,
  dbo: IStoredProfileDbo | undefined,
  vehicle: IVehicleRef | undefined,
  vehicleName: string | undefined,
  insurance: IProfileViewInsurance | undefined,
  drivers: readonly IProfileViewDriver[],
): IProfileView {
  return {
    profileID,
    vehicle,
    vehicleName: vehicleName || undefined,
    drivers,
    insurance,
    coverStartDate: dbo?.coverStartDate,
    annualMileage: dbo?.annualMileage,
    classOfUse: dbo?.classOfUse,
  };
}
