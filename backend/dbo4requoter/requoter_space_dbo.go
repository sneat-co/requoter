package dbo4requoter

import (
	"github.com/strongo/strongoapp/with"
)

// RequoterSpaceDbo is the per-space requoter module aggregate (minimal for MVP).
type RequoterSpaceDbo struct {
	with.CreatedFields
}

// Validate returns error if not valid.
func (v *RequoterSpaceDbo) Validate() error {
	return v.CreatedFields.Validate()
}
