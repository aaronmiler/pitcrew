package main

import (
	"slices"
	"testing"
)

func TestNewerBundlerIsVisibleOnlyWhenAsked(t *testing.T) {
	env := ecosystems["bundler"].Env
	want := "GEM_PATH=" + cooldownGemDir + ":"

	if slices.Contains(env(Request{}, "/work/a"), want) {
		t.Fatal("an ordinary request must not see the newer Bundler")
	}
	if !slices.Contains(env(Request{Env: map[string]string{"BUNDLE_VERSION": "4.1.4"}}, "/work/a"), want) {
		t.Fatal("a request for a Bundler version should")
	}
}
