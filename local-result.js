export function normalizeReportedOutput(value) {
  return String(value).replace(/\r\n?/g,'\n').split('\n').map(line=>line.trimEnd()).join('\n').trim();
}

export function checkReportedOutput(actual, expected) {
  if (typeof expected !== 'string') return false;
  return normalizeReportedOutput(actual) === normalizeReportedOutput(expected);
}
