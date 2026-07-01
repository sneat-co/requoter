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

func TestOnboardRequest_Validate_car(t *testing.T) {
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
		// When the frontend already created/selected the Assetus asset, the name is
		// optional — the endpoint references the asset rather than creating it.
		if err := validRequest(OnboardCar{AssetID: "asset123"}).Validate(); err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
	})
}
