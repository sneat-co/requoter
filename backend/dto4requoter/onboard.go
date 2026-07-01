package dto4requoter

import (
	"fmt"
	"strings"
	"time"

	"github.com/sneat-co/sneat-core-modules/spaceus/dto4spaceus"
	"github.com/strongo/validation"
)

// OnboardCar is the car section of the onboarding request.
type OnboardCar struct {
	Name string `json:"name"`
	// AssetID references an Assetus car asset the frontend already created/selected
	// (via the Car step). When set, Onboard REFERENCES this asset instead of
	// creating a new car from the detail fields, and Name is optional. When empty,
	// the car is created server-side and Name is required.
	AssetID       string `json:"assetID,omitempty"`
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

// Validate returns error if not valid. It pre-validates the downstream-required
// fields up front, so onboarding fails before any record is written rather than
// mid-sequence (which would strand partial cross-module writes).
func (v OnboardRequest) Validate() error {
	if err := v.SpaceRequest.Validate(); err != nil {
		return err
	}
	// A car is identified either by an existing Assetus asset (car.assetID) or, when
	// the backend must create it, by a name.
	if strings.TrimSpace(v.Car.AssetID) == "" && strings.TrimSpace(v.Car.Name) == "" {
		return validation.NewErrRequestIsMissingRequiredField("car.name")
	}
	for i, d := range v.Drivers {
		if strings.TrimSpace(d.FirstName) == "" && strings.TrimSpace(d.LastName) == "" {
			return validation.NewErrBadRequestFieldValue(
				fmt.Sprintf("drivers[%d]", i), "a driver must have a first or last name")
		}
	}
	if v.Insurance.RenewalDate != "" {
		if _, err := time.Parse("2006-01-02", v.Insurance.RenewalDate); err != nil {
			return validation.NewErrBadRequestFieldValue(
				"insurance.renewalDate", "must be in YYYY-MM-DD format")
		}
	}
	return nil
}

// OnboardResponse references the records created by onboarding. On a mid-sequence
// failure, FailedStep names the step that failed and the other fields carry the
// records created so far.
type OnboardResponse struct {
	AssetID        string   `json:"assetID,omitempty"`
	ContactIDs     []string `json:"contactIDs,omitempty"`
	InsuranceDocID string   `json:"insuranceDocID,omitempty"`
	HappeningID    string   `json:"happeningID,omitempty"`
	ProfileID      string   `json:"profileID,omitempty"`
	FailedStep     string   `json:"failedStep,omitempty"`
}
