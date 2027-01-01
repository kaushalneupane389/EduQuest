export async function apiFetch(url, options = {}) {
  const { body, headers, ...rest } = options;
  let response;
  try {
    response = await fetch(url, {
      credentials: "same-origin",
      cache: "no-store",
      ...rest,
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(headers || {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    const error = new Error(
      "We couldn't reach EduQuest. Check your connection and try again.",
    );
    error.status = 0;
    throw error;
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const error = new Error(
      data?.error || "Something went wrong. Please try again.",
    );
    error.status = response.status;
    error.fields = data?.fields || null;
    throw error;
  }

  return data;
}
