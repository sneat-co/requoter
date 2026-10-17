package dto4requoter

import (
	"testing"

	"github.com/sneat-co/sneat-core-modules/spaceus/dto4spaceus"
	"github.com/sneat-co/sneat-go-core/coretypes"
)

func validRequest(car OnboardCar) OnboardRequest {
	return OnboardRequest{
		SpaceRequest: dto4spaceus.SpaceRequest{SpaceID: coretypes.SpaceID("space1")},
		Car:          car,
		Drivers:      []OnboardDriver{{FirstName: "Sam", LastName: "Smith", IsPrimary: true}},
	}
}

func TestOnboardRequest_Validate(t *testing.T) {
	t.Run("rejects empty spaceID", func(t *testing.T) {
		req := validRequest(OnboardCar{Name: "Car 1"})
		req.SpaceID = ""
		if err := req.Validate(); err == nil {
			t.Fatal("expected error for empty spaceID")
		}
	})

	t.Run("rejects a car with neither name nor assetID", func(t *testing.T) {
		if err := validRequest(OnboardCar{}).Validate(); err == nil {
			t.Fatal("expected an error for a car with no name and no assetID")
		}
	})

	t.Run("accepts a car identified by name (server creates it)", func(t *testing.T) {
		if err := validRequest(OnboardCar{Name: "Family car"}).Validate(); err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
	})

	t.Run("accepts a car referenced by assetID even without a name", func(t *testing.T) {
		if err := validRequest(OnboardCar{AssetID: "asset123"}).Validate(); err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
	})

	t.Run("rejects driver with empty first and last names", func(t *testing.T) {
		req := validRequest(OnboardCar{Name: "Family car"})
		req.Drivers = []OnboardDriver{{FirstName: "   ", LastName: ""}}
		if err := req.Validate(); err == nil {
			t.Fatal("expected error for empty driver name")
		}
	})

	t.Run("accepts driver with only first or only last name", func(t *testing.T) {
		req := validRequest(OnboardCar{Name: "Family car"})
		req.Drivers = []OnboardDriver{
			{FirstName: "Cher"},
			{LastName: "Madonna"},
		}
		if err := req.Validate(); err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
	})

	t.Run("rejects invalid insurance renewal date format", func(t *testing.T) {
		req := validRequest(OnboardCar{Name: "Family car"})
		req.Insurance = OnboardInsurance{RenewalDate: "invalid-date"}
		if err := req.Validate(); err == nil {
			t.Fatal("expected error for invalid renewal date")
		}
	})

	t.Run("accepts valid insurance renewal date", func(t *testing.T) {
		req := validRequest(OnboardCar{Name: "Family car"})
		req.Insurance = OnboardInsurance{RenewalDate: "2026-12-31"}
		if err := req.Validate(); err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
	})
}
