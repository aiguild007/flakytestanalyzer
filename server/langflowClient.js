const BASE_URL = process.env.LANGFLOW_BASE_URL;
const API_KEY = process.env.LANGFLOW_API_KEY;
const FLOW_ID = process.env.LANGFLOW_FLOW_ID;
const UPLOAD_PATH = (process.env.LANGFLOW_UPLOAD_PATH || '/api/v2/files').replace(
  '{flowId}',
  FLOW_ID
);
const FIELD_BUILD1 = process.env.LANGFLOW_TWEAK_FIELD_BUILD1 || 'File-ARDgm';
const FIELD_BUILD2 = process.env.LANGFLOW_TWEAK_FIELD_BUILD2 || 'File-a9BZU';

// Uploads one file buffer to Langflow's Files API and returns the
// server-side path Langflow assigns, for use in a run-request tweak.
export async function uploadFile(buffer, filename) {
  const form = new FormData();
  form.append('file', new Blob([buffer]), filename);

  const res = await fetch(`${BASE_URL}${UPLOAD_PATH}`, {
    method: 'POST',
    headers: { 'x-api-key': API_KEY },
    body: form,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Langflow file upload failed (${res.status}): ${text}`);
  }

  const data = await res.json();
  const path = data.path || data.file_path || data.filePath;
  if (!path) {
    throw new Error(
      `Langflow upload response did not include a usable path field: ${JSON.stringify(data)}`
    );
  }
  return path;
}

export async function runFlow(build1Path, build2Path) {
  const body = {
    output_type: 'chat',
    input_type: 'chat',
    input_value: '',
    tweaks: {
      [FIELD_BUILD1]: { path: [build1Path] },
      [FIELD_BUILD2]: { path: [build2Path] },
    },
  };

  const res = await fetch(`${BASE_URL}/api/v1/run/${FLOW_ID}?stream=false`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': API_KEY,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Langflow run failed (${res.status}): ${text}`);
  }

  return res.json();
}

// Pulls the chat message text out of the run response, regardless of
// exactly which nested output produced it.
export function extractMessageText(runResponse) {
  try {
    return (
      runResponse.outputs?.[0]?.outputs?.[0]?.results?.message?.data?.text ??
      runResponse.outputs?.[0]?.outputs?.[0]?.artifacts?.message ??
      null
    );
  } catch {
    return null;
  }
}
