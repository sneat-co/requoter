package requoterext

import (
	"net/http"
	"testing"

	"github.com/sneat-co/requoter/backend/const4requoter"
	"github.com/sneat-co/sneat-go-core/coretypes"
	"github.com/sneat-co/sneat-go-core/extension"
)

func TestExtension(t *testing.T) {
	ext := Extension()
	if ext.ID() != coretypes.ExtID(const4requoter.ExtensionID) {
		t.Fatalf("expected extension ID %q, got %q", const4requoter.ExtensionID, ext.ID())
	}

	var registeredRoute bool
	args := extension.NewModuleRegistrationArgs(func(method, path string, handler http.HandlerFunc) {
		registeredRoute = true
	}, nil)

	ext.Register(args)
	if !registeredRoute {
		t.Fatal("expected route to be registered")
	}
}
