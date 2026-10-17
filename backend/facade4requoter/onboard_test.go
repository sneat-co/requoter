package facade4requoter

import (
	"context"
	"errors"
	"testing"

	"github.com/dal-go/dalgo/dal"
	dalrecord "github.com/dal-go/record"
	"github.com/sneat-co/assetus/backend/dto4assetus"
	"github.com/sneat-co/calendarius/backend/dto4calendarius"
	"github.com/sneat-co/contactus/backend/dal4contactus"
	"github.com/sneat-co/requoter/backend/const4requoter"
	"github.com/sneat-co/requoter/backend/dbo4requoter"
	"github.com/sneat-co/requoter/backend/dto4requoter"
	"github.com/sneat-co/sneat-core-modules/core/extra"
	"github.com/sneat-co/sneat-core-modules/spaceus/dal4spaceus"
	"github.com/sneat-co/sneat-core-modules/spaceus/dbo4spaceus"
	"github.com/sneat-co/sneat-core-modules/spaceus/dto4spaceus"
	"github.com/sneat-co/sneat-go-core/coretypes"
	"github.com/sneat-co/sneat-go-core/facade"
	"github.com/sneat-co/sneat-go-core/models/dbmodels"
)

type mockReadwriteTx struct {
	dal.ReadwriteTransaction
	getMultiFunc func(ctx context.Context, records []dalrecord.Record) error
	insertFunc   func(ctx context.Context, record dalrecord.Record, options ...dal.InsertOption) error
}

func (m mockReadwriteTx) GetMulti(ctx context.Context, records []dalrecord.Record) error {
	if m.getMultiFunc != nil {
		return m.getMultiFunc(ctx, records)
	}
	return nil
}

func (m mockReadwriteTx) Get(ctx context.Context, record dalrecord.Record) error {
	return nil
}

func (m mockReadwriteTx) Insert(ctx context.Context, record dalrecord.Record, options ...dal.InsertOption) error {
	if m.insertFunc != nil {
		return m.insertFunc(ctx, record, options...)
	}
	return nil
}

type mockUserCtx struct {
	facade.UserContext
	userID string
}

func (m mockUserCtx) GetUserID() string {
	return m.userID
}

type mockContextWithUser struct {
	context.Context
	userID string
}

func (m mockContextWithUser) User() facade.UserContext {
	return mockUserCtx{userID: m.userID}
}

func (m mockContextWithUser) Analytics() facade.UserAnalytics {
	return nil
}

func defaultTestRequest() dto4requoter.OnboardRequest {
	return dto4requoter.OnboardRequest{
		SpaceRequest: dto4spaceus.SpaceRequest{SpaceID: coretypes.SpaceID("space1")},
		Car:          dto4requoter.OnboardCar{Name: "Car 1", AnnualMileage: 10000, ClassOfUse: "social"},
		Drivers:      []dto4requoter.OnboardDriver{{FirstName: "Sam", LastName: "Smith", IsPrimary: true}},
		Insurance:    dto4requoter.OnboardInsurance{PolicyNumber: "POL123", Insurer: "InsCo", RenewalDate: "2026-10-15"},
	}
}

func TestOnboard_ValidateError(t *testing.T) {
	ctx := facade.NewContextWithUserID(context.Background(), "user1")
	req := defaultTestRequest()
	req.SpaceID = "" // invalid

	resp, err := Onboard(ctx, req)
	if err == nil {
		t.Fatal("expected validation error")
	}
	if resp.FailedStep != "" {
		t.Fatalf("expected empty FailedStep, got %q", resp.FailedStep)
	}
}

func TestOnboard_Car_CreateError(t *testing.T) {
	origCreateAsset := createAsset
	defer func() { createAsset = origCreateAsset }()

	createAsset = func(ctx facade.ContextWithUser, request dto4assetus.CreateAssetRequest) (dto4assetus.CreateAssetResponse, error) {
		return dto4assetus.CreateAssetResponse{}, errors.New("fail_car")
	}

	ctx := facade.NewContextWithUserID(context.Background(), "user1")
	req := defaultTestRequest()
	req.Car.AssetID = "" // force create

	resp, err := Onboard(ctx, req)
	if err == nil || resp.FailedStep != "car" {
		t.Fatalf("expected FailedStep 'car', got step=%q, err=%v", resp.FailedStep, err)
	}
}

func TestOnboard_Driver_CreateError(t *testing.T) {
	origCreateAsset := createAsset
	origCreateMember := createMember
	defer func() {
		createAsset = origCreateAsset
		createMember = origCreateMember
	}()

	createAsset = func(ctx facade.ContextWithUser, request dto4assetus.CreateAssetRequest) (dto4assetus.CreateAssetResponse, error) {
		return dto4assetus.CreateAssetResponse{ID: "asset_car"}, nil
	}
	createMember = func(ctx facade.ContextWithUser, request dal4contactus.CreateMemberRequest) (dal4contactus.ContactEntry, error) {
		return dal4contactus.ContactEntry{}, errors.New("fail_member")
	}

	ctx := facade.NewContextWithUserID(context.Background(), "user1")
	req := defaultTestRequest()

	resp, err := Onboard(ctx, req)
	if err == nil || resp.FailedStep != "driver" {
		t.Fatalf("expected FailedStep 'driver', got step=%q, err=%v", resp.FailedStep, err)
	}
}

func TestOnboard_Insurance_SetExtraError(t *testing.T) {
	origCreateAsset := createAsset
	origCreateMember := createMember
	origSetDocExtra := setDocExtra
	defer func() {
		createAsset = origCreateAsset
		createMember = origCreateMember
		setDocExtra = origSetDocExtra
	}()

	createAsset = func(ctx facade.ContextWithUser, request dto4assetus.CreateAssetRequest) (dto4assetus.CreateAssetResponse, error) {
		return dto4assetus.CreateAssetResponse{ID: "asset_car"}, nil
	}
	createMember = func(ctx facade.ContextWithUser, request dal4contactus.CreateMemberRequest) (dal4contactus.ContactEntry, error) {
		return dal4contactus.ContactEntry{ID: "contact1"}, nil
	}
	setDocExtra = func(req *dto4assetus.CreateAssetRequest, extraType extra.Type, extraVal extra.Data) error {
		return errors.New("fail_set_extra")
	}

	ctx := facade.NewContextWithUserID(context.Background(), "user1")
	req := defaultTestRequest()

	resp, err := Onboard(ctx, req)
	if err == nil || resp.FailedStep != "insurance" {
		t.Fatalf("expected FailedStep 'insurance', got step=%q, err=%v", resp.FailedStep, err)
	}
}

func TestOnboard_Insurance_CreateAssetError(t *testing.T) {
	origCreateAsset := createAsset
	origCreateMember := createMember
	defer func() {
		createAsset = origCreateAsset
		createMember = origCreateMember
	}()

	createCalls := 0
	createAsset = func(ctx facade.ContextWithUser, request dto4assetus.CreateAssetRequest) (dto4assetus.CreateAssetResponse, error) {
		createCalls++
		if createCalls == 1 {
			return dto4assetus.CreateAssetResponse{ID: "asset_car"}, nil
		}
		return dto4assetus.CreateAssetResponse{}, errors.New("fail_insurance_doc")
	}
	createMember = func(ctx facade.ContextWithUser, request dal4contactus.CreateMemberRequest) (dal4contactus.ContactEntry, error) {
		return dal4contactus.ContactEntry{ID: "contact1"}, nil
	}

	ctx := facade.NewContextWithUserID(context.Background(), "user1")
	req := defaultTestRequest()

	resp, err := Onboard(ctx, req)
	if err == nil || resp.FailedStep != "insurance" {
		t.Fatalf("expected FailedStep 'insurance', got step=%q, err=%v", resp.FailedStep, err)
	}
}

func TestOnboard_Renewal_CreateHappeningError(t *testing.T) {
	origCreateAsset := createAsset
	origCreateMember := createMember
	origCreateHappening := createHappening
	defer func() {
		createAsset = origCreateAsset
		createMember = origCreateMember
		createHappening = origCreateHappening
	}()

	createAsset = func(ctx facade.ContextWithUser, request dto4assetus.CreateAssetRequest) (dto4assetus.CreateAssetResponse, error) {
		return dto4assetus.CreateAssetResponse{ID: "asset_ok"}, nil
	}
	createMember = func(ctx facade.ContextWithUser, request dal4contactus.CreateMemberRequest) (dal4contactus.ContactEntry, error) {
		return dal4contactus.ContactEntry{ID: "contact1"}, nil
	}
	createHappening = func(ctx facade.ContextWithUser, request dto4calendarius.CreateHappeningRequest) (dto4calendarius.CreateHappeningResponse, error) {
		return dto4calendarius.CreateHappeningResponse{}, errors.New("fail_happening")
	}

	ctx := facade.NewContextWithUserID(context.Background(), "user1")
	req := defaultTestRequest()

	resp, err := Onboard(ctx, req)
	if err == nil || resp.FailedStep != "renewal" {
		t.Fatalf("expected FailedStep 'renewal', got step=%q, err=%v", resp.FailedStep, err)
	}
}

func TestOnboard_Profile_CreateSpaceItemError(t *testing.T) {
	origCreateAsset := createAsset
	origCreateMember := createMember
	origCreateHappening := createHappening
	origCreateSpaceItem := createSpaceItem
	defer func() {
		createAsset = origCreateAsset
		createMember = origCreateMember
		createHappening = origCreateHappening
		createSpaceItem = origCreateSpaceItem
	}()

	createAsset = func(ctx facade.ContextWithUser, request dto4assetus.CreateAssetRequest) (dto4assetus.CreateAssetResponse, error) {
		return dto4assetus.CreateAssetResponse{ID: "asset_ok"}, nil
	}
	createMember = func(ctx facade.ContextWithUser, request dal4contactus.CreateMemberRequest) (dal4contactus.ContactEntry, error) {
		return dal4contactus.ContactEntry{ID: "contact1"}, nil
	}
	createHappening = func(ctx facade.ContextWithUser, request dto4calendarius.CreateHappeningRequest) (dto4calendarius.CreateHappeningResponse, error) {
		return dto4calendarius.CreateHappeningResponse{ID: "happening1"}, nil
	}
	createSpaceItem = func(
		ctx facade.ContextWithUser,
		request dto4spaceus.SpaceRequest,
		moduleID coretypes.ExtID,
		spaceModuleData *dbo4requoter.RequoterSpaceDbo,
		worker func(ctx facade.ContextWithUser, tx dal.ReadwriteTransaction, params *dal4spaceus.ModuleSpaceWorkerParams[*dbo4requoter.RequoterSpaceDbo]) error,
	) error {
		return errors.New("fail_space_item")
	}

	ctx := facade.NewContextWithUserID(context.Background(), "user1")
	req := defaultTestRequest()

	resp, err := Onboard(ctx, req)
	if err == nil || resp.FailedStep != "profile" {
		t.Fatalf("expected FailedStep 'profile', got step=%q, err=%v", resp.FailedStep, err)
	}
}

func setupMockWorkerParams(t *testing.T, userCtx facade.ContextWithUser, spaceID coretypes.SpaceID, exists bool) *dal4spaceus.ModuleSpaceWorkerParams[*dbo4requoter.RequoterSpaceDbo] {
	t.Helper()
	spaceWorkerParams := dal4spaceus.NewSpaceWorkerParams(userCtx.User(), spaceID)
	spaceWorkerParams.Space.Data = &dbo4spaceus.SpaceDbo{
		WithUserIDs: dbmodels.WithUserIDs{UserIDs: []string{userCtx.User().GetUserID()}},
	}
	spaceWorkerParams.Space.Record.SetError(nil)
	data := new(dbo4requoter.RequoterSpaceDbo)
	params := dal4spaceus.NewSpaceModuleWorkerParams(const4requoter.ExtensionID, spaceWorkerParams, data)

	// Set record key and existence
	key := dbo4spaceus.NewSpaceModuleKey(spaceID, const4requoter.ExtensionID)
	rec := dalrecord.NewRecordWithData(key, data)
	if exists {
		rec.SetError(nil)
	} else {
		rec.SetError(dal.NewErrNotFoundByKey(key, nil))
	}
	params.SpaceModuleEntry.Record = rec
	params.SpaceModuleEntry.Data = data
	return params
}

func TestOnboard_Profile_WorkerBranches(t *testing.T) {
	origCreateAsset := createAsset
	origCreateMember := createMember
	origCreateHappening := createHappening
	origCreateSpaceItem := createSpaceItem
	defer func() {
		createAsset = origCreateAsset
		createMember = origCreateMember
		createHappening = origCreateHappening
		createSpaceItem = origCreateSpaceItem
	}()

	createAsset = func(ctx facade.ContextWithUser, request dto4assetus.CreateAssetRequest) (dto4assetus.CreateAssetResponse, error) {
		return dto4assetus.CreateAssetResponse{ID: "asset_ok"}, nil
	}
	createMember = func(ctx facade.ContextWithUser, request dal4contactus.CreateMemberRequest) (dal4contactus.ContactEntry, error) {
		return dal4contactus.ContactEntry{ID: "contact1"}, nil
	}
	createHappening = func(ctx facade.ContextWithUser, request dto4calendarius.CreateHappeningRequest) (dto4calendarius.CreateHappeningResponse, error) {
		return dto4calendarius.CreateHappeningResponse{ID: "happening1"}, nil
	}

	t.Run("worker_get_records_error", func(t *testing.T) {
		ctx := facade.NewContextWithUserID(context.Background(), "user1")
		req := defaultTestRequest()

		createSpaceItem = func(
			ctx facade.ContextWithUser,
			request dto4spaceus.SpaceRequest,
			moduleID coretypes.ExtID,
			spaceModuleData *dbo4requoter.RequoterSpaceDbo,
			worker func(ctx facade.ContextWithUser, tx dal.ReadwriteTransaction, params *dal4spaceus.ModuleSpaceWorkerParams[*dbo4requoter.RequoterSpaceDbo]) error,
		) error {
			params := setupMockWorkerParams(t, ctx, request.SpaceID, false)
			params.Space.Data.UserIDs = []string{"other_user"} // not matching user1 -> GetRecords fails
			tx := mockReadwriteTx{}
			return worker(ctx, tx, params)
		}

		resp, err := Onboard(ctx, req)
		if err == nil || resp.FailedStep != "profile" {
			t.Fatalf("expected profile error, got resp=%+v, err=%v", resp, err)
		}
	})

	t.Run("worker_profile_validate_error", func(t *testing.T) {
		ctx := mockContextWithUser{Context: context.Background(), userID: ""}
		req := defaultTestRequest()

		createSpaceItem = func(
			ctx facade.ContextWithUser,
			request dto4spaceus.SpaceRequest,
			moduleID coretypes.ExtID,
			spaceModuleData *dbo4requoter.RequoterSpaceDbo,
			worker func(ctx facade.ContextWithUser, tx dal.ReadwriteTransaction, params *dal4spaceus.ModuleSpaceWorkerParams[*dbo4requoter.RequoterSpaceDbo]) error,
		) error {
			params := setupMockWorkerParams(t, ctx, request.SpaceID, false)
			tx := mockReadwriteTx{}
			return worker(ctx, tx, params)
		}

		resp, err := Onboard(ctx, req)
		if err == nil || resp.FailedStep != "profile" {
			t.Fatalf("expected profile validation error on empty user ID, got %v", err)
		}
	})

	t.Run("worker_insert_profile_error", func(t *testing.T) {
		ctx := facade.NewContextWithUserID(context.Background(), "user1")
		req := defaultTestRequest()

		createSpaceItem = func(
			ctx facade.ContextWithUser,
			request dto4spaceus.SpaceRequest,
			moduleID coretypes.ExtID,
			spaceModuleData *dbo4requoter.RequoterSpaceDbo,
			worker func(ctx facade.ContextWithUser, tx dal.ReadwriteTransaction, params *dal4spaceus.ModuleSpaceWorkerParams[*dbo4requoter.RequoterSpaceDbo]) error,
		) error {
			params := setupMockWorkerParams(t, ctx, request.SpaceID, false)
			tx := mockReadwriteTx{
				insertFunc: func(ctx context.Context, record dalrecord.Record, options ...dal.InsertOption) error {
					return errors.New("fail_insert_profile")
				},
			}
			return worker(ctx, tx, params)
		}

		resp, err := Onboard(ctx, req)
		if err == nil || resp.FailedStep != "profile" {
			t.Fatalf("expected fail_insert_profile error, got %v", err)
		}
	})

	t.Run("worker_insert_space_module_error", func(t *testing.T) {
		ctx := facade.NewContextWithUserID(context.Background(), "user1")
		req := defaultTestRequest()

		createSpaceItem = func(
			ctx facade.ContextWithUser,
			request dto4spaceus.SpaceRequest,
			moduleID coretypes.ExtID,
			spaceModuleData *dbo4requoter.RequoterSpaceDbo,
			worker func(ctx facade.ContextWithUser, tx dal.ReadwriteTransaction, params *dal4spaceus.ModuleSpaceWorkerParams[*dbo4requoter.RequoterSpaceDbo]) error,
		) error {
			params := setupMockWorkerParams(t, ctx, request.SpaceID, false)
			insertCount := 0
			tx := mockReadwriteTx{
				insertFunc: func(ctx context.Context, record dalrecord.Record, options ...dal.InsertOption) error {
					insertCount++
					if insertCount == 1 {
						return nil // profile insert succeeds
					}
					return errors.New("fail_insert_space_module")
				},
			}
			return worker(ctx, tx, params)
		}

		resp, err := Onboard(ctx, req)
		if err == nil || resp.FailedStep != "profile" {
			t.Fatalf("expected fail_insert_space_module error, got %v", err)
		}
	})

	t.Run("worker_success_space_module_exists", func(t *testing.T) {
		ctx := facade.NewContextWithUserID(context.Background(), "user1")
		req := defaultTestRequest()
		req.Car.AssetID = "existing_car_asset" // exercise existing asset branch

		createSpaceItem = func(
			ctx facade.ContextWithUser,
			request dto4spaceus.SpaceRequest,
			moduleID coretypes.ExtID,
			spaceModuleData *dbo4requoter.RequoterSpaceDbo,
			worker func(ctx facade.ContextWithUser, tx dal.ReadwriteTransaction, params *dal4spaceus.ModuleSpaceWorkerParams[*dbo4requoter.RequoterSpaceDbo]) error,
		) error {
			params := setupMockWorkerParams(t, ctx, request.SpaceID, true)
			tx := mockReadwriteTx{
				insertFunc: func(ctx context.Context, record dalrecord.Record, options ...dal.InsertOption) error {
					return nil
				},
			}
			return worker(ctx, tx, params)
		}

		resp, err := Onboard(ctx, req)
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
		if resp.ProfileID == "" {
			t.Fatal("expected non-empty ProfileID")
		}
		if resp.AssetID != "existing_car_asset" {
			t.Fatalf("expected existing asset ID, got %q", resp.AssetID)
		}
	})

	t.Run("worker_success_space_module_not_exists", func(t *testing.T) {
		ctx := facade.NewContextWithUserID(context.Background(), "user1")
		req := defaultTestRequest()
		req.Car.AssetID = ""                            // create car
		req.Insurance = dto4requoter.OnboardInsurance{} // no insurance section

		createSpaceItem = func(
			ctx facade.ContextWithUser,
			request dto4spaceus.SpaceRequest,
			moduleID coretypes.ExtID,
			spaceModuleData *dbo4requoter.RequoterSpaceDbo,
			worker func(ctx facade.ContextWithUser, tx dal.ReadwriteTransaction, params *dal4spaceus.ModuleSpaceWorkerParams[*dbo4requoter.RequoterSpaceDbo]) error,
		) error {
			params := setupMockWorkerParams(t, ctx, request.SpaceID, false)
			insertedRecords := 0
			tx := mockReadwriteTx{
				insertFunc: func(ctx context.Context, record dalrecord.Record, options ...dal.InsertOption) error {
					insertedRecords++
					return nil
				},
			}
			if err := worker(ctx, tx, params); err != nil {
				return err
			}
			if insertedRecords != 2 {
				t.Fatalf("expected 2 inserts (profile + space module), got %d", insertedRecords)
			}
			if params.SpaceModuleEntry.Data.CreatedBy != "user1" {
				t.Fatalf("expected CreatedBy 'user1', got %q", params.SpaceModuleEntry.Data.CreatedBy)
			}
			return nil
		}

		resp, err := Onboard(ctx, req)
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
		if resp.ProfileID == "" {
			t.Fatal("expected non-empty ProfileID")
		}
	})
}
