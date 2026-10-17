package dal4requoter

import (
	"testing"

	"github.com/sneat-co/sneat-go-core/coretypes"
)

func TestNewProfileKeyAndEntry(t *testing.T) {
	const spaceID = coretypes.SpaceID("space1")
	const id = "prof1"

	key := NewProfileKey(spaceID, id)
	if key == nil {
		t.Fatal("expected non-nil key")
	}

	entry := NewProfileEntry(spaceID, id)
	if entry.ID != id {
		t.Fatalf("expected ID %q, got %q", id, entry.ID)
	}
	if entry.Key == nil {
		t.Fatal("expected non-nil entry.Key")
	}
	if entry.Data == nil {
		t.Fatal("expected non-nil entry.Data")
	}
	if entry.Record == nil {
		t.Fatal("expected non-nil entry.Record")
	}
}
