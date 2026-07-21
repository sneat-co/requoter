package dal4requoter

import (
	dalrecord "github.com/dal-go/record"
	"github.com/sneat-co/requoter/backend/const4requoter"
	"github.com/sneat-co/requoter/backend/dbo4requoter"
	"github.com/sneat-co/sneat-core-modules/spaceus/dbo4spaceus"
	"github.com/sneat-co/sneat-go-core/coretypes"
)

// ProfileEntry is a requoter profile record.
type ProfileEntry = dalrecord.DataWithID[string, *dbo4requoter.ProfileDbo]

// NewProfileKey builds the key /spaces/{spaceID}/ext/requoter/profiles/{id}.
func NewProfileKey(spaceID coretypes.SpaceID, id string) *dalrecord.Key {
	spaceModuleKey := dbo4spaceus.NewSpaceModuleKey(spaceID, const4requoter.ExtensionID)
	return dalrecord.NewKeyWithParentAndID(spaceModuleKey, dbo4requoter.ProfilesCollection, id)
}

// NewProfileEntry builds an empty profile entry for the given id.
func NewProfileEntry(spaceID coretypes.SpaceID, id string) (e ProfileEntry) {
	key := NewProfileKey(spaceID, id)
	e.ID = id
	e.Key = key
	e.Data = new(dbo4requoter.ProfileDbo)
	e.Record = dalrecord.NewRecordWithData(key, e.Data)
	return
}
