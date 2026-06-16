import { useAuthenticatedFetch } from "@shopify/app-bridge-react";
import { useCallback } from "react";

export function useApi() {
  const fetch = useAuthenticatedFetch();

  const get = useCallback(
    (url) => fetch(`/api${url}`).then((r) => r.json()),
    [fetch]
  );

  const post = useCallback(
    (url, body) =>
      fetch(`/api${url}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }).then((r) => r.json()),
    [fetch]
  );

  const put = useCallback(
    (url, body) =>
      fetch(`/api${url}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }).then((r) => r.json()),
    [fetch]
  );

  const patch = useCallback(
    (url, body) =>
      fetch(`/api${url}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }).then((r) => r.json()),
    [fetch]
  );

  const del = useCallback(
    (url) => fetch(`/api${url}`, { method: "DELETE" }).then((r) => r.json()),
    [fetch]
  );

  return { get, post, put, patch, del };
}
