package api4requoter

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/sneat-co/requoter/backend/dto4requoter"
	"github.com/sneat-co/sneat-go-core/apicore"
	"github.com/sneat-co/sneat-go-core/apicore/verify"
	"github.com/sneat-co/sneat-go-core/facade"
)

func TestRegisterHttpRoutes(t *testing.T) {
	var registeredMethod, registeredPath string
	var registeredHandler http.HandlerFunc

	RegisterHttpRoutes(func(method, path string, handler http.HandlerFunc) {
		registeredMethod = method
		registeredPath = path
		registeredHandler = handler
	})

	if registeredMethod != http.MethodPost {
		t.Fatalf("expected POST, got %s", registeredMethod)
	}
	if registeredPath != "/v0/requoter/onboard" {
		t.Fatalf("expected /v0/requoter/onboard, got %s", registeredPath)
	}
	if registeredHandler == nil {
		t.Fatal("expected non-nil handler")
	}
}

func TestHttpPostOnboard(t *testing.T) {
	t.Run("verify_error", func(t *testing.T) {
		origVerify := apicore.VerifyAuthenticatedRequestAndDecodeBody
		origOnboard := onboard
		defer func() {
			apicore.VerifyAuthenticatedRequestAndDecodeBody = origVerify
			onboard = origOnboard
		}()

		onboardCalled := false
		apicore.VerifyAuthenticatedRequestAndDecodeBody = func(
			w http.ResponseWriter, r *http.Request,
			options verify.RequestOptions,
			request facade.Request,
		) (facade.ContextWithUser, error) {
			w.WriteHeader(http.StatusUnauthorized)
			return nil, errors.New("unauthorized")
		}
		onboard = func(ctx facade.ContextWithUser, req dto4requoter.OnboardRequest) (dto4requoter.OnboardResponse, error) {
			onboardCalled = true
			return dto4requoter.OnboardResponse{}, nil
		}

		req := httptest.NewRequest(http.MethodPost, "/v0/requoter/onboard", strings.NewReader("{}"))
		w := httptest.NewRecorder()

		httpPostOnboard(w, req)

		if onboardCalled {
			t.Fatal("onboard should not be called when verify fails")
		}
		if w.Code != http.StatusUnauthorized {
			t.Fatalf("expected 401 Unauthorized, got %d", w.Code)
		}
	})

	t.Run("success", func(t *testing.T) {
		origVerify := apicore.VerifyAuthenticatedRequestAndDecodeBody
		origOnboard := onboard
		defer func() {
			apicore.VerifyAuthenticatedRequestAndDecodeBody = origVerify
			onboard = origOnboard
		}()

		mockCtx := facade.NewContextWithUserID(context.Background(), "user1")
		apicore.VerifyAuthenticatedRequestAndDecodeBody = func(
			w http.ResponseWriter, r *http.Request,
			options verify.RequestOptions,
			request facade.Request,
		) (facade.ContextWithUser, error) {
			return mockCtx, nil
		}

		onboardCalled := false
		onboard = func(ctx facade.ContextWithUser, req dto4requoter.OnboardRequest) (dto4requoter.OnboardResponse, error) {
			onboardCalled = true
			return dto4requoter.OnboardResponse{ProfileID: "prof123"}, nil
		}

		req := httptest.NewRequest(http.MethodPost, "/v0/requoter/onboard", strings.NewReader("{}"))
		w := httptest.NewRecorder()

		httpPostOnboard(w, req)

		if !onboardCalled {
			t.Fatal("expected onboard to be called")
		}
		if w.Code != http.StatusCreated {
			t.Fatalf("expected 201 Created, got %d", w.Code)
		}
	})

	t.Run("onboard_error", func(t *testing.T) {
		origVerify := apicore.VerifyAuthenticatedRequestAndDecodeBody
		origOnboard := onboard
		defer func() {
			apicore.VerifyAuthenticatedRequestAndDecodeBody = origVerify
			onboard = origOnboard
		}()

		mockCtx := facade.NewContextWithUserID(context.Background(), "user1")
		apicore.VerifyAuthenticatedRequestAndDecodeBody = func(
			w http.ResponseWriter, r *http.Request,
			options verify.RequestOptions,
			request facade.Request,
		) (facade.ContextWithUser, error) {
			return mockCtx, nil
		}

		onboard = func(ctx facade.ContextWithUser, req dto4requoter.OnboardRequest) (dto4requoter.OnboardResponse, error) {
			return dto4requoter.OnboardResponse{FailedStep: "car"}, errors.New("car error")
		}

		req := httptest.NewRequest(http.MethodPost, "/v0/requoter/onboard", strings.NewReader("{}"))
		w := httptest.NewRecorder()

		httpPostOnboard(w, req)

		if w.Code == http.StatusCreated || w.Code == http.StatusOK {
			t.Fatalf("expected error status, got %d", w.Code)
		}
	})
}
