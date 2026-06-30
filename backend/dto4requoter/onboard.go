package dto4requoter

import (
	"github.com/sneat-co/sneat-core-modules/spaceus/dto4spaceus"
)

// OnboardCar is the car section of the onboarding request.
type OnboardCar struct {
	Name          string `json:"name"`
	Make          string `json:"make,omitempty"`
	Model         string `json:"model,omitempty"`
	Reg           string `json:"reg,omitempty"`
	Year          *int   `json:"year,omitempty"`
	Prospective   bool   `json:"prospective,omitempty"`
	AnnualMileage int    `json:"annualMileage,omitempty"`
	ClassOfUse    string `json:"classOfUse,omitempty"`
}

// OnboardDriver is one driver/family member in the onboarding request.
type OnboardDriver struct {
	FirstName string `json:"firstName"`
	LastName  string `json:"lastName"`
	IsPrimary bool   `json:"isPrimary,omitempty"`
}

// OnboardInsurance is the current insurance contract section.
type OnboardInsurance struct {
	Insurer      string `json:"insurer,omitempty"`
	PolicyNumber string `json:"policyNumber,omitempty"`
	RenewalDate  string `json:"renewalDate,omitempty"`
}

// OnboardRequest is the single onboarding request the requoter endpoint accepts.
type OnboardRequest struct {
	dto4spaceus.SpaceRequest
	Car       OnboardCar       `json:"car"`
	Drivers   []OnboardDriver  `json:"drivers"`
	Insurance OnboardInsurance `json:"insurance"`
}

// Validate returns error if not valid.
func (v OnboardRequest) Validate() error {
	if err := v.SpaceRequest.Validate(); err != nil {
		return err
	}
	return nil
}

// OnboardResponse references the records created by onboarding. On a mid-sequence
// failure, FailedStep names the step that failed and the other fields carry the
// records created so far.
type OnboardResponse struct {
	AssetID     string   `json:"assetID,omitempty"`
	ContactIDs  []string `json:"contactIDs,omitempty"`
	HappeningID string   `json:"happeningID,omitempty"`
	ProfileID   string   `json:"profileID,omitempty"`
	FailedStep  string   `json:"failedStep,omitempty"`
}
