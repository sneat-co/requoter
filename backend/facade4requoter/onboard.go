package facade4requoter

import (
	"time"

	"github.com/dal-go/dalgo/dal"
	"github.com/sneat-co/requoter/backend/const4requoter"
	"github.com/sneat-co/requoter/backend/dal4requoter"
	"github.com/sneat-co/requoter/backend/dbo4requoter"
	"github.com/sneat-co/requoter/backend/dto4requoter"
	"github.com/sneat-co/sneat-core-modules/spaceus/dal4spaceus"
	"github.com/sneat-co/sneat-go-core/coretypes"
	"github.com/sneat-co/sneat-go-core/facade"
	"github.com/sneat-co/sneat-go-core/models/dbmodels"
	"github.com/strongo/random"
)

// Onboard creates a quote-ready profile for the space in a single call.
//
// MVP milestone 1 persists the ReQuoter/FillLess profile (the requoter-owned
// composition record). The cross-module orchestration is wired next, sequentially
// under this same authenticated context, each created id accumulated into the
// response and response.FailedStep set on a mid-sequence failure:
//   - car   -> facade4assetus.CreateAsset (+ AddVehicleRecord)
//   - driver -> facade4contactus.CreateMember (one per driver/family member)
//   - insurance -> Assetus insurance document on the car (reusing
//     standardDocTypesByID.insurance) via the Assetus document-add facade; the
//     Assetus agent signals readiness via a README in the assetus repo
//   - renewal -> facade4calendarius.CreateHappening (linked to the insurance doc)
func Onboard(ctx facade.ContextWithUser, request dto4requoter.OnboardRequest) (response dto4requoter.OnboardResponse, err error) {
	if err = request.Validate(); err != nil {
		return
	}

	// TODO(cross-module): car -> drivers -> insurance document + linked renewal happening.

	profileID := random.ID(9)
	userID := ctx.User().GetUserID()
	now := time.Now()

	err = dal4spaceus.CreateSpaceItem(ctx, request.SpaceRequest, const4requoter.ExtensionID, new(dbo4requoter.RequoterSpaceDbo),
		func(ctx facade.ContextWithUser, tx dal.ReadwriteTransaction, params *dal4spaceus.ModuleSpaceWorkerParams[*dbo4requoter.RequoterSpaceDbo]) (err error) {
			if err = params.GetRecords(ctx, tx); err != nil {
				return
			}
			profile := dbo4requoter.ProfileDbo{
				WithModified:   dbmodels.NewWithModified(now, userID),
				WithUserIDs:    dbmodels.WithUserIDs{UserIDs: []string{userID}},
				WithSpaceIDs:   dbmodels.WithSpaceIDs{SpaceIDs: []coretypes.SpaceID{request.SpaceID}},
				AssetID:        response.AssetID,
				ContactIDs:     response.ContactIDs,
				HappeningID:    response.HappeningID,
				CoverStartDate: request.Insurance.RenewalDate,
				AnnualMileage:  request.Car.AnnualMileage,
				ClassOfUse:     request.Car.ClassOfUse,
			}
			if err = profile.Validate(); err != nil {
				return
			}
			profileKey := dal4requoter.NewProfileKey(request.SpaceID, profileID)
			if err = tx.Insert(ctx, dal.NewRecordWithData(profileKey, &profile)); err != nil {
				return
			}
			if !params.SpaceModuleEntry.Record.Exists() {
				params.SpaceModuleEntry.Data.SetCreatedAt(now)
				params.SpaceModuleEntry.Data.SetCreatedBy(userID)
				if err = tx.Insert(ctx, params.SpaceModuleEntry.Record); err != nil {
					return
				}
			}
			return
		})
	if err != nil {
		response.FailedStep = "profile"
		return
	}
	response.ProfileID = profileID
	return
}
