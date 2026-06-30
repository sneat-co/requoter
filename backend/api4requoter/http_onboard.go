package api4requoter

import (
	"net/http"

	"github.com/sneat-co/requoter/backend/dto4requoter"
	"github.com/sneat-co/requoter/backend/facade4requoter"
	"github.com/sneat-co/sneat-go-core/apicore"
	"github.com/sneat-co/sneat-go-core/apicore/verify"
)

var onboard = facade4requoter.Onboard

// httpPostOnboard handles POST /v0/requoter/onboard.
func httpPostOnboard(w http.ResponseWriter, r *http.Request) {
	var request dto4requoter.OnboardRequest
	ctx, err := apicore.VerifyAuthenticatedRequestAndDecodeBody(w, r, verify.DefaultJsonWithAuthRequired, &request)
	if err != nil {
		return
	}
	response, err := onboard(ctx, request)
	apicore.ReturnJSON(ctx, w, r, http.StatusCreated, err, &response)
}
