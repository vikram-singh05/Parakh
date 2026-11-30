import { loadCraftData, loadSpecimenManifests } from "../src/server/data/loader";
import { checkProvenance, formatProvenanceIssue } from "../src/server/data/provenance";

async function main(): Promise<void> {
  const [crafts, specimens] = await Promise.all([loadCraftData(), loadSpecimenManifests()]);

  const issues = checkProvenance(crafts, specimens);

  if (issues.length > 0) {
    for (const issue of issues) {
      process.stderr.write(`${formatProvenanceIssue(issue)}\n`);
    }
    process.stderr.write(`verify-data: ${issues.length} provenance issue(s).\n`);
    process.exitCode = 1;
    return;
  }

  process.stdout.write(
    `verify-data: ${crafts.length} crafts and ${specimens.length} specimens passed.\n`,
  );
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`verify-data failed: ${message}\n`);
  process.exitCode = 1;
});
