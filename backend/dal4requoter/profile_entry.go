package dal4requoter

import (
	"github.com/dal-go/dalgo/dal"
	"github.com/dal-go/dalgo/record"
	"github.com/sneat-co/requoter/backend/const4requoter"
	"github.com/sneat-co/requoter/backend/dbo4requoter"
	"github.com/sneat-co/sneat-core-modules/spaceus/dbo4spaceus"
	"github.com/sneat-co/sneat-go-core/coretypes"
)

// ProfileEntry is a requoter profile record.
type ProfileEntry = record.DataWithID[string, *dbo4requoter.ProfileDbo]

// NewProfileKey builds the key /spaces/{spaceID}/ext/requoter/profiles/{id}.
func NewProfileKey(spaceID coretypes.SpaceID, id string) *dal.Key {
	spaceModuleKey := dbo4spaceus.NewSpaceModuleKey(spaceID, const4requoter.ExtensionID)
	return dal.NewKeyWithParentAndID(spaceModuleKey, dbo4requoter.ProfilesCollection, id)
}

// NewProfileEntry builds an empty profile entry for the given id.
func NewProfileEntry(spaceID coretypes.SpaceID, id string) (e ProfileEntry) {
	key := NewProfileKey(spaceID, id)
	e.ID = id
	e.Key = key
	e.Data = new(dbo4requoter.ProfileDbo)
	e.Record = dal.NewRecordWithData(key, e.Data)
	return
}
