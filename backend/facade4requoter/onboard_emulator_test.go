package facade4requoter

import (
	"context"
	"os"
	"testing"
	"time"

	"cloud.google.com/go/firestore"
	"github.com/dal-go/dalgo/dal"
	"github.com/dal-go/dalgo2firestore"
	"github.com/sneat-co/contactus-ext/backend/contactusmodels/briefs4contactus"
	"github.com/sneat-co/contactus-ext/backend/contactusmodels/const4contactus"
	"github.com/sneat-co/contactus/backend/dbo4contactus"
	"github.com/sneat-co/requoter/backend/dal4requoter"
	"github.com/sneat-co/requoter/backend/dto4requoter"
	"github.com/sneat-co/sneat-core-modules/spaceus/dbo4spaceus"
	"github.com/sneat-co/sneat-core-modules/spaceus/dto4spaceus"
	"github.com/sneat-co/sneat-go-core/coretypes"
	"github.com/sneat-co/sneat-go-core/facade"
	"github.com/sneat-co/sneat-go-core/models/dbmodels"
	"github.com/strongo/strongoapp/with"
)

// TestOnboard_AgainstFirestoreEmulator is the real-stack e2e: it drives
// facade4requoter.Onboard against a REAL Firestore (the emulator), proving the
// cross-module orchestration persists the car (Assetus), drivers (contactus),
// the renewal happening (Calendarius) and the requoter profile composition.
//
// Requires the Firestore emulator: set FIRESTORE_EMULATOR_HOST (e.g.
// 127.0.0.1:8080). Skipped otherwise so unit CI stays green without it.
func TestOnboard_AgainstFirestoreEmulator(t *testing.T) {
	if os.Getenv("FIRESTORE_EMULATOR_HOST") == "" {
		t.Skip("set FIRESTORE_EMULATOR_HOST to run the Firestore-emulator E2E")
	}
	ctx := context.Background()
	client, err := firestore.NewClient(ctx, "demo-requoter")
	if err != nil {
		t.Fatalf("firestore client: %v", err)
	}
	t.Cleanup(func() { _ = client.Close() })
	db := dalgo2firestore.NewDatabase("(default)", client)
	facade.GetSneatDB = func(context.Context) (dal.DB, error) { return db, nil }

	const userID = "testuser1"
	const spaceID coretypes.SpaceID = "testspace1"

	seedSpace(t, ctx, db, spaceID, userID)
	seedContactusMember(t, ctx, db, spaceID, userID)

	userCtx := facade.NewContextWithUserID(ctx, userID)
	req := dto4requoter.OnboardRequest{
		SpaceRequest: dto4spaceus.SpaceRequest{SpaceID: spaceID},
		Car:          dto4requoter.OnboardCar{Name: "12-D-3456 Toyota Corolla", Make: "Toyota", Model: "Corolla"},
		Drivers:      []dto4requoter.OnboardDriver{{FirstName: "Jane", LastName: "Doe", IsPrimary: true}},
		// The insurance policy is created as an Assetus DOCUMENT asset linked to the
		// car (extra.InsuredAssetID); its expiresOn drives Assetus's renewal-reminder
		// read API. No Calendarius happening is created (so this path does not hit the
		// known GenerateNewSpaceModuleItemKey emulator bug).
		Insurance: dto4requoter.OnboardInsurance{Insurer: "AXA", PolicyNumber: "AXA-12345", RenewalDate: "2027-01-15"},
	}

	resp, err := Onboard(userCtx, req)
	if err != nil {
		t.Fatalf("Onboard failed at step %q: %v", resp.FailedStep, err)
	}
	if resp.ProfileID == "" {
		t.Fatal("no profileID returned")
	}
	if resp.AssetID == "" {
		t.Error("no assetID (car not created)")
	}
	if len(resp.ContactIDs) != 1 {
		t.Errorf("expected 1 contact, got %d", len(resp.ContactIDs))
	}
	if resp.InsuranceDocID == "" {
		t.Error("no insuranceDocID (insurance document not created)")
	}
	if resp.HappeningID == "" {
		t.Error("no happeningID (recurring renewal happening not created)")
	}

	// Read the profile back from Firestore and assert it composes references to
	// the canonical records the orchestration created in the real database.
	profile := dal4requoter.NewProfileEntry(spaceID, resp.ProfileID)
	if err = db.Get(ctx, profile.Record); err != nil {
		t.Fatalf("read back profile: %v", err)
	}
	if profile.Data.AssetID != resp.AssetID {
		t.Errorf("profile.AssetID = %q, want %q", profile.Data.AssetID, resp.AssetID)
	}
	if len(profile.Data.ContactIDs) != 1 {
		t.Errorf("profile.ContactIDs len = %d, want 1", len(profile.Data.ContactIDs))
	}
	if profile.Data.InsuranceDocID != resp.InsuranceDocID {
		t.Errorf("profile.InsuranceDocID = %q, want %q", profile.Data.InsuranceDocID, resp.InsuranceDocID)
	}
	t.Logf("ONBOARD OK (real Firestore): car=%s, insurance-doc=%s, renewal-happening=%s, %d contact(s)=%v, profile=%s",
		resp.AssetID, resp.InsuranceDocID, resp.HappeningID, len(resp.ContactIDs), resp.ContactIDs, resp.ProfileID)
}

// seedSpace inserts a family space whose member is userID, satisfying the
// membership check enforced by RunModuleSpaceWorkerWithUserCtx.
func seedSpace(t *testing.T, ctx context.Context, db dal.DB, spaceID coretypes.SpaceID, userID string) {
	t.Helper()
	now := time.Now()
	space := &dbo4spaceus.SpaceDbo{
		SpaceBrief: dbo4spaceus.SpaceBrief{
			Type:   coretypes.SpaceTypeFamily,
			Title:  "Test Family",
			Status: dbmodels.StatusActive,
		},
		WithUserIDs: dbmodels.WithUserIDs{UserIDs: []string{userID}},
		CreatedFields: with.CreatedFields{
			CreatedAtField: with.CreatedAtField{CreatedAt: now},
			CreatedByField: with.CreatedByField{CreatedBy: userID},
		},
	}
	space.IncreaseVersion(now, userID)
	space.CountryID = "IE"
	key := dbo4spaceus.NewSpaceKey(spaceID)
	if err := db.RunReadwriteTransaction(ctx, func(ctx context.Context, tx dal.ReadwriteTransaction) error {
		return tx.Set(ctx, dal.NewRecordWithData(key, space))
	}); err != nil {
		t.Fatalf("seed space: %v", err)
	}
}

// seedContactusMember makes userID a contactus space member, satisfying the
// membership check in facade4contactus.CreateContact.
func seedContactusMember(t *testing.T, ctx context.Context, db dal.DB, spaceID coretypes.SpaceID, userID string) {
	t.Helper()
	contactusDbo := &dbo4contactus.ContactusSpaceDbo{}
	brief := &briefs4contactus.ContactBrief{}
	brief.UserID = userID
	brief.Roles = []string{const4contactus.SpaceMemberRoleMember}
	contactusDbo.AddContact("m1", brief)
	key := dbo4spaceus.NewSpaceModuleKey(spaceID, "contactus")
	if err := db.RunReadwriteTransaction(ctx, func(ctx context.Context, tx dal.ReadwriteTransaction) error {
		return tx.Set(ctx, dal.NewRecordWithData(key, contactusDbo))
	}); err != nil {
		t.Fatalf("seed contactus member: %v", err)
	}
}
