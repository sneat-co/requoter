package facade4requoter

import (
	"time"

	"github.com/dal-go/dalgo/dal"
	"github.com/sneat-co/assetus/backend/const4assetus"
	"github.com/sneat-co/assetus/backend/dto4assetus"
	"github.com/sneat-co/assetus/backend/facade4assetus"
	"github.com/sneat-co/calendarius/backend/dbo4calendarius"
	"github.com/sneat-co/calendarius/backend/dto4calendarius"
	"github.com/sneat-co/calendarius/backend/facade4calendarius"
	"github.com/sneat-co/contactus-ext/backend/contactusmodels/briefs4contactus"
	"github.com/sneat-co/contactus/backend/dal4contactus"
	"github.com/sneat-co/contactus/backend/dto4contactus"
	"github.com/sneat-co/contactus/backend/facade4contactus"
	"github.com/sneat-co/requoter/backend/const4requoter"
	"github.com/sneat-co/requoter/backend/dal4requoter"
	"github.com/sneat-co/requoter/backend/dbo4requoter"
	"github.com/sneat-co/requoter/backend/dto4requoter"
	"github.com/sneat-co/sneat-core-modules/spaceus/dal4spaceus"
	"github.com/sneat-co/sneat-go-core/coretypes"
	"github.com/sneat-co/sneat-go-core/facade"
	"github.com/sneat-co/sneat-go-core/models/dbmodels"
	"github.com/strongo/random"
	"github.com/strongo/strongoapp/person"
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

	// 1. Car — create it as an Assetus vehicle asset.
	carReq := dto4assetus.CreateAssetRequest{
		SpaceRequest: request.SpaceRequest,
		Name:         request.Car.Name,
		Category:     const4assetus.CategoryVehicles,
		Type:         const4assetus.TypeVehicleCar,
	}
	var carResp dto4assetus.CreateAssetResponse
	if carResp, err = facade4assetus.CreateAsset(ctx, carReq); err != nil {
		response.FailedStep = "car"
		return
	}
	response.AssetID = carResp.ID

	// 2. Drivers/family — create each as a contactus member (person).
	for _, d := range request.Drivers {
		memberReq := dal4contactus.CreateMemberRequest{
			SpaceRequest: request.SpaceRequest,
			CreatePersonRequest: dto4contactus.CreatePersonRequest{
				ContactBase: briefs4contactus.ContactBase{
					ContactBrief: briefs4contactus.ContactBrief{
						Type:     briefs4contactus.ContactTypePerson,
						Gender:   dbmodels.GenderUnknown,
						AgeGroup: "adult",
						Names:    &person.NameFields{FirstName: d.FirstName, LastName: d.LastName},
					},
					Status: briefs4contactus.ContactStatusActive,
				},
			},
		}
		var contact dal4contactus.ContactEntry
		if contact, err = facade4contactus.CreateMember(ctx, memberReq); err != nil {
			response.FailedStep = "driver"
			return
		}
		response.ContactIDs = append(response.ContactIDs, contact.ID)
	}

	// 3. Renewal happening — a single Calendarius happening for the policy renewal.
	//    (The insurance document on the car asset is wired once the Assetus
	//    document-add facade lands — the Assetus agent signals via its repo README.)
	if request.Insurance.RenewalDate != "" {
		happReq := dto4calendarius.CreateHappeningRequest{
			SpaceRequest: request.SpaceRequest,
			Happening: &dbo4calendarius.HappeningBrief{
				HappeningBase: dbo4calendarius.HappeningBase{
					Type:   dbo4calendarius.HappeningTypeSingle,
					Status: dbo4calendarius.HappeningStatusActive,
					Title:  "Insurance renewal",
					Slots: map[string]*dbo4calendarius.HappeningSlot{
						"s1": {
							HappeningSlotTiming: dbo4calendarius.HappeningSlotTiming{
								Timing: dbo4calendarius.Timing{
									Start: dbo4calendarius.DateTime{Date: request.Insurance.RenewalDate, Time: "09:00"},
									End:   dbo4calendarius.DateTime{Time: "09:30"},
								},
								Repeats: dbo4calendarius.RepeatPeriodOnce,
							},
						},
					},
				},
			},
		}
		var happResp dto4calendarius.CreateHappeningResponse
		if happResp, err = facade4calendarius.CreateHappening(ctx, happReq); err != nil {
			response.FailedStep = "renewal"
			return
		}
		response.HappeningID = happResp.ID
	}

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
