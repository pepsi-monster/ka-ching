// KA-CHING! for Herdr. MIT: see LICENSE and LICENSES.md.
const LIMITS = ".cache/ka-ching/limits";
const ASK_AGY = '[ -d "$HOME/.gemini/antigravity-cli" ] && "$a" --help 2>&1 </dev/null | grep -q "^  usage " || exit 0; AGY_CLI_DISABLE_AUTO_UPDATE=true "$a" --log-file /dev/null usage --json </dev/null';

export { ASK_AGY, LIMITS };
