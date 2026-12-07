// Flattens a Playwright JSON reporter report into a flat list of
// { id, file, title, status } where status is 'passed' | 'failed' | 'skipped'.
export function flattenReport(report) {
  const out = [];

  function walkSuite(suite, inheritedFile) {
    const file = suite.file || inheritedFile;
    for (const spec of suite.specs || []) {
      out.push(flattenSpec(spec, file));
    }
    for (const child of suite.suites || []) {
      walkSuite(child, file);
    }
  }

  function flattenSpec(spec, file) {
    const firstTest = (spec.tests && spec.tests[0]) || {};
    let status;
    if (firstTest.expectedStatus === 'skipped') {
      status = 'skipped';
    } else {
      status = spec.ok ? 'passed' : 'failed';
    }
    return {
      id: spec.id,
      file: spec.file || file,
      title: spec.title,
      status,
    };
  }

  for (const suite of report.suites || []) {
    walkSuite(suite, suite.file);
  }

  return out;
}
