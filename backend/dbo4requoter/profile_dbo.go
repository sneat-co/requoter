package dbo4requoter

import (
	"github.com/sneat-co/sneat-go-core/models/dbmodels"
)

// ProfilesCollection is the Firestore collection name for requoter profiles.
const ProfilesCollection = "profiles"

// ProfileDbo is the ReQuoter/FillLess profile: a thin composition that REFERENCES
// the canonical records (asset, contacts, renewal happening) and owns only the
// orphan cover/usage fields. It duplicates no canonical-module data. The insurance
// document is carried by the referenced Assetus asset (not a separate field here).
type ProfileDbo struct {
	dbmodels.WithModified
	dbmodels.WithUserIDs
	dbmodels.WithSpaceIDs

	// References to canonical records (the insurance policy + the car are both
	// Assetus assets; the policy links to the car via its extra.InsuredAssetID).
	AssetID        string   `json:"assetID,omitempty" firestore:"assetID,omitempty"`
	ContactIDs     []string `json:"contactIDs,omitempty" firestore:"contactIDs,omitempty"`
	InsuranceDocID string   `json:"insuranceDocID,omitempty" firestore:"insuranceDocID,omitempty"`
	// HappeningID is the recurring annual insurance-renewal Calendarius happening.
	HappeningID string `json:"happeningID,omitempty" firestore:"happeningID,omitempty"`

	// Orphan fields owned by no canonical module.
	CoverStartDate string `json:"coverStartDate,omitempty" firestore:"coverStartDate,omitempty"`
	AnnualMileage  int    `json:"annualMileage,omitempty" firestore:"annualMileage,omitempty"`
	ClassOfUse     string `json:"classOfUse,omitempty" firestore:"classOfUse,omitempty"`
}

// Validate returns error if not valid.
func (v *ProfileDbo) Validate() error {
	if err := v.WithModified.Validate(); err != nil {
		return err
	}
	if err := v.WithUserIDs.Validate(); err != nil {
		return err
	}
	if err := v.WithSpaceIDs.Validate(); err != nil {
		return err
	}
	return nil
}
