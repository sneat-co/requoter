package facade4requoter

import (
	"time"

	"github.com/dal-go/dalgo/dal"
	"github.com/dal-go/record"
	"github.com/sneat-co/assetus/backend/const4assetus"
	"github.com/sneat-co/assetus/backend/dto4assetus"
	"github.com/sneat-co/assetus/backend/extras4assetus"
	"github.com/sneat-co/assetus/backend/facade4assetus"
	"github.com/sneat-co/calendarius/backend/dbo4calendarius"
	"github.com/sneat-co/calendarius/backend/dto4calendarius"
	"github.com/sneat-co/calendarius/backend/facade4calendarius"
	"github.com/sneat-co/contactus/backend/dal4contactus"
	"github.com/sneat-co/contactus/backend/dto4contactus"
	"github.com/sneat-co/contactus/backend/facade4contactus"
	"github.com/sneat-co/requoter/backend/const4requoter"
	"github.com/sneat-co/requoter/backend/dal4requoter"
	"github.com/sneat-co/requoter/backend/dbo4requoter"
	"github.com/sneat-co/requoter/backend/dto4requoter"
	"github.com/sneat-co/sneat-core-modules/core/extra"
	"github.com/sneat-co/sneat-core-modules/spaceus/dal4spaceus"
	"github.com/sneat-co/sneat-ext-contracts/contactus/contactusmodels/briefs4contactus"
	"github.com/sneat-co/sneat-go-core/coretypes"
	"github.com/sneat-co/sneat-go-core/facade"
	"github.com/sneat-co/sneat-go-core/models/dbmodels"
	"github.com/strongo/random"
	"github.com/strongo/strongoapp/person"
)

var (
	createAsset     = facade4assetus.CreateAsset
	createMember    = facade4contactus.CreateMember
	createHappening = facade4calendarius.CreateHappening
	createSpaceItem = dal4spaceus.CreateSpaceItem[*dbo4requoter.RequoterSpaceDbo]
	setDocExtra     = func(req *dto4assetus.CreateAssetRequest, extraType extra.Type, extraVal extra.Data) error {
		return req.SetExtra(extraType, extraVal)
	}
)

// Onboard creates a quote-ready profile for the space in a single call,
// orchestrating the canonical-module facades sequentially under one authenticated
// context. Each created id is accumulated into the response; response.FailedStep
// is set on a mid-sequence failure:
//   - car       -> facade4assetus.CreateAsset (category=vehicles, type=car)
//   - driver    -> facade4contactus.CreateMember (one per driver/family member)
//   - insurance -> facade4assetus.CreateAsset (category=document, type=insurance)
//     with extra.InsuredAssetID linking the policy to the car, per the Assetus
//     ReQuoter integration contract. The document's expiresOn + Assetus's
//     expiring_documents read API is the renewal-reminder mechanism, so no
//     separate Calendarius happening is created in the MVP.
//   - profile   -> dal4requoter, the Formius composition referencing the above.
func Onboard(ctx facade.ContextWithUser, request dto4requoter.OnboardRequest) (response dto4requoter.OnboardResponse, err error) {
	if err = request.Validate(); err != nil {
		return
	}

	// 1. Car — reference the asset the frontend already created/selected (Car step),
	//    or create it as an Assetus vehicle asset when no assetID was supplied.
	if request.Car.AssetID != "" {
		response.AssetID = request.Car.AssetID
	} else {
		carReq := dto4assetus.CreateAssetRequest{
			SpaceRequest: request.SpaceRequest,
			Name:         request.Car.Name,
			Category:     const4assetus.CategoryVehicles,
			Type:         const4assetus.TypeVehicleCar,
		}
		var carResp dto4assetus.CreateAssetResponse
		if carResp, err = createAsset(ctx, carReq); err != nil {
			response.FailedStep = "car"
			return
		}
		response.AssetID = carResp.ID
	}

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
		if contact, err = createMember(ctx, memberReq); err != nil {
			response.FailedStep = "driver"
			return
		}
		response.ContactIDs = append(response.ContactIDs, contact.ID)
	}

	// 3. Insurance policy — an Assetus DOCUMENT asset (category=document,
	//    type=insurance) linked to the car via extra.InsuredAssetID. Per the Assetus
	//    ReQuoter integration contract, expiresOn + Assetus's expiring_documents API
	//    is the renewal-reminder mechanism (no separate Calendarius happening).
	if request.Insurance.PolicyNumber != "" || request.Insurance.Insurer != "" || request.Insurance.RenewalDate != "" {
		docReq := dto4assetus.CreateAssetRequest{
			SpaceRequest: request.SpaceRequest,
			Name:         "Insurance policy",
			Category:     const4assetus.CategoryDocument,
			Type:         const4assetus.TypeDocumentInsurance,
		}
		docExtra := &extras4assetus.AssetDocumentExtra{
			DocType:        const4assetus.TypeDocumentInsurance,
			Number:         request.Insurance.PolicyNumber,
			IssuedBy:       request.Insurance.Insurer,
			ExpiresOn:      request.Insurance.RenewalDate,
			InsuredAssetID: response.AssetID,
		}
		if err = setDocExtra(&docReq, extras4assetus.AssetExtraTypeDocument, docExtra); err != nil {
			response.FailedStep = "insurance"
			return
		}
		var docResp dto4assetus.CreateAssetResponse
		if docResp, err = createAsset(ctx, docReq); err != nil {
			response.FailedStep = "insurance"
			return
		}
		response.InsuranceDocID = docResp.ID
	}

	// 4. Renewal happening — a RECURRING (yearly) Calendarius happening for the
	//    annual insurance renewal, anchored on the policy's renewal date. This is
	//    the calendar event; Assetus's expiring_documents query is a complementary
	//    lookup, not a substitute for the recurring reminder.
	if request.Insurance.RenewalDate != "" {
		happReq := dto4calendarius.CreateHappeningRequest{
			SpaceRequest: request.SpaceRequest,
			Happening: &dbo4calendarius.HappeningBrief{
				HappeningBase: dbo4calendarius.HappeningBase{
					Type:   dbo4calendarius.HappeningTypeRecurring,
					Status: dbo4calendarius.HappeningStatusActive,
					Title:  "Insurance renewal",
					Slots: map[string]*dbo4calendarius.HappeningSlot{
						"s1": {
							HappeningSlotTiming: dbo4calendarius.HappeningSlotTiming{
								Timing: dbo4calendarius.Timing{
									Start: dbo4calendarius.DateTime{Date: request.Insurance.RenewalDate, Time: "09:00"},
									End:   dbo4calendarius.DateTime{Time: "09:30"},
								},
								Repeats: dbo4calendarius.RepeatPeriodYearly,
							},
						},
					},
				},
			},
		}
		var happResp dto4calendarius.CreateHappeningResponse
		if happResp, err = createHappening(ctx, happReq); err != nil {
			response.FailedStep = "renewal"
			return
		}
		response.HappeningID = happResp.ID
	}

	profileID := random.ID(9)
	userID := ctx.User().GetUserID()
	now := time.Now()

	err = createSpaceItem(ctx, request.SpaceRequest, const4requoter.ExtensionID, new(dbo4requoter.RequoterSpaceDbo),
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
				InsuranceDocID: response.InsuranceDocID,
				HappeningID:    response.HappeningID,
				CoverStartDate: request.Insurance.RenewalDate,
				AnnualMileage:  request.Car.AnnualMileage,
				ClassOfUse:     request.Car.ClassOfUse,
			}
			if err = profile.Validate(); err != nil {
				return
			}
			profileKey := dal4requoter.NewProfileKey(request.SpaceID, profileID)
			if err = tx.Insert(ctx, record.NewRecordWithData(profileKey, &profile)); err != nil {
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
