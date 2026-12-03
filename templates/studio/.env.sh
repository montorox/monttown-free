# Source this in the studio folder before any render: Remotion's temporary bundles go to ./.tmp (deleted after use).
export REMOTION_TMP="$PWD/.tmp/remotion"; mkdir -p "$REMOTION_TMP"; export TMPDIR="$REMOTION_TMP/"
