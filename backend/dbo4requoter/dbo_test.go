package dbo4requoter

import (
	"testing"
	"time"

	"github.com/sneat-co/sneat-go-core/coretypes"
	"github.com/sneat-co/sneat-go-core/models/dbmodels"
	"github.com/strongo/strongoapp/with"
)

func TestProfileDbo_Validate(t *testing.T) {
	now := time.Now()

	t.Run("invalid_with_modified", func(t *testing.T) {
		p := &ProfileDbo{
			WithModified: dbmodels.WithModified{
				UpdatedFields: with.UpdatedFields{
					UpdatedBy: "u1", // UpdatedAt is zero -> fails validation
				},
			},
		}
		if err := p.Validate(); err == nil {
			t.Fatal("expected error on invalid WithModified")
		}
	})

	t.Run("invalid_with_user_ids", func(t *testing.T) {
		p := &ProfileDbo{
			WithModified: dbmodels.NewWithModified(now, "u1"),
			WithUserIDs: dbmodels.WithUserIDs{
				UserIDs: []string{""}, // empty user ID -> fails validation
			},
		}
		if err := p.Validate(); err == nil {
			t.Fatal("expected error on invalid WithUserIDs")
		}
	})

	t.Run("invalid_with_space_ids", func(t *testing.T) {
		p := &ProfileDbo{
			WithModified: dbmodels.NewWithModified(now, "u1"),
			WithUserIDs:  dbmodels.WithUserIDs{UserIDs: []string{"u1"}},
			WithSpaceIDs: dbmodels.WithSpaceIDs{
				SpaceIDs: []coretypes.SpaceID{""}, // empty space ID -> fails validation
			},
		}
		if err := p.Validate(); err == nil {
			t.Fatal("expected error on invalid WithSpaceIDs")
		}
	})

	t.Run("valid", func(t *testing.T) {
		p := &ProfileDbo{
			WithModified: dbmodels.NewWithModified(now, "u1"),
			WithUserIDs:  dbmodels.WithUserIDs{UserIDs: []string{"u1"}},
			WithSpaceIDs: dbmodels.WithSpaceIDs{SpaceIDs: []coretypes.SpaceID{"s1"}},
		}
		if err := p.Validate(); err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
	})
}

func TestRequoterSpaceDbo_Validate(t *testing.T) {
	t.Run("valid", func(t *testing.T) {
		s := &RequoterSpaceDbo{}
		s.SetCreatedAt(time.Now())
		s.SetCreatedBy("u1")
		if err := s.Validate(); err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
	})

	t.Run("invalid", func(t *testing.T) {
		s := &RequoterSpaceDbo{}
		s.SetCreatedBy("u1") // CreatedAt is zero -> fails validation
		if err := s.Validate(); err == nil {
			t.Fatal("expected error on invalid CreatedFields")
		}
	})
}
