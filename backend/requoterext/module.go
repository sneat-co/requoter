package requoterext

import (
	"github.com/sneat-co/requoter/backend/api4requoter"
	"github.com/sneat-co/requoter/backend/const4requoter"
	"github.com/sneat-co/sneat-go-core/extension"
)

// Extension returns the requoter extension config (routes + module ID).
func Extension() extension.Config {
	return extension.NewExtension(const4requoter.ExtensionID,
		extension.RegisterRoutes(api4requoter.RegisterHttpRoutes),
	)
}
